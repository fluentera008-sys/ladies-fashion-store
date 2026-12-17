/*
# Restore public catalog reads without exposing admin helper execution

1. Purpose
- Fixes storefront product, image, banner, and review reads for visitors using the anonymous browser session.
- The database already contains the catalog; this migration only changes which read policy is evaluated for each visitor type.

2. Modified tables
- `products`: anonymous visitors can read active products; signed-in users can read active products and admins can read all products.
- `product_images`: anonymous visitors can read images belonging to active products; signed-in users can additionally read images for products visible to admins.
- `banners`: anonymous visitors can read active banners; signed-in users can additionally read all banners when they are admins.
- `reviews`: anonymous visitors can read approved reviews; signed-in users can additionally read their own reviews and admin-visible reviews.

3. Security
- Removes the need for anonymous requests to execute the `is_admin()` SECURITY DEFINER helper.
- Keeps admin checks limited to signed-in users and preserves the existing admin-only write policies.
- No rows, columns, products, or customer data are deleted or changed.

4. Important notes
- Public catalog data remains limited to active products, their images, active banners, and approved reviews.
- This is idempotent: existing read policies are replaced by the same named policy set if it is applied again.
*/

DROP POLICY IF EXISTS "products_public_read" ON public.products;
DROP POLICY IF EXISTS "products_public_read_anon" ON public.products;
DROP POLICY IF EXISTS "products_authenticated_read" ON public.products;
CREATE POLICY "products_public_read_anon"
ON public.products FOR SELECT
TO anon
USING (is_active = true);
CREATE POLICY "products_authenticated_read"
ON public.products FOR SELECT
TO authenticated
USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "product_images_public_read" ON public.product_images;
DROP POLICY IF EXISTS "product_images_public_read_anon" ON public.product_images;
DROP POLICY IF EXISTS "product_images_authenticated_read" ON public.product_images;
CREATE POLICY "product_images_public_read_anon"
ON public.product_images FOR SELECT
TO anon
USING (
  EXISTS (
    SELECT 1
    FROM public.products p
    WHERE p.id = product_id
      AND p.is_active = true
  )
);
CREATE POLICY "product_images_authenticated_read"
ON public.product_images FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.products p
    WHERE p.id = product_id
      AND (p.is_active = true OR public.is_admin())
  )
);

DROP POLICY IF EXISTS "banners_public_read" ON public.banners;
DROP POLICY IF EXISTS "banners_public_read_anon" ON public.banners;
DROP POLICY IF EXISTS "banners_authenticated_read" ON public.banners;
CREATE POLICY "banners_public_read_anon"
ON public.banners FOR SELECT
TO anon
USING (is_active = true);
CREATE POLICY "banners_authenticated_read"
ON public.banners FOR SELECT
TO authenticated
USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "reviews_public_read" ON public.reviews;
DROP POLICY IF EXISTS "reviews_public_read_anon" ON public.reviews;
DROP POLICY IF EXISTS "reviews_authenticated_read" ON public.reviews;
CREATE POLICY "reviews_public_read_anon"
ON public.reviews FOR SELECT
TO anon
USING (is_approved = true);
CREATE POLICY "reviews_authenticated_read"
ON public.reviews FOR SELECT
TO authenticated
USING (is_approved = true OR public.is_admin() OR user_id = auth.uid());