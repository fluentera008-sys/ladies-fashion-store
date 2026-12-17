import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Order } from '@/lib/types';
import { ORDER_STATUS_LABELS } from '@/lib/types';
import { formatDate, formatPrice } from '@/lib/format';
import { useAuth } from '@/context/AuthContext';
import { navigate } from '@/lib/navigate';
import Spinner from '@/components/common/Spinner';
import EmptyState from '@/components/common/EmptyState';

export function StatusBadge({ status }: { status: Order['status'] }) {
  const styles: Record<string, string> = {
    pending: 'bg-amber-100 text-amber-800',
    confirmed: 'bg-blue-100 text-blue-800',
    processing: 'bg-indigo-100 text-indigo-800',
    shipped: 'bg-cyan-100 text-cyan-800',
    delivered: 'bg-emerald-100 text-emerald-800',
    cancelled: 'bg-red-100 text-red-800',
  };
  return (
    <span className={`inline-block rounded-full px-3 py-1 text-[11px] font-medium uppercase tracking-wider ${styles[status]}`}>
      {ORDER_STATUS_LABELS[status]}
    </span>
  );
}

export default function OrderHistory() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setOrders(data ?? []);
        setLoading(false);
      });
  }, [user]);

  if (loading) return <Spinner label="Loading your orders..." />;

  if (orders.length === 0) {
    return (
      <EmptyState
        icon={<Package className="w-7 h-7" />}
        title="No orders yet"
        description="When you place your first order, it will appear here with live status updates."
        actionLabel="Start Shopping"
        actionTo="/shop"
      />
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <p className="section-eyebrow">Order History</p>
      <h1 className="section-title mt-2">My Orders</h1>

      <div className="mt-8 space-y-4">
        {orders.map((o) => (
          <button
            key={o.id}
            onClick={() => navigate(`/account/orders/${o.id}`)}
            className="card block w-full p-5 text-left transition-all hover:border-amber-300 hover:shadow-md"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium">{o.order_number}</p>
                <p className="mt-0.5 text-xs text-neutral-400">{formatDate(o.created_at)} · {o.order_items?.length ?? 0} item(s)</p>
              </div>
              <div className="flex items-center gap-4">
                <StatusBadge status={o.status} />
                <p className="text-sm font-medium">{formatPrice(o.total)}</p>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
