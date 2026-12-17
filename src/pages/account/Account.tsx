import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Loader2, LogOut, Package, User as UserIcon } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';

export default function Account() {
  const { user, profile, isAdmin, refreshProfile } = useAuth();
  const [form, setForm] = useState({
    full_name: profile?.full_name ?? '',
    phone: profile?.phone ?? '',
    address_line: profile?.address_line ?? '',
    city: profile?.city ?? '',
    postal_code: profile?.postal_code ?? '',
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError('');
    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: form.full_name.trim(),
        phone: form.phone.trim() || null,
        address_line: form.address_line.trim() || null,
        city: form.city.trim() || null,
        postal_code: form.postal_code.trim() || null,
      })
      .eq('id', user!.id);
    if (error) {
      setError('Could not save your profile. Please try again.');
      setSaving(false);
      return;
    }
    await refreshProfile();
    setSaved(true);
    setSaving(false);
  }

  if (!user) return null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <p className="section-eyebrow">My Account</p>
      <h1 className="section-title mt-2">Hello, {(profile?.full_name || user.email || '').split(' ')[0] || 'there'}</h1>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <Link to="/account/orders" className="card flex items-center gap-4 p-5 transition-all hover:border-amber-300 hover:shadow-md">
          <Package className="w-6 h-6 text-amber-700" />
          <div>
            <p className="text-sm font-medium">Orders</p>
            <p className="text-xs text-neutral-400">Track &amp; review</p>
          </div>
        </Link>
        <Link to="/wishlist" className="card flex items-center gap-4 p-5 transition-all hover:border-amber-300 hover:shadow-md">
          <Heart className="w-6 h-6 text-amber-700" />
          <div>
            <p className="text-sm font-medium">Wishlist</p>
            <p className="text-xs text-neutral-400">Saved pieces</p>
          </div>
        </Link>
        {isAdmin && (
          <Link to="/admin" className="card flex items-center gap-4 p-5 transition-all hover:border-amber-300 hover:shadow-md">
            <UserIcon className="w-6 h-6 text-amber-700" />
            <div>
              <p className="text-sm font-medium">Admin</p>
              <p className="text-xs text-neutral-400">Store dashboard</p>
            </div>
          </Link>
        )}
      </div>

      <form onSubmit={save} className="card mt-8 p-7">
        <h2 className="font-serif text-xl">Profile Details</h2>
        <p className="mt-1 text-xs text-neutral-400">Signed in as {profile?.email ?? user.email}</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text">Full Name</label>
            <input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="input-field" placeholder="Your name" />
          </div>
          <div>
            <label className="label-text">Phone</label>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-field" placeholder="+1 555 000 0000" />
          </div>
          <div className="sm:col-span-2">
            <label className="label-text">Address</label>
            <input value={form.address_line} onChange={(e) => setForm({ ...form, address_line: e.target.value })} className="input-field" placeholder="Street, house / apartment number" />
          </div>
          <div>
            <label className="label-text">City</label>
            <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="label-text">Postal Code</label>
            <input value={form.postal_code} onChange={(e) => setForm({ ...form, postal_code: e.target.value })} className="input-field" />
          </div>
        </div>
        {error && <p className="mt-4 rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-700">{error}</p>}
        {saved && <p className="mt-4 rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm text-emerald-700">Profile updated.</p>}
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Changes'}
          </button>
          <button
            type="button"
            onClick={async () => {
              await supabase.auth.signOut();
              window.location.href = '/';
            }}
            className="flex items-center gap-2 text-sm text-neutral-500 hover:text-red-600"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </form>
    </div>
  );
}
