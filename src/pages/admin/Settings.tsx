import { useEffect, useState } from 'react';
import { Loader2, Save } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { StoreSettings } from '@/lib/types';
import Spinner from '@/components/common/Spinner';

export default function AdminSettings() {
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    supabase.from('store_settings').select('*').eq('id', 1).maybeSingle().then(({ data }) => {
      setSettings(data);
      setLoading(false);
    });
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setSavedMsg('');
    setError('');
    const { error } = await supabase
      .from('store_settings')
      .update({
        store_name: settings.store_name,
        support_email: settings.support_email,
        shipping_fee: Number(settings.shipping_fee),
        free_shipping_threshold: Number(settings.free_shipping_threshold),
        currency: settings.currency,
      })
      .eq('id', 1);
    if (error) setError('Could not save settings. Please try again.');
    else {
      setSavedMsg('Settings saved.');
      setTimeout(() => setSavedMsg(''), 2500);
    }
    setSaving(false);
  }

  if (loading) return <Spinner label="Loading settings..." />;
  if (!settings) return <p className="text-sm text-neutral-500">Settings not found.</p>;

  return (
    <div className="max-w-2xl">
      <h1 className="font-serif text-3xl">Store Settings</h1>
      <p className="mt-1 text-sm text-neutral-500">These values drive shipping math and the storefront footer.</p>

      <form onSubmit={save} className="card mt-6 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text">Store Name</label>
            <input value={settings.store_name} onChange={(e) => setSettings({ ...settings, store_name: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="label-text">Support Email</label>
            <input type="email" value={settings.support_email ?? ''} onChange={(e) => setSettings({ ...settings, support_email: e.target.value })} className="input-field" placeholder="care@maisonbelle.com" />
          </div>
          <div>
            <label className="label-text">Shipping Fee ($)</label>
            <input type="number" step="0.01" min={0} value={settings.shipping_fee} onChange={(e) => setSettings({ ...settings, shipping_fee: Number(e.target.value) })} className="input-field" />
          </div>
          <div>
            <label className="label-text">Free Shipping Threshold ($)</label>
            <input type="number" step="0.01" min={0} value={settings.free_shipping_threshold} onChange={(e) => setSettings({ ...settings, free_shipping_threshold: Number(e.target.value) })} className="input-field" />
          </div>
        </div>
        {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
        {savedMsg && <p className="mt-4 text-sm font-medium text-emerald-700">{savedMsg}</p>}
        <button type="submit" disabled={saving} className="btn-primary mt-6">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Save className="w-4 h-4" /> Save Settings</>}
        </button>
      </form>
    </div>
  );
}
