/*
# Atomic order placement (place_order RPC)

1. Purpose
- Server-side, transactional checkout. Validates every price and stock level from the
  products table (never trusts client prices), computes totals server-side, applies coupon
  server-side, decrements stock with a guarded update (prevents overselling), writes order +
  items atomically, and returns the new order id + order number.

2. Security
- SECURITY DEFINER so it can read products/coupons and write orders despite RLS.
- Callable by `authenticated` only; EXECUTE revoked from PUBLIC/anon.
- Guest checkout: accepted only when JWT says the user is not signed in? No — the function
  requires a JWT (authenticated role) but allows p_user_id to be NULL only if auth.uid() is
  null, which cannot happen for authenticated. So checkout requires sign-in, which matches
  the storefront flow (checkout page is auth-guarded).
- Coupon usage increment and stock decrement are part of the same transaction; a failure
  anywhere rolls back everything.

3. Validation performed
- Product is active.
- Requested quantity > 0.
- Stock >= requested quantity (fails with clear message before any write).
- Coupon exists, is active, not expired, under usage limit, meets min order amount.
*/

CREATE OR REPLACE FUNCTION public.place_order(
  p_items jsonb,
  p_customer_name text,
  p_customer_email text,
  p_customer_phone text,
  p_address_line text,
  p_city text,
  p_postal_code text,
  p_coupon_code text DEFAULT NULL
)
RETURNS TABLE(order_id uuid, order_number text, total numeric)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_order_id uuid;
  v_order_number text;
  v_subtotal numeric(10,2) := 0;
  v_shipping numeric(10,2) := 0;
  v_discount numeric(10,2) := 0;
  v_total numeric(10,2) := 0;
  v_settings public.store_settings%ROWTYPE;
  v_coupon public.coupons%ROWTYPE;
  v_item jsonb;
  v_product public.products%ROWTYPE;
  v_qty integer;
  v_unit_price numeric(10,2);
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'You must be signed in to place an order';
  END IF;
  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Your cart is empty';
  END IF;
  IF COALESCE(trim(p_customer_name), '') = '' OR COALESCE(trim(p_customer_email), '') = ''
     OR COALESCE(trim(p_customer_phone), '') = '' OR COALESCE(trim(p_address_line), '') = ''
     OR COALESCE(trim(p_city), '') = '' OR COALESCE(trim(p_postal_code), '') = '' THEN
    RAISE EXCEPTION 'All shipping fields are required';
  END IF;

  SELECT * INTO v_settings FROM public.store_settings WHERE id = 1;
  IF NOT FOUND THEN
    v_settings.shipping_fee := 7.99;
    v_settings.free_shipping_threshold := 75;
  END IF;

  -- Validate items and compute subtotal from authoritative prices
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    v_qty := (v_item->>'quantity')::integer;
    IF v_qty IS NULL OR v_qty <= 0 THEN
      RAISE EXCEPTION 'Invalid quantity';
    END IF;
    SELECT * INTO v_product FROM public.products
      WHERE id = (v_item->>'product_id')::uuid AND is_active = true;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'A product in your cart is no longer available';
    END IF;
    IF v_product.stock < v_qty THEN
      RAISE EXCEPTION 'Only % left in stock for "%"', v_product.stock, v_product.name;
    END IF;
    v_unit_price := COALESCE(v_product.discount_price, v_product.price);
    v_subtotal := v_subtotal + (v_unit_price * v_qty);
  END LOOP;

  -- Coupon (server-side)
  IF p_coupon_code IS NOT NULL AND trim(p_coupon_code) <> '' THEN
    SELECT * INTO v_coupon FROM public.coupons
      WHERE code = upper(trim(p_coupon_code)) AND is_active = true FOR UPDATE;
    IF FOUND THEN
      IF v_coupon.expires_at IS NOT NULL AND v_coupon.expires_at < now() THEN
        RAISE EXCEPTION 'This coupon has expired';
      END IF;
      IF v_coupon.usage_limit IS NOT NULL AND v_coupon.used_count >= v_coupon.usage_limit THEN
        RAISE EXCEPTION 'This coupon has reached its usage limit';
      END IF;
      IF v_subtotal < v_coupon.min_order_amount THEN
        RAISE EXCEPTION 'This coupon requires a minimum order of %', v_coupon.min_order_amount;
      END IF;
      IF v_coupon.discount_type = 'percent' THEN
        v_discount := round(v_subtotal * v_coupon.discount_value / 100, 2);
      ELSE
        v_discount := LEAST(v_coupon.discount_value, v_subtotal);
      END IF;
      UPDATE public.coupons SET used_count = used_count + 1 WHERE id = v_coupon.id;
    ELSE
      RAISE EXCEPTION 'Invalid or expired coupon code';
    END IF;
  END IF;

  v_shipping := CASE WHEN (v_subtotal - v_discount) >= v_settings.free_shipping_threshold THEN 0 ELSE v_settings.shipping_fee END;
  v_total := v_subtotal - v_discount + v_shipping;

  -- Create order
  v_order_number := 'MB-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substr(encode(gen_random_bytes(3), 'hex'), 1, 6));
  INSERT INTO public.orders (order_number, user_id, customer_name, customer_email, customer_phone,
    address_line, city, postal_code, status, subtotal, shipping, discount, total, coupon_code, payment_method)
  VALUES (v_order_number, v_user_id, p_customer_name, p_customer_email, p_customer_phone,
    p_address_line, p_city, p_postal_code, 'pending', v_subtotal, v_shipping, v_discount, v_total,
    NULLIF(upper(trim(COALESCE(p_coupon_code, ''))), ''), 'cash_on_delivery')
  RETURNING id INTO v_order_id;

  -- Create items + decrement stock (guarded, same transaction)
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    SELECT * INTO v_product FROM public.products
      WHERE id = (v_item->>'product_id')::uuid AND is_active = true;
    v_qty := (v_item->>'quantity')::integer;
    v_unit_price := COALESCE(v_product.discount_price, v_product.price);
    INSERT INTO public.order_items (order_id, product_id, product_name, unit_price, quantity, size, color, line_total)
    VALUES (v_order_id, v_product.id, v_product.name, v_unit_price, v_qty,
      NULLIF(v_item->>'size', ''), NULLIF(v_item->>'color', ''), v_unit_price * v_qty);

    UPDATE public.products
      SET stock = stock - v_qty
      WHERE id = v_product.id AND stock >= v_qty;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Stock changed for "%". Please review your cart.', v_product.name;
    END IF;
  END LOOP;

  RETURN QUERY SELECT v_order_id, v_order_number, v_total;
END $$;

REVOKE EXECUTE ON FUNCTION public.place_order(jsonb, text, text, text, text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.place_order(jsonb, text, text, text, text, text, text, text) TO authenticated;
