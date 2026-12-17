import { useCallback, useEffect, useState } from 'react';
import { BadgePercent, Loader2, Plus, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Coupon } from '@/lib/types';
import { formatDate, formatPrice } from '@/lib/format';
import Spinner from '@/components/common/Spinner';

export default function AdminCoupons() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    code: '', discount_type: 'percent' as 'percent' | 'fixed', discount_value: '',
    min_order_amount: '0', usage_limit: '', expires_at: '',
  });

  const load = useCallback(async () => {
    const { data } = await supabase.from('coupons').select('*').order('created_at', { ascending: false });
    setCoupons(data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function addCoupon(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    const { data, error } = await supabase
      .from('coupons')
      .insert({
        code: form.code.trim().toUpperCase(),
        discount_type: form.discount_type,
        discount_value: Number(form.discount_value),
        min_order_amount: Number(form.min_order_amount) || 0,
        usage_limit: form.usage_limit ? Number(form.usage_limit) : null,
        expires_at: form.expires_at ? new Date(form.expires_at).toISOString() : null,
      })
      .select()
      .single();
    if (error) setError(error.message.includes('duplicate') ? 'A coupon with this code already exists.' : error.message);
    else {
      setCoupons((prev) => [data, ...prev]);
      setForm({ code: '', discount_type: 'percent', discount_value: '', min_order_amount: '0', usage_limit: '', expires_at: '' });
    }
    setSaving(false);
  }

  async function toggleActive(c: Coupon) {
    await supabase.from('coupons').update({ is_active: !c.is_active }).eq('id', c.id);
    setCoupons((prev) => prev.map((x) => (x.id === c.id ? { ...x, is_active: !x.is_active } : x)));
  }

  async function remove(c: Coupon) {
    await supabase.from('coupons').delete().eq('id', c.id);
    setCoupons((prev) => prev.filter((x) => x.id !== c.id));
  }

  if (loading) return <Spinner label="Loading coupons..." />;

  return (
    <div>
      <h1 className="font-serif text-3xl">Coupons &amp; Discounts</h1>
      <p className="mt-1 text-sm text-neutral-500">Customers can apply these codes at checkout.</p>

      <form onSubmit={addCoupon} className="card mt-6 p-6">
        <h2 className="font-serif text-xl">Create Coupon</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label-text">Code</label>
            <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} className="input-field uppercase" placeholder="WELCOME10" required />
          </div>
          <div>
            <label className="label-text">Type</label>
            <select value={form.discount_type} onChange={(e) => setForm({ ...form, discount_type: e.target.value as 'percent' | 'fixed' })} className="input-field">
              <option value="percent">Percent off (%)</option>
              <option value="fixed">Fixed amount off ($)</option>
            </select>
          </div>
          <div>
            <label className="label-text">Value</label>
            <input type="number" min={0.01} step="0.01" value={form.discount_value} onChange={(e) => setForm({ ...form, discount_value: e.target.value })} className="input-field" required />
          </div>
          <div>
            <label className="label-text">Min Order ($)</label>
            <input type="number" min={0} step="0.01" value={form.min_order_amount} onChange={(e) => setForm({ ...form, min_order_amount: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="label-text">Usage Limit (blank = unlimited)</label>
            <input type="number" min={1} value={form.usage_limit} onChange={(e) => setForm({ ...form, usage_limit: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="label-text">Expires (optional)</label>
            <input type="date" value={form.expires_at} onChange={(e) => setForm({ ...form, expires_at: e.target.value })} className="input-field" />
          </div>
        </div>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={saving} className="btn-primary mt-5">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Plus className="w-4 h-4" /> Create Coupon</>}
        </button>
      </form>

      <div className="mt-8 space-y-3">
        {coupons.length === 0 && (
          <div className="card flex flex-col items-center p-12 text-center">
            <BadgePercent className="w-10 h-10 text-neutral-300" />
            <p className="mt-3 text-sm text-neutral-500">No coupons yet.</p>
          </div>
        )}
        {coupons.map((c) => (
          <div key={c.id} className="card flex flex-wrap items-center gap-4 p-4">
            <div className="min-w-0 flex-1">
              <p className="font-mono text-sm font-semibold tracking-wider">{c.code}</p>
              <p className="mt-0.5 text-xs text-neutral-500">
                {c.discount_type === 'percent' ? `${c.discount_value}% off` : `${formatPrice(c.discount_value)} off`}
                {c.min_order_amount > 0 ? ` · min ${formatPrice(c.min_order_amount)}` : ''}
                {` · used ${c.used_count}${c.usage_limit != null ? ` / ${c.usage_limit}` : ''}`}
                {c.expires_at ? ` · expires ${formatDate(c.expires_at)}` : ''}
              </p>
            </div>
            <button onClick={() => toggleActive(c)} className={`rounded-full px-3 py-1 text-[11px] font-medium uppercase tracking-wider ${c.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-neutral-200 text-neutral-500'}`}>
              {c.is_active ? 'Active' : 'Inactive'}
            </button>
            <button onClick={() => remove(c)} className="rounded-lg p-2 text-neutral-400 hover:bg-red-50 hover:text-red-600" aria-label="Delete coupon">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
