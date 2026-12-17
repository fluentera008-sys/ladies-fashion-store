import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, PackageSearch, SlidersHorizontal, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Category, Product } from '@/lib/types';
import ProductCard from '@/components/shop/ProductCard';
import Spinner from '@/components/common/Spinner';
import ErrorState from '@/components/common/ErrorState';
import EmptyState from '@/components/common/EmptyState';

const PRICE_BANDS = [
  { label: 'Under $50', min: 0, max: 50 },
  { label: '$50 – $100', min: 50, max: 100 },
  { label: '$100 – $200', min: 100, max: 200 },
  { label: 'Over $200', min: 200, max: Infinity },
];

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mobileFilters, setMobileFilters] = useState(false);

  const categorySlug = params.get('category') ?? '';
  const query = params.get('q') ?? '';
  const sort = params.get('sort') ?? 'featured';
  const band = params.get('price') ?? '';

  useEffect(() => {
    supabase.from('categories').select('*').order('sort_order').then(({ data }) => setCategories(data ?? []));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    let req = supabase
      .from('products')
      .select('*, categories(id, name, slug), product_images(*)')
      .eq('is_active', true);

    const cat = categories.find((c) => c.slug === categorySlug);
    if (cat) req = req.eq('category_id', cat.id);
    if (query) req = req.ilike('name', `%${query}%`);
    if (band) {
      const b = PRICE_BANDS.find((x) => x.label === band);
      if (b) {
        req = req.gte('price', b.min);
        if (Number.isFinite(b.max)) req = req.lte('price', b.max);
      }
    }

    switch (sort) {
      case 'price-asc': req = req.order('price', { ascending: true }); break;
      case 'price-desc': req = req.order('price', { ascending: false }); break;
      case 'newest': req = req.order('created_at', { ascending: false }); break;
      default: req = req.order('is_featured', { ascending: false }).order('created_at', { ascending: false });
    }

    const { data, error: err } = await req;
    if (err) {
      setError('We could not load the collection. Please try again.');
      setProducts([]);
    } else {
      setProducts(data ?? []);
    }
    setLoading(false);
  }, [categorySlug, query, sort, band, categories]);

  useEffect(() => {
    load();
  }, [load]);

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  const activeCategory = categories.find((c) => c.slug === categorySlug);
  const filters = useMemo(() => ({ categorySlug, query, sort, band }), [categorySlug, query, sort, band]);

  const filterPanel = (
    <div className="space-y-8">
      <div>
        <h3 className="text-xs font-medium uppercase tracking-widest text-neutral-900">Category</h3>
        <div className="mt-3 space-y-1.5">
          <FilterBtn label="All Products" active={!categorySlug} onClick={() => setParam('category', '')} />
          {categories.map((c) => (
            <FilterBtn key={c.id} label={c.name} active={categorySlug === c.slug} onClick={() => setParam('category', c.slug)} />
          ))}
        </div>
      </div>
      <div>
        <h3 className="text-xs font-medium uppercase tracking-widest text-neutral-900">Price</h3>
        <div className="mt-3 space-y-1.5">
          <FilterBtn label="Any Price" active={!band} onClick={() => setParam('price', '')} />
          {PRICE_BANDS.map((b) => (
            <FilterBtn key={b.label} label={b.label} active={band === b.label} onClick={() => setParam('price', b.label)} />
          ))}
        </div>
      </div>
      <div>
        <h3 className="text-xs font-medium uppercase tracking-widest text-neutral-900">Sort By</h3>
        <div className="mt-3 space-y-1.5">
          <FilterBtn label="Featured" active={sort === 'featured'} onClick={() => setParam('sort', 'featured')} />
          <FilterBtn label="Newest" active={sort === 'newest'} onClick={() => setParam('sort', 'newest')} />
          <FilterBtn label="Price: Low to High" active={sort === 'price-asc'} onClick={() => setParam('sort', 'price-asc')} />
          <FilterBtn label="Price: High to Low" active={sort === 'price-desc'} onClick={() => setParam('sort', 'price-desc')} />
        </div>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-1">
        <p className="section-eyebrow">{activeCategory ? 'Collection' : 'The Boutique'}</p>
        <h1 className="section-title">{activeCategory ? activeCategory.name : 'Shop All'}</h1>
        {query && (
          <p className="mt-1 flex items-center gap-2 text-sm text-neutral-400">
            Results for “{query}”
            <button onClick={() => setParam('q', '')} className="inline-flex items-center gap-1 text-xs uppercase tracking-wider text-red-700 hover:underline">
              <X className="w-3 h-3" /> Clear
            </button>
          </p>
        )}
      </div>

      <div className="mt-8 flex gap-10">
        {/* Desktop filters */}
        <aside className="hidden w-56 shrink-0 lg:block">{filterPanel}</aside>

        <div className="min-w-0 flex-1">
      <div className="flex items-center justify-between">
            <p className="text-sm text-neutral-400">{loading ? 'Loading…' : `${products.length} product${products.length === 1 ? '' : 's'}`}</p>
            <button onClick={() => setMobileFilters(true)} className="flex items-center gap-2 rounded-full border border-neutral-700 px-4 py-2 text-xs uppercase tracking-wider lg:hidden">
              <SlidersHorizontal className="w-3.5 h-3.5" /> Filters
            </button>
          </div>

          {loading ? (
            <Spinner label="Loading products..." />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : products.length === 0 ? (
            <EmptyState
              icon={<PackageSearch className="w-7 h-7" />}
              title="Nothing found"
              description="No products match your filters. Try a different category or price range."
              actionLabel="Clear Filters"
              actionTo="/shop"
            />
          ) : (
            <div className="mt-6 grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {products.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          )}
        </div>
      </div>

      {/* Mobile filter drawer */}
      {mobileFilters && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileFilters(false)} />
          <div className="absolute inset-y-0 right-0 w-80 max-w-[85%] overflow-y-auto bg-cream-200 p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl">Filters</h2>
              <button onClick={() => setMobileFilters(false)} aria-label="Close"><X className="w-5 h-5" /></button>
            </div>
            <div className="mt-6">{filterPanel}</div>
          </div>
        </div>
      )}
    </div>
  );
}

function FilterBtn({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`block w-full text-left text-sm transition-colors ${active ? 'font-medium text-amber-500' : 'text-neutral-400 hover:text-cream-50'}`}
    >
      {label}
    </button>
  );
}
