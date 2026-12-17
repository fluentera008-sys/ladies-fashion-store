import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DollarSign, Package, ShoppingCart, TrendingUp, Users } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Order, Product } from '@/lib/types';
import { ORDER_STATUS_LABELS } from '@/lib/types';
import { formatDate, formatPrice } from '@/lib/format';
import { StatusBadge } from '@/pages/account/OrderHistory';
import Spinner from '@/components/common/Spinner';

export default function AdminOverview() {
  const [revenue, setRevenue] = useState(0);
  const [orderCount, setOrderCount] = useState(0);
  const [customerCount, setCustomerCount] = useState(0);
  const [productCount, setProductCount] = useState(0);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [topProducts, setTopProducts] = useState<{ product_name: string; qty: number; revenue: number }[]>([]);
  const [salesByDay, setSalesByDay] = useState<{ day: string; total: number }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const thirtyDaysAgo = new Date(Date.now() - 30 * 864e5).toISOString();

      const [ordersRes, customersRes, productsRes, recentRes, itemsRes] = await Promise.all([
        supabase.from('orders').select('total, created_at').neq('status', 'cancelled'),
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('products').select('id', { count: 'exact', head: true }),
        supabase.from('orders').select('*, order_items(*)').order('created_at', { ascending: false }).limit(6),
        supabase.from('order_items').select('product_name, quantity, line_total, orders!inner(created_at)').gte('orders.created_at', thirtyDaysAgo),
      ]);

      const orders = ordersRes.data ?? [];
      setRevenue(orders.reduce((s, o) => s + Number(o.total), 0));
      setOrderCount(orders.length);
      setCustomerCount(customersRes.count ?? 0);
      setProductCount(productsRes.count ?? 0);
      setRecentOrders(recentRes.data ?? []);

      // Top products by units sold (all time)
      const byProduct = new Map<string, { qty: number; revenue: number }>();
      for (const item of itemsRes.data ?? []) {
        const cur = byProduct.get(item.product_name) ?? { qty: 0, revenue: 0 };
        cur.qty += item.quantity;
        cur.revenue += Number(item.line_total);
        byProduct.set(item.product_name, cur);
      }
      setTopProducts([...byProduct.entries()].sort((a, b) => b[1].qty - a[1].qty).slice(0, 5)
        .map(([product_name, v]) => ({ product_name, ...v })));

      // Daily sales for last 14 days
      const days: { day: string; total: number }[] = [];
      for (let i = 13; i >= 0; i--) {
        const d = new Date(Date.now() - i * 864e5);
        days.push({ day: d.toISOString().slice(0, 10), total: 0 });
      }
      const dayMap = new Map(days.map((d) => [d.day, d]));
      for (const o of orders) {
        const key = o.created_at.slice(0, 10);
        const bucket = dayMap.get(key);
        if (bucket) bucket.total += Number(o.total);
      }
      setSalesByDay(days);
      setLoading(false);
    }
    load();
  }, []);

  if (loading) return <Spinner label="Loading dashboard..." />;

  const maxDay = Math.max(...salesByDay.map((d) => d.total), 1);

  const stats = [
    { label: 'Total Revenue', value: formatPrice(revenue), icon: DollarSign },
    { label: 'Total Orders', value: String(orderCount), icon: ShoppingCart },
    { label: 'Customers', value: String(customerCount), icon: Users },
    { label: 'Products', value: String(productCount), icon: Package },
  ];

  return (
    <div>
      <h1 className="font-serif text-3xl">Dashboard Overview</h1>
      <p className="mt-1 text-sm text-neutral-500">Store performance at a glance.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="card flex items-center gap-4 p-5">
            <div className="rounded-full bg-amber-100 p-3 text-amber-800"><s.icon className="w-5 h-5" /></div>
            <div>
              <p className="text-xs uppercase tracking-wider text-neutral-400">{s.label}</p>
              <p className="mt-0.5 text-xl font-medium">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        {/* Sales chart */}
        <div className="card p-6 lg:col-span-2">
          <h2 className="flex items-center gap-2 font-serif text-xl"><TrendingUp className="w-5 h-5 text-amber-700" /> Sales · Last 14 Days</h2>
          {salesByDay.every((d) => d.total === 0) ? (
            <p className="mt-6 text-sm text-neutral-400">No sales yet. Orders will chart here as they come in.</p>
          ) : (
            <div className="mt-6 flex h-44 items-end gap-1.5">
              {salesByDay.map((d) => (
                <div key={d.day} className="group relative flex-1">
                  <div
                    className="w-full rounded-t bg-amber-600/80 transition-colors hover:bg-amber-700"
                    style={{ height: `${Math.max((d.total / maxDay) * 160, 3)}px` }}
                  />
                  <span className="pointer-events-none absolute -top-7 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded bg-neutral-900 px-2 py-1 text-[10px] text-white group-hover:block">
                    {d.day.slice(5)} · {formatPrice(d.total)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top products */}
        <div className="card p-6">
          <h2 className="font-serif text-xl">Top Sellers</h2>
          {topProducts.length === 0 ? (
            <p className="mt-4 text-sm text-neutral-400">No sales yet.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {topProducts.map((p) => (
                <li key={p.product_name} className="flex items-center justify-between gap-3 text-sm">
                  <span className="truncate">{p.product_name}</span>
                  <span className="whitespace-nowrap text-neutral-500">{p.qty} sold · {formatPrice(p.revenue)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Recent orders */}
      <div className="card mt-8 p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl">Recent Orders</h2>
          <Link to="/admin/orders" className="text-xs uppercase tracking-widest text-amber-800 hover:underline">View All</Link>
        </div>
        {recentOrders.length === 0 ? (
          <p className="mt-4 text-sm text-neutral-400">No orders yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-200 text-xs uppercase tracking-wider text-neutral-400">
                  <th className="py-2.5 pr-4">Order</th>
                  <th className="py-2.5 pr-4">Customer</th>
                  <th className="py-2.5 pr-4">Date</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((o) => (
                  <tr key={o.id} className="border-b border-neutral-100 last:border-0">
                    <td className="py-3 pr-4">
                      <Link to={`/admin/orders/${o.id}`} className="font-medium hover:text-amber-800">{o.order_number}</Link>
                    </td>
                    <td className="py-3 pr-4">{o.customer_name}</td>
                    <td className="py-3 pr-4 text-neutral-500">{formatDate(o.created_at)}</td>
                    <td className="py-3 pr-4"><StatusBadge status={o.status} /></td>
                    <td className="py-3 text-right font-medium">{formatPrice(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
