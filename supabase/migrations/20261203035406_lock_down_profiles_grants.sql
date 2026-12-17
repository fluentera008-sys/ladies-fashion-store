/*
# Lock down profiles — users can never change their own admin flag

1. Purpose
- Supabase's default privileges grant INSERT/UPDATE/DELETE on all columns of every table to
  the anon and authenticated roles. Row Level Security still blocks unauthorized ROW access,
  but for `profiles` the default UPDATE grant covers the `is_admin` column, which would let a
  signed-in user elevate themselves to admin (the RLS policy only checks the row's id).
- This migration revokes the broad grants on `profiles` and re-grants the minimum required:
  - authenticated: SELECT (all columns) + UPDATE on profile fields only
    (full_name, phone, address_line, city, postal_code) — never is_admin or email.
  - anon: nothing (profile rows are created server-side by the signup trigger).
- Admin promotion happens exclusively in the database (set_first_admin RPC or direct SQL).

2. Security
- Column-level privilege enforcement for the sensitive `is_admin` column.
- No other tables or policies are changed.
*/

REVOKE INSERT, UPDATE, DELETE ON public.profiles FROM anon;
REVOKE UPDATE, INSERT, DELETE ON public.profiles FROM authenticated;
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (full_name, phone, address_line, city, postal_code) ON public.profiles TO authenticated;
