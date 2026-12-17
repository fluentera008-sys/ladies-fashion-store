import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ImageOff, Package, Pencil, Plus, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Product } from '@/lib/types';
import { formatPrice } from '@/lib/format';
import Spinner from '@/components/common/Spinner';
import ErrorState from '@/components/common/ErrorState';
import EmptyState from '@/components/common/EmptyState';

export default function AdminProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState<Product | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('products')
      .select('*, categories(name), product_images(*)')
      .order('created_at', { ascending: false });
    if (error) setError('Could not load products.');
    else setProducts(data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function toggleActive(p: Product) {
    const { error } = await supabase.from('products').update({ is_active: !p.is_active }).eq('id', p.id);
    if (!error) setProducts((prev) => prev.map((x) => (x.id === p.id ? { ...x, is_active: !x.is_active } : x)));
  }

  async function confirmDelete() {
    if (!deleting) return;
    const { error } = await supabase.from('products').delete().eq('id', deleting.id);
    if (!error) {
      setProducts((prev) => prev.filter((x) => x.id !== deleting.id));
      setDeleting(null);
    }
  }

  if (loading) return <Spinner label="Loading products..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl">Products</h1>
          <p className="mt-1 text-sm text-neutral-500">{products.length} product{products.length === 1 ? '' : 's'} in catalog</p>
        </div>
        <Link to="/admin/products/new" className="btn-primary"><Plus className="w-4 h-4" /> Add Product</Link>
      </div>

      {products.length === 0 ? (
        <EmptyState icon={<Package className="w-7 h-7" />} title="No products yet" description="Add your first product to start selling." actionLabel="Add Product" actionTo="/admin/products/new" />
      ) : (
        <div className="card mt-6 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-200 text-xs uppercase tracking-wider text-neutral-400">
                <th className="p-4">Product</th>
                <th className="p-4">Category</th>
                <th className="p-4">Price</th>
                <th className="p-4">Stock</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className="border-b border-neutral-100 last:border-0">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-10 shrink-0 overflow-hidden rounded bg-neutral-100">
                        {p.product_images?.[0] ? (
                          <img src={p.product_images[0].url} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full items-center justify-center text-neutral-300"><ImageOff className="w-4 h-4" /></div>
                        )}
                      </div>
                      <div>
                        <p className="font-medium">{p.name}</p>
                        <p className="text-xs text-neutral-400">{p.is_featured ? 'Featured · ' : ''}{p.is_new ? 'New' : ''}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-neutral-500">{p.categories?.name ?? '—'}</td>
                  <td className="p-4">
                    {p.discount_price != null ? (
                      <>
                        <span className="font-medium text-red-800">{formatPrice(p.discount_price)}</span>{' '}
                        <span className="text-xs text-neutral-400 line-through">{formatPrice(p.price)}</span>
                      </>
                    ) : formatPrice(p.price)}
                  </td>
                  <td className="p-4">
                    <span className={p.stock === 0 ? 'font-medium text-red-600' : p.stock <= 5 ? 'font-medium text-amber-600' : ''}>{p.stock}</span>
                  </td>
                  <td className="p-4">
                    <button
                      onClick={() => toggleActive(p)}
                      className={`inline-block rounded-full px-3 py-1 text-[11px] font-medium uppercase tracking-wider ${p.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-neutral-200 text-neutral-500'}`}
                    >
                      {p.is_active ? 'Active' : 'Disabled'}
                    </button>
                  </td>
                  <td className="p-4">
                    <div className="flex justify-end gap-1">
                      <Link to={`/admin/products/${p.id}/edit`} className="rounded-lg p-2 text-neutral-500 hover:bg-amber-50 hover:text-amber-800" aria-label="Edit">
                        <Pencil className="w-4 h-4" />
                      </Link>
                      <button onClick={() => setDeleting(p)} className="rounded-lg p-2 text-neutral-500 hover:bg-red-50 hover:text-red-600" aria-label="Delete">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {deleting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="card max-w-sm p-6">
            <h3 className="font-serif text-xl">Delete product?</h3>
            <p className="mt-2 text-sm text-neutral-500">
              “{deleting.name}” will be permanently removed, along with its images and reviews. Orders keep their records.
            </p>
            <div className="mt-6 flex gap-3">
              <button onClick={() => setDeleting(null)} className="btn-secondary flex-1">Cancel</button>
              <button onClick={confirmDelete} className="flex-1 rounded-full bg-red-700 px-6 py-3 text-xs font-medium uppercase tracking-widest text-white hover:bg-red-800">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
