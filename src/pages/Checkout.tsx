import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Banknote, Loader2, Lock, ShoppingBag } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { StoreSettings } from '@/lib/types';
import { formatPrice } from '@/lib/format';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import EmptyState from '@/components/common/EmptyState';

interface FormState {
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  address_line: string;
  city: string;
  postal_code: string;
}

export default function Checkout() {
  const { lines, subtotal, clear } = useCart();
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [form, setForm] = useState<FormState>({
    customer_name: '', customer_email: '', customer_phone: '',
    address_line: '', city: '', postal_code: '',
  });
  const [errors, setErrors] = useState<Partial<FormState>>({});
  const [coupon, setCoupon] = useState('');
  const [couponInfo, setCouponInfo] = useState<{ code: string; discount: number } | null>(null);
  const [couponError, setCouponError] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    supabase.from('store_settings').select('*').eq('id', 1).maybeSingle().then(({ data }) => setSettings(data));
  }, []);

  useEffect(() => {
    if (profile) {
      setForm((f) => ({
        ...f,
        customer_name: f.customer_name || profile.full_name || '',
        customer_email: f.customer_email || profile.email || '',
        customer_phone: f.customer_phone || profile.phone || '',
        address_line: f.address_line || profile.address_line || '',
        city: f.city || profile.city || '',
        postal_code: f.postal_code || profile.postal_code || '',
      }));
    }
  }, [profile]);

  const discount = couponInfo?.discount ?? 0;
  const shipping = settings && (subtotal - discount) < settings.free_shipping_threshold ? settings.shipping_fee : 0;
  const total = subtotal - discount + shipping;

  if (lines.length === 0 && !submitting) {
    return (
      <EmptyState
        icon={<ShoppingBag className="w-7 h-7" />}
        title="Your cart is empty"
        description="Add something beautiful before checking out."
        actionLabel="Shop Now"
        actionTo="/shop"
      />
    );
  }

  function validate(): boolean {
    const next: Partial<FormState> = {};
    if (form.customer_name.trim().length < 2) next.customer_name = 'Please enter your full name.';
    if (!/^\S+@\S+\.\S+$/.test(form.customer_email)) next.customer_email = 'Please enter a valid email.';
    if (form.customer_phone.trim().length < 6) next.customer_phone = 'Please enter your phone number.';
    if (form.address_line.trim().length < 5) next.address_line = 'Please enter your complete address.';
    if (form.city.trim().length < 2) next.city = 'Please enter your city.';
    if (form.postal_code.trim().length < 3) next.postal_code = 'Please enter your postal code.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function applyCoupon() {
    if (!coupon.trim()) return;
    setCouponLoading(true);
    setCouponError('');
    setCouponInfo(null);

    const { data, error } = await supabase
      .from('coupons')
      .select('code, discount_type, discount_value, min_order_amount, is_active, expires_at, usage_limit, used_count')
      .ilike('code', coupon.trim())
      .maybeSingle();

    if (error || !data) {
      setCouponError('This coupon code is not valid.');
      setCouponLoading(false);
      return;
    }
    if (!data.is_active || (data.expires_at && new Date(data.expires_at) < new Date()) || (data.usage_limit != null && data.used_count >= data.usage_limit)) {
      setCouponError('This coupon is no longer active.');
      setCouponLoading(false);
      return;
    }
    if (subtotal < data.min_order_amount) {
      setCouponError(`This coupon requires a minimum order of ${formatPrice(data.min_order_amount)}.`);
      setCouponLoading(false);
      return;
    }
    const d = data.discount_type === 'percent' ? Math.round(subtotal * data.discount_value) / 100 : Math.min(data.discount_value, subtotal);
    setCouponInfo({ code: data.code, discount: d });
    setCouponLoading(false);
  }

  async function placeOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    setSubmitError('');

    const items = lines.map((l) => ({
      product_id: l.product_id,
      quantity: l.quantity,
      size: l.size,
      color: l.color,
    }));

    const { data, error } = await supabase.rpc('place_order', {
      p_items: items,
      p_customer_name: form.customer_name.trim(),
      p_customer_email: form.customer_email.trim(),
      p_customer_phone: form.customer_phone.trim(),
      p_address_line: form.address_line.trim(),
      p_city: form.city.trim(),
      p_postal_code: form.postal_code.trim(),
      p_coupon_code: couponInfo?.code ?? null,
    });

    if (error) {
      setSubmitError(error.message || 'We could not place your order. Please try again.');
      setSubmitting(false);
      return;
    }

    const order = Array.isArray(data) ? data[0] : data;
    clear();
    navigate(`/order-confirmation/${order.order_number}`, { state: { orderId: order.order_id, total: order.total } });
  }

  const field = (key: keyof FormState) => ({
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value })),
    error: errors[key],
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="section-title">Checkout</h1>
      <p className="mt-1 flex items-center gap-1.5 text-sm text-neutral-500">
        <Lock className="w-3.5 h-3.5" /> Your information is transmitted securely.
      </p>

      <form onSubmit={placeOrder} className="mt-8 grid gap-12 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          <section className="card p-6">
            <h2 className="font-serif text-xl">Contact &amp; Shipping</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Full Name" {...field('customer_name')} autoComplete="name" />
              <Field label="Email" type="email" {...field('customer_email')} autoComplete="email" />
              <Field label="Phone Number" {...field('customer_phone')} autoComplete="tel" placeholder="+1 555 000 0000" />
              <Field label="City" {...field('city')} autoComplete="address-level2" />
              <div className="sm:col-span-2">
                <Field label="Complete Address" textarea {...field('address_line')} autoComplete="street-address" placeholder="Street, house / apartment number" />
              </div>
              <Field label="Postal Code" {...field('postal_code')} autoComplete="postal-code" />
            </div>
          </section>

          <section className="card p-6">
            <h2 className="font-serif text-xl">Payment Method</h2>
            <div className="mt-4 flex items-start gap-4 rounded-lg border-2 border-amber-700 bg-amber-50/60 p-4">
              <Banknote className="mt-0.5 w-5 h-5 text-amber-800" />
              <div>
                <p className="text-sm font-medium">Cash on Delivery</p>
                <p className="mt-0.5 text-sm text-neutral-600">Pay in cash when your order is delivered to your door.</p>
              </div>
            </div>
          </section>
        </div>

        <aside className="h-fit rounded-xl border border-neutral-200 bg-white p-6 lg:sticky lg:top-24">
          <h2 className="font-serif text-xl">Your Order</h2>
          <div className="mt-4 max-h-56 space-y-3 overflow-y-auto pr-1">
            {lines.map((l) => (
              <div key={`${l.product_id}-${l.size ?? ''}-${l.color ?? ''}`} className="flex items-center gap-3">
                <div className="h-14 w-12 shrink-0 overflow-hidden rounded-md bg-neutral-100">
                  {l.image && <img src={l.image} alt="" className="h-full w-full object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm">{l.name}</p>
                  <p className="text-xs text-neutral-400">× {l.quantity}{l.size ? ` · ${l.size}` : ''}</p>
                </div>
                <p className="text-sm whitespace-nowrap">{formatPrice(l.price * l.quantity)}</p>
              </div>
            ))}
          </div>

          {/* Coupon */}
          <div className="mt-5 border-t border-neutral-200 pt-4">
            {couponInfo ? (
              <p className="flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                <span>{couponInfo.code} applied</span>
                <span>−{formatPrice(couponInfo.discount)}</span>
              </p>
            ) : (
              <>
                <div className="flex gap-2">
                  <input
                    value={coupon}
                    onChange={(e) => setCoupon(e.target.value.toUpperCase())}
                    placeholder="Coupon code"
                    className="input-field flex-1 uppercase"
                  />
                  <button type="button" onClick={applyCoupon} disabled={couponLoading} className="btn-secondary px-5 py-2.5">
                    {couponLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Apply'}
                  </button>
                </div>
                {couponError && <p className="mt-2 text-xs text-red-600">{couponError}</p>}
              </>
            )}
          </div>

          <dl className="mt-5 space-y-2.5 border-t border-neutral-200 pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-neutral-500">Subtotal</dt><dd>{formatPrice(subtotal)}</dd></div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald-700"><dt>Discount</dt><dd>−{formatPrice(discount)}</dd></div>
            )}
            <div className="flex justify-between"><dt className="text-neutral-500">Shipping</dt><dd>{shipping === 0 ? <span className="text-emerald-700">Free</span> : formatPrice(shipping)}</dd></div>
            <div className="flex justify-between border-t border-neutral-200 pt-3 text-base font-medium"><dt>Total</dt><dd>{formatPrice(total)}</dd></div>
          </dl>

          {submitError && (
            <p className="mt-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{submitError}</p>
          )}

          <button type="submit" disabled={submitting} className="btn-primary mt-6 w-full">
            {submitting ? <><Loader2 className="w-4 h-4 animate-spin" /> Placing Order…</> : <><Lock className="w-4 h-4" /> Place Order · {formatPrice(total)}</>}
          </button>
          <Link to="/cart" className="mt-3 block text-center text-xs uppercase tracking-widest text-neutral-500 hover:text-amber-800">
            Back to Cart
          </Link>
        </aside>
      </form>
    </div>
  );
}

function Field({
  label, textarea, error, ...props
}: {
  label: string;
  textarea?: boolean;
  error?: string;
} & React.InputHTMLAttributes<HTMLInputElement> &
  React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <div>
      <label className="label-text">{label}</label>
      {textarea ? (
        <textarea rows={2} {...props} className={`input-field resize-none ${error ? 'border-red-400' : ''}`} />
      ) : (
        <input {...props} className={`input-field ${error ? 'border-red-400' : ''}`} />
      )}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
