import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Package } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Order } from '@/lib/types';
import { formatPrice } from '@/lib/format';
import Spinner from '@/components/common/Spinner';

export default function OrderConfirmation() {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orderNumber) return;
    supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('order_number', orderNumber)
      .maybeSingle()
      .then(({ data }) => {
        setOrder(data);
        setLoading(false);
      });
  }, [orderNumber]);

  if (loading) return <Spinner label="Loading your order..." />;
  if (!order) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="section-title">Order not found</h1>
        <p className="mt-3 text-sm text-neutral-500">We could not find order {orderNumber}.</p>
        <Link to="/shop" className="btn-primary mt-8">Continue Shopping</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <div className="text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="w-10 h-10" />
        </div>
        <h1 className="mt-6 font-serif text-4xl">Thank You, {order.customer_name.split(' ')[0]}</h1>
        <p className="mt-3 text-sm leading-relaxed text-neutral-600">
          Your order <strong className="text-neutral-900">{order.order_number}</strong> has been placed successfully.
          A confirmation has been sent to {order.customer_email}.
        </p>
      </div>

      <div className="card mt-10 p-6">
        <h2 className="flex items-center gap-2 font-serif text-xl"><Package className="w-5 h-5 text-amber-700" /> Order Details</h2>
        <div className="mt-5 space-y-3">
          {order.order_items?.map((item) => (
            <div key={item.id} className="flex items-center justify-between text-sm">
              <div>
                <p className="font-medium">{item.product_name}</p>
                <p className="text-xs text-neutral-400">
                  × {item.quantity}{item.size ? ` · ${item.size}` : ''}{item.color ? ` · ${item.color}` : ''}
                </p>
              </div>
              <p>{formatPrice(item.line_total)}</p>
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
          <p className="font-medium text-neutral-900">Delivering to</p>
          <p className="mt-1">{order.address_line}, {order.city} {order.postal_code}</p>
          <p className="mt-1 text-xs text-neutral-400">We will call {order.customer_phone} upon arrival.</p>
        </div>
      </div>

      <div className="mt-8 flex flex-col sm:flex-row justify-center gap-4">
        <Link to="/account/orders" className="btn-secondary">View My Orders</Link>
        <Link to="/shop" className="btn-primary">Continue Shopping</Link>
      </div>
    </div>
  );
}
