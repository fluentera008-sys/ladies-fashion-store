/*
# Seed data + first-admin bootstrap helper

1. Purpose
- Seed categories (makeup, skincare, fashion, accessories), store settings row, and a few
  starter products with images so the storefront is not empty on first run.
- Starter products are demo content meant to be edited/deleted from the admin dashboard —
  they live in the database, not hardcoded in the frontend.
- `set_first_admin(email)` is a one-time SECURITY DEFINER helper: the FIRST person to call it
  with a matching email becomes admin. It refuses to run if an admin already exists, so it
  cannot be used to escalate privileges later. It is meant to be run once from the Supabase
  dashboard SQL editor by the store owner (documented in README).

2. Security
- set_first_admin is SECURITY DEFINER, restricted to authenticated; it self-disables once an
  admin exists (checks for any existing admin row first).
*/

INSERT INTO public.store_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.categories (name, slug, description, sort_order) VALUES
  ('Makeup', 'makeup', 'Luxury makeup essentials', 1),
  ('Skincare', 'skincare', 'Radiant skin, refined', 2),
  ('Fashion', 'fashion', 'Curated ready-to-wear', 3),
  ('Accessories', 'accessories', 'The finishing touch', 4)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.products (name, slug, description, category_id, price, discount_price, stock, sizes, colors, is_featured, is_new)
SELECT v.name, v.slug, v.description, c.id, v.price, v.discount_price, v.stock,
       v.sizes::text[], v.colors::text[], v.is_featured, v.is_new
FROM (VALUES
  ('Velvet Matte Lipstick — Rouge Noir', 'velvet-matte-lipstick-rouge-noir', 'A weightless, long-wear matte lipstick in our signature deep red. Enriched with vitamin E and jojoba oil for all-day comfort.', 'makeup', 34.00, 28.00::numeric, 120, '{}', '{Rouge Noir,Brick Rose,Bare Silk}', true, true),
  ('Silk Glow Foundation', 'silk-glow-foundation', 'A buildable, satin-finish foundation with 24-hour hydration and a natural luminous glow.', 'makeup', 48.00, NULL::numeric, 80, '{}', '{Porcelain,Ivory,Honey,Amber}', true, true),
  ('Éclat Eyeshadow Palette', 'eclat-eyeshadow-palette', 'Twelve buttery, highly-pigmented neutrals and jewel tones in a refillable golden compact.', 'makeup', 62.00, 54.00::numeric, 45, '{}', '{Golden Nudes,Smoky Bordeaux}', false, true),
  ('Radiance Renewal Serum', 'radiance-renewal-serum', 'A 12% vitamin C serum with ferulic acid that visibly brightens and evens skin tone in 4 weeks.', 'skincare', 72.00, NULL::numeric, 60, '{}', '{}', true, false),
  ('Crème de Nuit Night Cream', 'creme-de-nuit-night-cream', 'An ultra-rich overnight cream with peptides and shea butter. Wake up to rested, plump skin.', 'skincare', 86.00, NULL::numeric, 40, '{}', '{}', false, false),
  ('Cashmere Wrap Coat', 'cashmere-wrap-coat', 'A double-faced cashmere-blend wrap coat with a relaxed silhouette and hand-finished seams.', 'fashion', 320.00, 268.00::numeric, 15, '{XS,S,M,L,XL}', '{Camel,Ivory,Black}', true, true),
  ('Noir Slip Dress', 'noir-slip-dress', 'A bias-cut silk slip dress with delicate straps and a fluid drape. Made to be worn everywhere.', 'fashion', 145.00, NULL::numeric, 25, '{XS,S,M,L}', '{Noir,Champagne}', true, false),
  ('Tailored Wide-Leg Trousers', 'tailored-wide-leg-trousers', 'High-waisted wide-leg trousers in a crisp wool blend with a fluid, elegant line.', 'fashion', 118.00, NULL::numeric, 30, '{XS,S,M,L,XL}', '{Black,Cream,Pinstripe}', false, true),
  ('Leather Crossbody Bag', 'leather-crossbody-bag', 'A structured mini crossbody in full-grain leather with a gold-tone chain strap.', 'accessories', 189.00, NULL::numeric, 20, '{}', '{Black,Cream,Tan}', true, false),
  ('Pearl Drop Earrings', 'pearl-drop-earrings', 'Freshwater pearls suspended from 14k gold-filled hooks. Timeless, feather-light.', 'accessories', 58.00, 44.00::numeric, 50, '{}', '{Gold,Silver}', false, false)
) AS v(name, slug, description, cat_slug, price, discount_price, stock, sizes, colors, is_featured, is_new)
JOIN public.categories c ON c.slug = v.cat_slug
ON CONFLICT (slug) DO NOTHING;

-- Images for seeded products (Pexels-hosted luxury beauty/fashion photos)
INSERT INTO public.product_images (product_id, url, alt_text, sort_order)
SELECT p.id, u.url, p.name, u.ord
FROM (VALUES
  ('velvet-matte-lipstick-rouge-noir', 'https://images.pexels.com/photos/2536965/pexels-photo-2536965.jpeg?auto=compress&cs=tinysrgb&w=900', 1),
  ('velvet-matte-lipstick-rouge-noir', 'https://images.pexels.com/photos/2111452/pexels-photo-2111452.jpeg?auto=compress&cs=tinysrgb&w=900', 2),
  ('silk-glow-foundation', 'https://images.pexels.com/photos/3785147/pexels-photo-3785147.jpeg?auto=compress&cs=tinysrgb&w=900', 1),
  ('eclat-eyeshadow-palette', 'https://images.pexels.com/photos/670449/pexels-photo-670449.jpeg?auto=compress&cs=tinysrgb&w=900', 1),
  ('radiance-renewal-serum', 'https://images.pexels.com/photos/4041392/pexels-photo-4041392.jpeg?auto=compress&cs=tinysrgb&w=900', 1),
  ('creme-de-nuit-night-cream', 'https://images.pexels.com/photos/4465124/pexels-photo-4465124.jpeg?auto=compress&cs=tinysrgb&w=900', 1),
  ('cashmere-wrap-coat', 'https://images.pexels.com/photos/1055691/pexels-photo-1055691.jpeg?auto=compress&cs=tinysrgb&w=900', 1),
  ('noir-slip-dress', 'https://images.pexels.com/photos/985635/pexels-photo-985635.jpeg?auto=compress&cs=tinysrgb&w=900', 1),
  ('tailored-wide-leg-trousers', 'https://images.pexels.com/photos/52518/steampunk-woman-fantasy-beautiful-52518.jpeg?auto=compress&cs=tinysrgb&w=900', 1),
  ('leather-crossbody-bag', 'https://images.pexels.com/photos/1152077/pexels-photo-1152077.jpeg?auto=compress&cs=tinysrgb&w=900', 1),
  ('pearl-drop-earrings', 'https://images.pexels.com/photos/1413420/pexels-photo-1413420.jpeg?auto=compress&cs=tinysrgb&w=900', 1)
) AS u(slug, url, ord)
JOIN public.products p ON p.slug = u.slug
WHERE NOT EXISTS (SELECT 1 FROM public.product_images pi WHERE pi.product_id = p.id);

CREATE OR REPLACE FUNCTION public.set_first_admin(p_email text)
RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_count integer;
BEGIN
  SELECT count(*) INTO v_count FROM public.profiles WHERE is_admin = true;
  IF v_count > 0 THEN
    RETURN 'An admin already exists. For security, no further admins can be self-assigned. Promote additional admins directly in the database.';
  END IF;
  UPDATE public.profiles SET is_admin = true WHERE lower(email) = lower(trim(p_email));
  IF NOT FOUND THEN
    RETURN 'No profile found with that email. Sign up first, then run this again.';
  END IF;
  RETURN 'Admin granted to ' || trim(p_email);
END $$;

REVOKE EXECUTE ON FUNCTION public.set_first_admin(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_first_admin(text) TO authenticated;
