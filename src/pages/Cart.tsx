import { Link } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { formatPrice } from '@/lib/format';
import { supabase } from '@/lib/supabase';
import { useEffect, useState } from 'react';
import type { StoreSettings } from '@/lib/types';
import EmptyState from '@/components/common/EmptyState';

export default function Cart() {
  const { lines, subtotal, updateQuantity, removeLine } = useCart();
  const [settings, setSettings] = useState<StoreSettings | null>(null);

  useEffect(() => {
    supabase.from('store_settings').select('*').eq('id', 1).maybeSingle().then(({ data }) => setSettings(data));
  }, []);

  const shipping = subtotal === 0 ? 0 : settings && subtotal < settings.free_shipping_threshold ? settings.shipping_fee : 0;
  const total = subtotal + shipping;
  const awayFromFree = settings ? settings.free_shipping_threshold - subtotal : 0;

  if (lines.length === 0) {
    return (
      <EmptyState
        icon={<ShoppingBag className="w-7 h-7" />}
        title="Your cart is empty"
        description="Discover the collection and find something beautiful."
        actionLabel="Shop Now"
        actionTo="/shop"
      />
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="section-title">Shopping Cart</h1>
      <p className="mt-1 text-sm text-neutral-500">{lines.length} item{lines.length === 1 ? '' : 's'} in your cart</p>

      {settings && awayFromFree > 0 && (
        <div className="mt-6 rounded-lg bg-amber-50 border border-amber-200 px-5 py-3.5 text-sm text-amber-900">
          Add {formatPrice(awayFromFree)} more to enjoy <strong>free shipping</strong>.
        </div>
      )}

      <div className="mt-8 grid gap-12 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-5">
          {lines.map((line) => (
            <div key={`${line.product_id}-${line.size ?? ''}-${line.color ?? ''}`} className="flex gap-5 rounded-xl border border-neutral-200 bg-white p-4">
              <Link to={`/product/${line.slug}`} className="h-28 w-24 shrink-0 overflow-hidden rounded-lg bg-neutral-100">
                {line.image && <img src={line.image} alt={line.name} className="h-full w-full object-cover" />}
              </Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Link to={`/product/${line.slug}`} className="text-sm font-medium hover:text-amber-800">{line.name}</Link>
                    <p className="mt-0.5 text-xs text-neutral-400">
                      {[line.size, line.color].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                  <p className="text-sm font-medium whitespace-nowrap">{formatPrice(line.price * line.quantity)}</p>
                </div>
                <div className="mt-auto flex items-center justify-between pt-3">
                  <div className="flex items-center rounded-full border border-neutral-300">
                    <button onClick={() => updateQuantity(line.product_id, line.size, line.color, line.quantity - 1)} className="p-2" aria-label="Decrease"><Minus className="w-3.5 h-3.5" /></button>
                    <span className="w-8 text-center text-sm">{line.quantity}</span>
                    <button
                      onClick={() => updateQuantity(line.product_id, line.size, line.color, Math.min(line.quantity + 1, line.stock))}
                      disabled={line.quantity >= line.stock}
                      className="p-2 disabled:opacity-30"
                      aria-label="Increase"
                    ><Plus className="w-3.5 h-3.5" /></button>
                  </div>
                  <button onClick={() => removeLine(line.product_id, line.size, line.color)} className="flex items-center gap-1.5 text-xs text-neutral-400 hover:text-red-600">
                    <Trash2 className="w-4 h-4" /> Remove
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <aside className="h-fit rounded-xl border border-neutral-200 bg-white p-6 lg:sticky lg:top-24">
          <h2 className="font-serif text-xl">Order Summary</h2>
          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-neutral-500">Subtotal</dt>
              <dd>{formatPrice(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-neutral-500">Shipping</dt>
              <dd>{shipping === 0 ? <span className="text-emerald-700">Free</span> : formatPrice(shipping)}</dd>
            </div>
            <div className="flex justify-between border-t border-neutral-200 pt-3 text-base font-medium">
              <dt>Total</dt>
              <dd>{formatPrice(total)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-neutral-400">Cash on Delivery — pay when your order arrives.</p>
          <Link to="/checkout" className="btn-primary mt-6 w-full">
            Proceed to Checkout <ArrowRight className="w-4 h-4" />
          </Link>
          <Link to="/shop" className="mt-3 block text-center text-xs uppercase tracking-widest text-neutral-500 hover:text-amber-800">
            Continue Shopping
          </Link>
        </aside>
      </div>
    </div>
  );
}
