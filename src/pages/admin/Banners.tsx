import { useCallback, useEffect, useState } from 'react';
import { Image, Loader2, Plus, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Banner } from '@/lib/types';
import Spinner from '@/components/common/Spinner';

export default function AdminBanners() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ title: '', subtitle: '', button_text: 'Shop Now', link_url: '/shop', image_url: '', sort_order: 0 });

  const load = useCallback(async () => {
    const { data } = await supabase.from('banners').select('*').order('sort_order');
    setBanners(data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function addBanner(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    const { data, error } = await supabase
      .from('banners')
      .insert({ ...form, title: form.title.trim(), subtitle: form.subtitle.trim() || null })
      .select()
      .single();
    if (!error && data) {
      setBanners((prev) => [...prev, data]);
      setForm({ title: '', subtitle: '', button_text: 'Shop Now', link_url: '/shop', image_url: '', sort_order: 0 });
    }
    setSaving(false);
  }

  async function toggleActive(b: Banner) {
    await supabase.from('banners').update({ is_active: !b.is_active }).eq('id', b.id);
    setBanners((prev) => prev.map((x) => (x.id === b.id ? { ...x, is_active: !x.is_active } : x)));
  }

  async function remove(b: Banner) {
    await supabase.from('banners').delete().eq('id', b.id);
    setBanners((prev) => prev.filter((x) => x.id !== b.id));
  }

  if (loading) return <Spinner label="Loading banners..." />;

  return (
    <div>
      <h1 className="font-serif text-3xl">Homepage Banners</h1>
      <p className="mt-1 text-sm text-neutral-500">These appear in the rotating hero on the homepage.</p>

      <form onSubmit={addBanner} className="card mt-6 p-6">
        <h2 className="font-serif text-xl">Add Banner</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text">Title</label>
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input-field" placeholder="e.g. The Autumn Edit" required />
          </div>
          <div>
            <label className="label-text">Eyebrow / Subtitle</label>
            <input value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} className="input-field" placeholder="e.g. New Season" />
          </div>
          <div>
            <label className="label-text">Button Text</label>
            <input value={form.button_text} onChange={(e) => setForm({ ...form, button_text: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="label-text">Button Link (internal path)</label>
            <input value={form.link_url} onChange={(e) => setForm({ ...form, link_url: e.target.value })} className="input-field" placeholder="/shop" />
          </div>
          <div className="sm:col-span-2">
            <label className="label-text">Image URL</label>
            <input value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} className="input-field" placeholder="https://… (wide landscape image)" />
          </div>
        </div>
        <button type="submit" disabled={saving} className="btn-primary mt-5">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Plus className="w-4 h-4" /> Add Banner</>}
        </button>
      </form>

      <div className="mt-8 space-y-4">
        {banners.length === 0 && (
          <div className="card flex flex-col items-center p-12 text-center">
            <Image className="w-10 h-10 text-neutral-300" />
            <p className="mt-3 text-sm text-neutral-500">No banners yet. The homepage uses a default hero until you add one.</p>
          </div>
        )}
        {banners.map((b) => (
          <div key={b.id} className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
            <div className="h-24 w-40 shrink-0 overflow-hidden rounded-lg bg-neutral-100">
              {b.image_url && <img src={b.image_url} alt="" className="h-full w-full object-cover" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-medium">{b.title}</p>
              {b.subtitle && <p className="text-xs uppercase tracking-widest text-amber-700">{b.subtitle}</p>}
              <p className="mt-0.5 truncate text-xs text-neutral-400">{b.link_url} · position {b.sort_order}</p>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => toggleActive(b)} className={`rounded-full px-3 py-1 text-[11px] font-medium uppercase tracking-wider ${b.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-neutral-200 text-neutral-500'}`}>
                {b.is_active ? 'Active' : 'Hidden'}
              </button>
              <button onClick={() => remove(b)} className="rounded-lg p-2 text-neutral-400 hover:bg-red-50 hover:text-red-600" aria-label="Delete banner">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
