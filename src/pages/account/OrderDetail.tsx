import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Order } from '@/lib/types';
import { formatDate, formatPrice } from '@/lib/format';
import { StatusBadge } from '@/pages/account/OrderHistory';
import Spinner from '@/components/common/Spinner';
import { useAuth } from '@/context/AuthContext';

export default function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !id) return;
    supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('id', id)
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        setOrder(data);
        setLoading(false);
      });
  }, [user, id]);

  if (loading) return <Spinner label="Loading order..." />;
  if (!order) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center sm:px-6">
        <h1 className="section-title">Order not found</h1>
        <p className="mt-3 text-sm text-neutral-500">This order does not exist in your history.</p>
        <Link to="/account/orders" className="btn-primary mt-8">Back to Orders</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <Link to="/account/orders" className="flex w-fit items-center gap-2 text-sm text-neutral-500 hover:text-amber-800">
        <ArrowLeft className="w-4 h-4" /> Back to Orders
      </Link>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <h1 className="section-title">{order.order_number}</h1>
        <StatusBadge status={order.status} />
      </div>
      <p className="mt-1 text-sm text-neutral-500">Placed {formatDate(order.created_at)}</p>

      <div className="card mt-6 p-6">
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
          {order.discount > 0 && <div className="flex justify-between text-emerald-700"><dt>Discount</dt><dd>−{formatPrice(order.discount)}</dd></div>}
          <div className="flex justify-between"><dt className="text-neutral-500">Shipping</dt><dd>{order.shipping === 0 ? 'Free' : formatPrice(order.shipping)}</dd></div>
          <div className="flex justify-between border-t border-neutral-200 pt-2 text-base font-medium"><dt>Total (Cash on Delivery)</dt><dd>{formatPrice(order.total)}</dd></div>
        </dl>
        <div className="mt-5 rounded-lg bg-cream-200 p-4 text-sm text-neutral-600">
          <p className="font-medium text-neutral-900">Delivery Address</p>
          <p className="mt-1">{order.customer_name} · {order.customer_phone}</p>
          <p>{order.address_line}, {order.city} {order.postal_code}</p>
        </div>
      </div>
    </div>
  );
}
