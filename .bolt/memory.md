# Project memory

## Product intent & audience

- E-commerce storefront built on Vite + React (JSX, Tailwind, lucide-react), backed by Supabase.
- Brand name: **Maison Adan Belle** — applied across header, footer, admin sidebar, tab title, and store settings.
- Catalog spans six categories: Makeup, Skincare, Fashion, Accessories, Fragrance, Haircare — 32 products with real photos, prices, and stock levels.
- Audience: beauty/fashion shoppers; homepage surfaces New Arrivals and Best Sellers sections with varied product grids.
- Product detail pages show star ratings and written customer reviews; signed-in shoppers can rate products 1–5 stars via a review form.
- Includes an admin dashboard for managing products; users must be promoted to admin.

## Brand personality & voice

- Boutique, polished beauty-brand feel; luxury-evoking product names (e.g., "Nuit d'Or Eau de Parfum," "Charmeuse Silk Blouse").
- Merchandising cues: "New" / "Featured" flags and discounted prices.

## Visual design & UX direction

- Product cards show photo, name, price, category grouping; average rating displayed under product name.
- Real photography is a hard requirement (no placeholders); homepage uses full, varied grids.
- Empty grids should be treated as a fetch/permission failure symptom, not missing data — avoid "no products" states on transient errors.
- Reviews render as star ratings with written comments on product pages.

## Decisions, constraints & rationale

- All product data lives in Supabase; seeded via database inserts, not hardcoded.
- Store name stored in DB settings drives site-wide branding.
- Category taxonomy expanded from four to six (added Fragrance, Haircare) — keep flexible for future additions.
- Cart items persist in localStorage keyed by store name — rebranding resets visitor carts (by design).
- Reviews seeded in DB; review submission requires a signed-in customer (Supabase auth).
- Fixed critical bug: missing page file broke entire site — verify page/route file existence when adding pages.
- Wishlist typing workaround: cast Supabase joined product rows through `unknown` when needed.
- Automatic retry logic for failed Supabase requests heals momentary network hiccups instead of rendering an empty store.
- Seeding multi-row inserts is error-prone — verify insert batches after errors and re-run.
- **RLS fix (recent):** public product reads were blocked by an overly restrictive policy that invoked an admin-only helper. Separated anonymous (public catalog) read policies from signed-in/admin ones so visitors can browse without admin access. Fix saved as a project migration. If "no products appear for first-time visitors," check RLS anon SELECT policies first, not just data or network.

## Open questions & assumptions

- Assumes user will create their own admin account to manage products.
- Some product photos may need replacement by the user later.
- Checkout/cart flow details not yet confirmed.
- If empty pages persist despite corrected anon policies + retries, investigate Supabase client config, environment keys, or table exposure in the API rather than assuming network again.
- Review moderation (admin approval, filtering) not yet addressed.