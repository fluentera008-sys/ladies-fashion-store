import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ShoppingCart } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Order, OrderStatus } from '@/lib/types';
import { ORDER_STATUS_LABELS } from '@/lib/types';
import { formatDate, formatPrice } from '@/lib/format';
import { StatusBadge } from '@/pages/account/OrderHistory';
import Spinner from '@/components/common/Spinner';
import ErrorState from '@/components/common/ErrorState';

const STATUSES: OrderStatus[] = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];

export default function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .order('created_at', { ascending: false });
    if (error) setError('Could not load orders.');
    else setOrders(data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.order_number.toLowerCase().includes(q) ||
        o.customer_name.toLowerCase().includes(q) ||
        o.customer_email.toLowerCase().includes(q)
      );
    });
  }, [orders, search, statusFilter]);

  if (loading) return <Spinner label="Loading orders..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const counts = {
    all: orders.length,
    ...Object.fromEntries(STATUSES.map((s) => [s, orders.filter((o) => o.status === s).length])),
  } as Record<string, number>;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl">Orders</h1>
          <p className="mt-1 text-sm text-neutral-500">{counts.all} total · cash on delivery</p>
        </div>
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 w-4 h-4 -translate-y-1/2 text-neutral-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order #, name, email…"
            className="input-field w-64 pl-10"
          />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <StatusTab label={`All (${counts.all})`} active={statusFilter === 'all'} onClick={() => setStatusFilter('all')} />
        {STATUSES.map((s) => (
          <StatusTab key={s} label={`${ORDER_STATUS_LABELS[s]} (${counts[s] ?? 0})`} active={statusFilter === s} onClick={() => setStatusFilter(s)} />
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="card mt-6 flex flex-col items-center p-14 text-center">
          <ShoppingCart className="w-10 h-10 text-neutral-300" />
          <p className="mt-4 text-sm text-neutral-500">No orders match this view.</p>
        </div>
      ) : (
        <div className="card mt-6 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-200 text-xs uppercase tracking-wider text-neutral-400">
                <th className="p-4">Order</th>
                <th className="p-4">Customer</th>
                <th className="p-4">Date</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => (
                <tr key={o.id} className="border-b border-neutral-100 last:border-0 hover:bg-cream-50">
                  <td className="p-4">
                    <Link to={`/admin/orders/${o.id}`} className="font-medium hover:text-amber-800">{o.order_number}</Link>
                    <p className="text-xs text-neutral-400">{o.order_items?.length ?? 0} item(s) · COD</p>
                  </td>
                  <td className="p-4">
                    <p>{o.customer_name}</p>
                    <p className="text-xs text-neutral-400">{o.customer_email}</p>
                  </td>
                  <td className="p-4 text-neutral-500">{formatDate(o.created_at)}</td>
                  <td className="p-4"><StatusBadge status={o.status} /></td>
                  <td className="p-4 text-right font-medium">{formatPrice(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function StatusTab({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full px-4 py-2 text-xs font-medium uppercase tracking-wider transition-colors ${
        active ? 'bg-neutral-900 text-white' : 'bg-white text-neutral-500 hover:text-neutral-900 border border-neutral-200'
      }`}
    >
      {label}
    </button>
  );
}
