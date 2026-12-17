import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ImagePlus, Loader2, Save, Trash2, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Category, ProductImage } from '@/lib/types';
import Spinner from '@/components/common/Spinner';

interface ProductForm {
  name: string;
  slug: string;
  description: string;
  category_id: string;
  price: string;
  discount_price: string;
  stock: string;
  sizes: string;
  colors: string;
  is_active: boolean;
  is_featured: boolean;
  is_new: boolean;
}

const EMPTY: ProductForm = {
  name: '', slug: '', description: '', category_id: '',
  price: '', discount_price: '', stock: '0', sizes: '', colors: '',
  is_active: true, is_featured: false, is_new: false,
};

export default function AdminProductForm() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const nav = useNavigate();

  const [form, setForm] = useState<ProductForm>(EMPTY);
  const [images, setImages] = useState<ProductImage[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [newCategory, setNewCategory] = useState('');
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    supabase.from('categories').select('*').order('sort_order').then(({ data }) => setCategories(data ?? []));
  }, []);

  useEffect(() => {
    if (!id) return;
    (async () => {
      const { data } = await supabase.from('products').select('*, product_images(*)').eq('id', id).maybeSingle();
      if (data) {
        setForm({
          name: data.name,
          slug: data.slug,
          description: data.description ?? '',
          category_id: data.category_id ?? '',
          price: String(data.price),
          discount_price: data.discount_price != null ? String(data.discount_price) : '',
          stock: String(data.stock),
          sizes: data.sizes.join(', '),
          colors: data.colors.join(', '),
          is_active: data.is_active,
          is_featured: data.is_featured,
          is_new: data.is_new,
        });
        setImages(data.product_images ?? []);
      }
      setLoading(false);
    })();
  }, [id]);

  function slugify(name: string) {
    return name.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/[\s_]+/g, '-').replace(/-+/g, '-');
  }

  function validate(): boolean {
    const next: Record<string, string> = {};
    if (form.name.trim().length < 2) next.name = 'Name is required.';
    if (!form.slug.trim()) next.slug = 'URL slug is required.';
    const price = Number(form.price);
    if (!form.price || Number.isNaN(price) || price < 0) next.price = 'Enter a valid price.';
    if (form.discount_price && (Number.isNaN(Number(form.discount_price)) || Number(form.discount_price) >= price)) {
      next.discount_price = 'Discount must be lower than the regular price.';
    }
    if (Number.isNaN(Number(form.stock)) || Number(form.stock) < 0) next.stock = 'Enter a valid stock count.';
    if (!form.category_id) next.category_id = 'Pick a category.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    setServerError('');

    const payload = {
      name: form.name.trim(),
      slug: slugify(form.slug || form.name),
      description: form.description.trim(),
      category_id: form.category_id,
      price: Number(form.price),
      discount_price: form.discount_price ? Number(form.discount_price) : null,
      stock: Number(form.stock),
      sizes: form.sizes.split(',').map((s) => s.trim()).filter(Boolean),
      colors: form.colors.split(',').map((s) => s.trim()).filter(Boolean),
      is_active: form.is_active,
      is_featured: form.is_featured,
      is_new: form.is_new,
    };

    let productId = id;
    if (isEdit) {
      const { error } = await supabase.from('products').update(payload).eq('id', id);
      if (error) {
        setServerError(error.message.includes('duplicate') ? 'A product with this URL slug already exists.' : error.message);
        setSaving(false);
        return;
      }
    } else {
      const { data, error } = await supabase.from('products').insert(payload).select('id').single();
      if (error) {
        setServerError(error.message.includes('duplicate') ? 'A product with this URL slug already exists.' : error.message);
        setSaving(false);
        return;
      }
      productId = data.id;
    }

    nav('/admin/products');
  }

  async function addCategory() {
    const name = newCategory.trim();
    if (!name) return;
    const slug = slugify(name);
    const { data, error } = await supabase.from('categories').insert({ name, slug }).select().single();
    if (!error && data) {
      setCategories((prev) => [...prev, data]);
      setForm((f) => ({ ...f, category_id: data.id }));
      setNewCategory('');
    }
  }

  async function uploadImages(files: FileList | null) {
    if (!files || !id) return;
    setUploading(true);
    setServerError('');
    const targetId = id;
    let maxOrder = images.reduce((m, i) => Math.max(m, i.sort_order), 0);

    for (const file of Array.from(files)) {
      const ext = file.name.split('.').pop() ?? 'jpg';
      const path = `${targetId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from('product-images')
        .upload(path, file, { contentType: file.type });
      if (upErr) {
        setServerError(`Image upload failed: ${upErr.message}`);
        continue;
      }
      const { data: urlData } = supabase.storage.from('product-images').getPublicUrl(path);
      const { data: inserted, error: dbErr } = await supabase
        .from('product_images')
        .insert({ product_id: targetId, url: urlData.publicUrl, sort_order: ++maxOrder })
        .select()
        .single();
      if (!dbErr && inserted) setImages((prev) => [...prev, inserted]);
    }
    setUploading(false);
  }

  async function removeImage(img: ProductImage) {
    const path = img.url.split('/product-images/')[1];
    if (path) await supabase.storage.from('product-images').remove([decodeURIComponent(path)]);
    await supabase.from('product_images').delete().eq('id', img.id);
    setImages((prev) => prev.filter((i) => i.id !== img.id));
  }

  if (loading) return <Spinner label="Loading product..." />;

  return (
    <div className="max-w-3xl">
      <Link to="/admin/products" className="flex w-fit items-center gap-2 text-sm text-neutral-500 hover:text-amber-800">
        <ArrowLeft className="w-4 h-4" /> Back to Products
      </Link>
      <h1 className="mt-3 font-serif text-3xl">{isEdit ? 'Edit Product' : 'Add Product'}</h1>

      <form onSubmit={save} className="mt-6 space-y-6">
        <section className="card p-6">
          <h2 className="font-serif text-xl">Basics</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label-text">Product Name</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value, slug: isEdit ? form.slug : slugify(e.target.value) })} className={`input-field ${errors.name ? 'border-red-400' : ''}`} />
              {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
            </div>
            <div className="sm:col-span-2">
              <label className="label-text">URL Slug</label>
              <input value={form.slug} onChange={(e) => setForm({ ...form, slug: slugify(e.target.value) })} className="input-field" placeholder="auto-generated-from-name" />
              {errors.slug && <p className="mt-1 text-xs text-red-600">{errors.slug}</p>}
            </div>
            <div className="sm:col-span-2">
              <label className="label-text">Description</label>
              <textarea rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-field resize-none" />
            </div>
            <div>
              <label className="label-text">Category</label>
              <div className="flex gap-2">
                <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className={`input-field ${errors.category_id ? 'border-red-400' : ''}`}>
                  <option value="">Select…</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="mt-2 flex gap-2">
                <input value={newCategory} onChange={(e) => setNewCategory(e.target.value)} className="input-field flex-1 py-2 text-xs" placeholder="New category name" />
                <button type="button" onClick={addCategory} className="btn-secondary px-4 py-2 text-[11px]">Add</button>
              </div>
              {errors.category_id && <p className="mt-1 text-xs text-red-600">{errors.category_id}</p>}
            </div>
            <div>
              <label className="label-text">Stock</label>
              <input type="number" min={0} value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className={`input-field ${errors.stock ? 'border-red-400' : ''}`} />
              {errors.stock && <p className="mt-1 text-xs text-red-600">{errors.stock}</p>}
            </div>
            <div>
              <label className="label-text">Price ($)</label>
              <input type="number" step="0.01" min={0} value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className={`input-field ${errors.price ? 'border-red-400' : ''}`} />
              {errors.price && <p className="mt-1 text-xs text-red-600">{errors.price}</p>}
            </div>
            <div>
              <label className="label-text">Discount Price ($) — optional</label>
              <input type="number" step="0.01" min={0} value={form.discount_price} onChange={(e) => setForm({ ...form, discount_price: e.target.value })} className={`input-field ${errors.discount_price ? 'border-red-400' : ''}`} placeholder="Leave empty for no discount" />
              {errors.discount_price && <p className="mt-1 text-xs text-red-600">{errors.discount_price}</p>}
            </div>
            <div>
              <label className="label-text">Sizes — comma separated</label>
              <input value={form.sizes} onChange={(e) => setForm({ ...form, sizes: e.target.value })} className="input-field" placeholder="S, M, L" />
            </div>
            <div>
              <label className="label-text">Colors — comma separated</label>
              <input value={form.colors} onChange={(e) => setForm({ ...form, colors: e.target.value })} className="input-field" placeholder="Black, Cream" />
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-6">
            {([['is_active', 'Active (visible in store)'], ['is_featured', 'Featured (best sellers)'], ['is_new', 'New arrival']] as const).map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.checked })} className="h-4 w-4 accent-amber-700" />
                {label}
              </label>
            ))}
          </div>
        </section>

        {isEdit && (
          <section className="card p-6">
            <h2 className="font-serif text-xl">Images</h2>
            <p className="mt-1 text-xs text-neutral-400">The first image is used as the product cover.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              {images.map((img, i) => (
                <div key={img.id} className="group relative h-28 w-24 overflow-hidden rounded-lg border border-neutral-200">
                  <img src={img.url} alt="" className="h-full w-full object-cover" />
                  {i === 0 && <span className="absolute left-1 top-1 rounded bg-neutral-900/80 px-1.5 py-0.5 text-[9px] uppercase text-white">Cover</span>}
                  <button type="button" onClick={() => removeImage(img)} className="absolute right-1 top-1 rounded bg-white/90 p-1 text-red-600 opacity-0 transition-opacity group-hover:opacity-100" aria-label="Remove image">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              <label className="flex h-28 w-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-neutral-300 text-neutral-400 transition-colors hover:border-amber-600 hover:text-amber-700">
                {uploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><ImagePlus className="w-5 h-5" /><span className="text-[10px] uppercase">Upload</span></>}
                <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => uploadImages(e.target.files)} disabled={uploading} />
              </label>
            </div>
          </section>
        )}

        {!isEdit && (
          <p className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-900">
            Save the product first, then you can upload images from the edit screen.
          </p>
        )}

        {serverError && <p className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{serverError}</p>}

        <div className="flex gap-3">
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Save className="w-4 h-4" /> {isEdit ? 'Save Changes' : 'Create Product'}</>}
          </button>
          <Link to="/admin/products" className="btn-secondary">Cancel</Link>
        </div>
      </form>
    </div>
  );
}
