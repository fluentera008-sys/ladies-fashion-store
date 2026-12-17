import { useCallback, useEffect, useState } from 'react';
import { MessageSquare, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Review } from '@/lib/types';
import { formatDate } from '@/lib/format';
import Spinner from '@/components/common/Spinner';

export default function AdminReviews() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from('reviews')
      .select('*, products(name)')
      .order('created_at', { ascending: false });
    setReviews((data ?? []) as unknown as Review[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function toggleApproved(r: Review) {
    await supabase.from('reviews').update({ is_approved: !r.is_approved }).eq('id', r.id);
    setReviews((prev) => prev.map((x) => (x.id === r.id ? { ...x, is_approved: !x.is_approved } : x)));
  }

  async function remove(r: Review) {
    await supabase.from('reviews').delete().eq('id', r.id);
    setReviews((prev) => prev.filter((x) => x.id !== r.id));
  }

  if (loading) return <Spinner label="Loading reviews..." />;

  return (
    <div>
      <h1 className="font-serif text-3xl">Customer Reviews</h1>
      <p className="mt-1 text-sm text-neutral-500">Only approved reviews are visible in the store.</p>

      <div className="mt-6 space-y-3">
        {reviews.length === 0 && (
          <div className="card flex flex-col items-center p-12 text-center">
            <MessageSquare className="w-10 h-10 text-neutral-300" />
            <p className="mt-3 text-sm text-neutral-500">No reviews yet.</p>
          </div>
        )}
        {reviews.map((r) => (
          <div key={r.id} className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium">{r.customer_name}</p>
                <p className="text-xs text-neutral-400">
                  {(r as unknown as { products?: { name: string } }).products?.name ?? 'Unknown product'} · {formatDate(r.created_at)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="flex text-amber-500">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <span key={s} className={s <= r.rating ? 'text-amber-500' : 'text-neutral-300'}>★</span>
                  ))}
                </span>
                <button
                  onClick={() => toggleApproved(r)}
                  className={`rounded-full px-3 py-1 text-[11px] font-medium uppercase tracking-wider ${r.is_approved ? 'bg-emerald-100 text-emerald-800' : 'bg-neutral-200 text-neutral-500'}`}
                >
                  {r.is_approved ? 'Approved' : 'Hidden'}
                </button>
                <button onClick={() => remove(r)} className="rounded-lg p-2 text-neutral-400 hover:bg-red-50 hover:text-red-600" aria-label="Delete review">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-neutral-600">{r.comment}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
