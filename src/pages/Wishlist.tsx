import { useEffect, useState } from 'react';
import { Heart } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Product } from '@/lib/types';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';
import ProductCard from '@/components/shop/ProductCard';
import Spinner from '@/components/common/Spinner';
import EmptyState from '@/components/common/EmptyState';

export default function Wishlist() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      navigate('/login', { state: { from: '/wishlist' }, replace: true });
      return;
    }
    setLoading(true);
    supabase
      .from('wishlist_items')
      .select('products(*, categories(id, name, slug), product_images(*))')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        const rows = (data ?? []) as unknown as { products: Product | null }[];
        const list = rows.map((row) => row.products).filter((p): p is Product => p !== null);
        setProducts(list);
        setLoading(false);
      });
  }, [user, navigate]);

  if (loading) return <Spinner label="Loading your wishlist..." />;

  if (products.length === 0) {
    return (
      <EmptyState
        icon={<Heart className="w-7 h-7" />}
        title="Your wishlist is empty"
        description="Save the pieces you love and find them here whenever you return."
        actionLabel="Discover Products"
        actionTo="/shop"
      />
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <p className="section-eyebrow">Saved Pieces</p>
      <h1 className="section-title mt-2">My Wishlist</h1>
      <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-9 lg:grid-cols-4">
        {products.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
    </div>
  );
}
