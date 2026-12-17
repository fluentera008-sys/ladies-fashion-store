/*
# Harden helper functions

1. Purpose
- `touch_updated_at`: pin search_path (fixes linter warning; trigger function, no EXECUTE needed).
- `handle_new_user`: trigger on auth.users — must stay SECURITY DEFINER, but EXECUTE is revoked
  from PUBLIC/anon/authenticated so it can never be invoked through the API.
- `is_admin`: used inside RLS policies only. Revoking EXECUTE from anon/authenticated does NOT
  affect policy evaluation (policies run as the table owner/context), it only blocks direct
  RPC calls through the Data API, which are never needed by the app.
- `place_order` / `set_first_admin`: keep EXECUTE for authenticated (checkout flow / admin
  bootstrap) — these are intentionally callable by signed-in users only, already enforced.

2. Security
- Reduced RPC surface: is_admin and handle_new_user are no longer callable via the REST API.
- search_path pinned on all touched functions.
*/

CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = ''
AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$ BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'full_name', ''));
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true) $$;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon, authenticated;
