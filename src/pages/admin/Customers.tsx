import { useEffect, useMemo, useState } from 'react';
import { Search, Users } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Order, Profile } from '@/lib/types';
import { formatDate, formatPrice } from '@/lib/format';
import Spinner from '@/components/common/Spinner';
import ErrorState from '@/components/common/ErrorState';

interface CustomerRow extends Profile {
  order_count: number;
  total_spent: number;
  last_order_at: string | null;
}

export default function AdminCustomers() {
  const [rows, setRows] = useState<CustomerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<CustomerRow | null>(null);
  const [customerOrders, setCustomerOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  useEffect(() => {
    (async () => {
      const [profilesRes, ordersRes] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }),
        supabase.from('orders').select('user_id, total, created_at').neq('status', 'cancelled'),
      ]);
      if (profilesRes.error) {
        setError('Could not load customers.');
        setLoading(false);
        return;
      }
      const orders = ordersRes.data ?? [];
      const list: CustomerRow[] = (profilesRes.data ?? []).map((p: Profile) => {
        const mine = orders.filter((o) => o.user_id === p.id);
        return {
          ...p,
          order_count: mine.length,
          total_spent: mine.reduce((s, o) => s + Number(o.total), 0),
          last_order_at: mine.length ? mine.map((o) => o.created_at).sort().slice(-1)[0] : null,
        };
      });
      setRows(list);
      setLoading(false);
    })();
  }, []);

  async function openCustomer(row: CustomerRow) {
    setSelected(row);
    setOrdersLoading(true);
    const { data } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('user_id', row.id)
      .order('created_at', { ascending: false });
    setCustomerOrders(data ?? []);
    setOrdersLoading(false);
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => r.email.toLowerCase().includes(q) || r.full_name.toLowerCase().includes(q));
  }, [rows, search]);

  if (loading) return <Spinner label="Loading customers..." />;
  if (error) return <ErrorState message={error} />;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl">Customers</h1>
          <p className="mt-1 text-sm text-neutral-500">{rows.length} registered account{rows.length === 1 ? '' : 's'}</p>
        </div>
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 w-4 h-4 -translate-y-1/2 text-neutral-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or email…" className="input-field w-64 pl-10" />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card mt-6 flex flex-col items-center p-14 text-center">
          <Users className="w-10 h-10 text-neutral-300" />
          <p className="mt-4 text-sm text-neutral-500">No customers found.</p>
        </div>
      ) : (
        <div className="card mt-6 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-200 text-xs uppercase tracking-wider text-neutral-400">
                <th className="p-4">Customer</th>
                <th className="p-4">Contact</th>
                <th className="p-4">Joined</th>
                <th className="p-4">Orders</th>
                <th className="p-4 text-right">Total Spent</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id} onClick={() => openCustomer(r)} className="cursor-pointer border-b border-neutral-100 last:border-0 hover:bg-cream-50">
                  <td className="p-4">
                    <p className="font-medium">{r.full_name || '—'}</p>
                    {r.is_admin && <span className="mt-0.5 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-amber-800">Admin</span>}
                  </td>
                  <td className="p-4 text-neutral-500">
                    <p>{r.email}</p>
                    {r.phone && <p className="text-xs">{r.phone}</p>}
                  </td>
                  <td className="p-4 text-neutral-500">{formatDate(r.created_at)}</td>
                  <td className="p-4">{r.order_count}</td>
                  <td className="p-4 text-right font-medium">{formatPrice(r.total_spent)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Customer detail drawer */}
      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={() => setSelected(null)}>
          <div className="h-full w-full max-w-md overflow-y-auto bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-serif text-2xl">{selected.full_name || 'Customer'}</h2>
                <p className="mt-1 text-sm text-neutral-500">{selected.email}</p>
                {selected.phone && <p className="text-sm text-neutral-500">{selected.phone}</p>}
              </div>
              <button onClick={() => setSelected(null)} className="text-sm text-neutral-400 hover:text-neutral-900">Close</button>
            </div>
            {(selected.address_line || selected.city) && (
              <div className="mt-4 rounded-lg bg-cream-200 p-4 text-sm text-neutral-600">
                <p className="font-medium text-neutral-900">Saved Address</p>
                <p className="mt-1">{[selected.address_line, selected.city, selected.postal_code].filter(Boolean).join(', ')}</p>
              </div>
            )}
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="card p-4 text-center"><p className="text-xl font-medium">{selected.order_count}</p><p className="text-xs text-neutral-400">Orders</p></div>
              <div className="card p-4 text-center"><p className="text-xl font-medium">{formatPrice(selected.total_spent)}</p><p className="text-xs text-neutral-400">Spent</p></div>
            </div>
            <h3 className="mt-6 font-serif text-lg">Order History</h3>
            {ordersLoading ? (
              <Spinner full={false} label="Loading orders..." />
            ) : customerOrders.length === 0 ? (
              <p className="mt-3 text-sm text-neutral-400">This customer has not placed any orders yet.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {customerOrders.map((o) => (
                  <li key={o.id} className="flex items-center justify-between rounded-lg border border-neutral-200 px-4 py-3 text-sm">
                    <div>
                      <p className="font-medium">{o.order_number}</p>
                      <p className="text-xs text-neutral-400">{formatDate(o.created_at)}</p>
                    </div>
                    <p className="font-medium">{formatPrice(o.total)}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
