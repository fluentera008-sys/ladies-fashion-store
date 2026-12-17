import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2, Mail, MapPin, Phone } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Order, OrderStatus } from '@/lib/types';
import { ORDER_STATUS_LABELS } from '@/lib/types';
import { formatDate, formatPrice } from '@/lib/format';
import { StatusBadge } from '@/pages/account/OrderHistory';
import Spinner from '@/components/common/Spinner';

const STATUSES: OrderStatus[] = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];

export default function AdminOrderDetail() {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingStatus, setSavingStatus] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  const load = useCallback(async () => {
    const { data } = await supabase.from('orders').select('*, order_items(*)').eq('id', id).maybeSingle();
    setOrder(data);
    setLoading(false);
  }, [id]);

  useEffect(() => { load(); }, [load]);

  async function updateStatus(status: OrderStatus) {
    if (!order) return;
    setSavingStatus(true);
    setSavedMsg('');
    const { error } = await supabase.from('orders').update({ status }).eq('id', order.id);
    if (!error) {
      setOrder({ ...order, status });
      setSavedMsg('Status updated.');
      setTimeout(() => setSavedMsg(''), 2500);
    }
    setSavingStatus(false);
  }

  if (loading) return <Spinner label="Loading order..." />;
  if (!order) {
    return (
      <div className="py-20 text-center">
        <h1 className="font-serif text-2xl">Order not found</h1>
        <Link to="/admin/orders" className="btn-primary mt-6">Back to Orders</Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl">
      <Link to="/admin/orders" className="flex w-fit items-center gap-2 text-sm text-neutral-500 hover:text-amber-800">
        <ArrowLeft className="w-4 h-4" /> Back to Orders
      </Link>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-3xl">{order.order_number}</h1>
        <StatusBadge status={order.status} />
      </div>
      <p className="mt-1 text-sm text-neutral-500">Placed {formatDate(order.created_at)} · Cash on Delivery</p>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="card p-6">
            <h2 className="font-serif text-xl">Items</h2>
            <div className="mt-4 space-y-3">
              {order.order_items?.map((item) => (
                <div key={item.id} className="flex items-center justify-between border-b border-neutral-100 pb-3 last:border-0 last:pb-0">
                  <div>
                    <p className="text-sm font-medium">{item.product_name}</p>
                    <p className="text-xs text-neutral-400">
                      {formatPrice(item.unit_price)} × {item.quantity}
                      {item.size ? ` · ${item.size}` : ''}{item.color ? ` · ${item.color}` : ''}
                    </p>
                  </div>
                  <p className="text-sm font-medium">{formatPrice(item.line_total)}</p>
                </div>
              ))}
            </div>
            <dl className="mt-5 space-y-2 border-t border-neutral-200 pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-neutral-500">Subtotal</dt><dd>{formatPrice(order.subtotal)}</dd></div>
              {order.discount > 0 && <div className="flex justify-between text-emerald-700"><dt>Discount {order.coupon_code ? `(${order.coupon_code})` : ''}</dt><dd>−{formatPrice(order.discount)}</dd></div>}
              <div className="flex justify-between"><dt className="text-neutral-500">Shipping</dt><dd>{order.shipping === 0 ? 'Free' : formatPrice(order.shipping)}</dd></div>
              <div className="flex justify-between border-t border-neutral-200 pt-2 text-base font-medium"><dt>Total (COD)</dt><dd>{formatPrice(order.total)}</dd></div>
            </dl>
          </section>

          <section className="card p-6">
            <h2 className="font-serif text-xl">Update Status</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {STATUSES.map((s) => (
                <button
                  key={s}
                  onClick={() => updateStatus(s)}
                  disabled={savingStatus || s === order.status}
                  className={`rounded-full px-4 py-2 text-xs font-medium uppercase tracking-wider transition-colors disabled:opacity-90 ${
                    s === order.status ? 'bg-amber-700 text-white' : 'border border-neutral-300 bg-white hover:border-neutral-900'
                  }`}
                >
                  {ORDER_STATUS_LABELS[s]}
                </button>
              ))}
              {savingStatus && <Loader2 className="mt-1 w-4 h-4 animate-spin text-amber-700" />}
            </div>
            {savedMsg && <p className="mt-3 text-xs font-medium text-emerald-700">{savedMsg}</p>}
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card p-6">
            <h2 className="font-serif text-xl">Customer</h2>
            <div className="mt-4 space-y-3 text-sm">
              <p className="font-medium">{order.customer_name}</p>
              <p className="flex items-center gap-2 text-neutral-600"><Mail className="w-4 h-4 text-amber-700" /> {order.customer_email}</p>
              <p className="flex items-center gap-2 text-neutral-600"><Phone className="w-4 h-4 text-amber-700" /> {order.customer_phone}</p>
              <p className="flex items-start gap-2 text-neutral-600"><MapPin className="mt-0.5 w-4 h-4 shrink-0 text-amber-700" /> {order.address_line}, {order.city} {order.postal_code}</p>
            </div>
          </section>
          {order.user_id && (
            <Link to="/admin/customers" className="card block p-4 text-center text-xs uppercase tracking-widest text-amber-800 hover:bg-cream-50">
              View Customer List →
            </Link>
          )}
        </aside>
      </div>
    </div>
  );
}
