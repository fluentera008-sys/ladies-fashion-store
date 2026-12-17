import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Check, ChevronRight, Heart, Minus, Plus, ShieldCheck, ShoppingBag, Star, Truck } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Product, Review } from '@/lib/types';
import { formatPrice } from '@/lib/format';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import ProductCard from '@/components/shop/ProductCard';
import Spinner from '@/components/common/Spinner';
import ErrorState from '@/components/common/ErrorState';

export default function ProductDetail() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { addLine } = useCart();
  const { user } = useAuth();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeImage, setActiveImage] = useState(0);
  const [size, setSize] = useState<string | null>(null);
  const [color, setColor] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [wished, setWished] = useState(false);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewName, setReviewName] = useState('');
  const [reviewStatus, setReviewStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [reviewError, setReviewError] = useState('');

  const load = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    setError('');
    const { data, error: err } = await supabase
      .from('products')
      .select('*, categories(id, name, slug), product_images(*)')
      .eq('slug', slug)
      .eq('is_active', true)
      .maybeSingle();

    if (err) {
      setError('We could not load this product.');
      setLoading(false);
      return;
    }
    if (!data) {
      setProduct(null);
      setLoading(false);
      return;
    }
    setProduct(data);
    setSize(data.sizes[0] ?? null);
    setColor(data.colors[0] ?? null);
    setActiveImage(0);
    setQty(1);

    const [revRes, relRes] = await Promise.all([
      supabase.from('reviews').select('*').eq('product_id', data.id).eq('is_approved', true).order('created_at', { ascending: false }),
      data.category_id
        ? supabase.from('products').select('*, categories(id, name, slug), product_images(*)')
            .eq('is_active', true).eq('category_id', data.category_id).neq('id', data.id).limit(4)
        : Promise.resolve({ data: [] as Product[] }),
    ]);
    setReviews(revRes.data ?? []);
    setRelated((relRes.data as Product[]) ?? []);
    setLoading(false);
  }, [slug]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!user || !product) return;
    supabase
      .from('wishlist_items')
      .select('id')
      .eq('user_id', user.id)
      .eq('product_id', product.id)
      .maybeSingle()
      .then(({ data }) => setWished(!!data));
  }, [user, product]);

  if (loading) return <Spinner label="Loading product..." />;
  if (!product) {
    return (
      <ErrorState
        message="This product could not be found. It may have been removed or is no longer available."
      />
    );
  }
  if (error && !product) return <ErrorState message={error} onRetry={load} />;

  const images = product.product_images ?? [];
  const effectivePrice = product.discount_price ?? product.price;
  const onSale = product.discount_price != null && product.discount_price < product.price;
  const soldOut = product.stock <= 0;
  const avgRating = reviews.length > 0 ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : null;

  function addToCart() {
    if (soldOut) return;
    const chosenSize = size ?? product!.sizes[0] ?? null;
    addLine({
      product_id: product!.id,
      name: product!.name,
      slug: product!.slug,
      image: images[0]?.url ?? null,
      price: effectivePrice,
      quantity: qty,
      size: chosenSize,
      color,
      stock: product!.stock,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  }

  async function toggleWishlist() {
    if (!user) {
      navigate('/login', { state: { from: `/product/${product!.slug}` } });
      return;
    }
    if (wished) {
      await supabase.from('wishlist_items').delete().eq('user_id', user.id).eq('product_id', product!.id);
      setWished(false);
    } else {
      const { error } = await supabase.from('wishlist_items').insert({ user_id: user.id, product_id: product!.id });
      if (!error) setWished(true);
    }
  }

  async function submitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      navigate('/login', { state: { from: `/product/${product!.slug}` } });
      return;
    }
    if (reviewText.trim().length < 5) {
      setReviewStatus('error');
      setReviewError('Please write at least a few words.');
      return;
    }
    setReviewStatus('loading');
    setReviewError('');
    const { error } = await supabase.from('reviews').insert({
      product_id: product!.id,
      user_id: user.id,
      customer_name: reviewName.trim() || user.email?.split('@')[0] || 'Customer',
      rating: reviewRating,
      comment: reviewText.trim(),
    });
    if (error) {
      setReviewStatus('error');
      setReviewError('Could not submit your review. Please try again.');
      return;
    }
    setReviewStatus('done');
    setReviewText('');
    load();
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs text-neutral-400">
        <Link to="/" className="hover:text-amber-800">Home</Link>
        <ChevronRight className="w-3 h-3" />
        <Link to="/shop" className="hover:text-amber-800">Shop</Link>
        {product.categories && (
          <>
            <ChevronRight className="w-3 h-3" />
            <Link to={`/shop?category=${product.categories.slug}`} className="hover:text-amber-800">{product.categories.name}</Link>
          </>
        )}
      </nav>

      <div className="mt-8 grid gap-10 lg:grid-cols-2">
        {/* Gallery */}
        <div>
          <div className="overflow-hidden rounded-2xl bg-neutral-100 aspect-[4/5]">
            {images[activeImage] && (
              <img src={images[activeImage].url} alt={images[activeImage].alt_text ?? product.name} className="h-full w-full object-cover" />
            )}
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
              {images.map((img, i) => (
                <button
                  key={img.id}
                  onClick={() => setActiveImage(i)}
                  className={`h-20 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition-colors ${i === activeImage ? 'border-amber-700' : 'border-transparent opacity-60 hover:opacity-100'}`}
                >
                  <img src={img.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="lg:py-6">
          {product.categories && (
            <p className="section-eyebrow">{product.categories.name}</p>
          )}
          <h1 className="mt-3 font-serif text-3xl md:text-4xl leading-tight">{product.name}</h1>

          {avgRating != null && (
            <div className="mt-3 flex items-center gap-2">
              <div className="flex text-amber-600">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={s} className="w-4 h-4" fill={s <= Math.round(avgRating) ? 'currentColor' : 'none'} />
                ))}
              </div>
              <span className="text-sm text-neutral-500">{avgRating.toFixed(1)} · {reviews.length} review{reviews.length === 1 ? '' : 's'}</span>
            </div>
          )}

          <div className="mt-5 flex items-baseline gap-3">
            <span className={`font-serif text-3xl ${onSale ? 'text-red-900' : ''}`}>{formatPrice(effectivePrice)}</span>
            {onSale && <span className="text-lg text-neutral-400 line-through">{formatPrice(product.price)}</span>}
            {onSale && (
              <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-medium text-red-800">
                Save {Math.round(((product.price - effectivePrice) / product.price) * 100)}%
              </span>
            )}
          </div>

          <p className="mt-5 text-sm leading-relaxed text-neutral-600">{product.description}</p>

          {/* Stock */}
          <p className={`mt-5 flex items-center gap-2 text-sm ${soldOut ? 'text-red-700' : product.stock <= 5 ? 'text-amber-700' : 'text-emerald-700'}`}>
            <span className={`h-2 w-2 rounded-full ${soldOut ? 'bg-red-600' : product.stock <= 5 ? 'bg-amber-500' : 'bg-emerald-500'}`} />
            {soldOut ? 'Out of stock' : product.stock <= 5 ? `Only ${product.stock} left in stock` : 'In stock'}
          </p>

          {/* Sizes */}
          {product.sizes.length > 0 && (
            <div className="mt-6">
              <p className="label-text">Size</p>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    onClick={() => setSize(s)}
                    className={`min-w-[3rem] rounded-lg border px-4 py-2 text-sm transition-colors ${size === s ? 'border-neutral-900 bg-neutral-900 text-white' : 'border-neutral-300 hover:border-neutral-900'}`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Colors */}
          {product.colors.length > 0 && (
            <div className="mt-6">
              <p className="label-text">Color</p>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((c) => (
                  <button
                    key={c}
                    onClick={() => setColor(c)}
                    className={`rounded-lg border px-4 py-2 text-sm transition-colors ${color === c ? 'border-neutral-900 bg-neutral-900 text-white' : 'border-neutral-300 hover:border-neutral-900'}`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity + actions */}
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <div className="flex items-center rounded-full border border-neutral-300">
              <button onClick={() => setQty(Math.max(1, qty - 1))} className="p-3 hover:text-amber-800" aria-label="Decrease"><Minus className="w-4 h-4" /></button>
              <span className="w-10 text-center text-sm font-medium">{qty}</span>
              <button onClick={() => setQty(Math.min(product.stock || 1, qty + 1))} className="p-3 hover:text-amber-800" aria-label="Increase"><Plus className="w-4 h-4" /></button>
            </div>
            <button onClick={addToCart} disabled={soldOut} className="btn-primary flex-1 min-w-[12rem]">
              {soldOut ? 'Out of Stock' : added ? <><Check className="w-4 h-4" /> Added to Cart</> : <><ShoppingBag className="w-4 h-4" /> Add to Cart</>}
            </button>
            <button
              onClick={toggleWishlist}
              aria-label="Toggle wishlist"
              className={`rounded-full border p-3.5 transition-all ${wished ? 'border-red-300 bg-red-50 text-red-600' : 'border-neutral-300 hover:border-neutral-900'}`}
            >
              <Heart className="w-5 h-5" fill={wished ? 'currentColor' : 'none'} />
            </button>
          </div>

          <div className="mt-8 grid gap-3 border-t border-neutral-200 pt-6 text-sm text-neutral-600 sm:grid-cols-2">
            <p className="flex items-center gap-2"><Truck className="w-4 h-4 text-amber-700" /> Free shipping over $75</p>
            <p className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-amber-700" /> Cash on Delivery available</p>
          </div>
        </div>
      </div>

      {/* Reviews */}
      <section className="mt-16 border-t border-neutral-200 pt-12">
        <h2 className="section-title">Customer Reviews</h2>
        <div className="mt-8 grid gap-10 lg:grid-cols-2">
          <div className="space-y-5">
            {reviews.length === 0 ? (
              <p className="text-sm text-neutral-500">No reviews yet. Be the first to share your thoughts.</p>
            ) : (
              reviews.map((r) => (
                <article key={r.id} className="card p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium">{r.customer_name}</p>
                    <div className="flex text-amber-600">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star key={s} className="w-3.5 h-3.5" fill={s <= r.rating ? 'currentColor' : 'none'} />
                      ))}
                    </div>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-neutral-600">{r.comment}</p>
                </article>
              ))
            )}
          </div>

          <form onSubmit={submitReview} className="card h-fit p-6">
            <h3 className="font-serif text-xl">Write a Review</h3>
            {!user && (
              <p className="mt-2 text-sm text-neutral-500">
                Please <Link to="/login" className="text-amber-800 underline">sign in</Link> to leave a review.
              </p>
            )}
            <div className="mt-4">
              <p className="label-text">Rating</p>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button type="button" key={s} onClick={() => setReviewRating(s)} aria-label={`${s} stars`}>
                    <Star className={`w-6 h-6 transition-colors ${s <= reviewRating ? 'text-amber-500' : 'text-neutral-300'}`} fill={s <= reviewRating ? 'currentColor' : 'none'} />
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-4">
              <label className="label-text" htmlFor="review-name">Name (optional)</label>
              <input id="review-name" value={reviewName} onChange={(e) => setReviewName(e.target.value)} className="input-field" placeholder="Your name" />
            </div>
            <div className="mt-4">
              <label className="label-text" htmlFor="review-text">Your review</label>
              <textarea id="review-text" value={reviewText} onChange={(e) => setReviewText(e.target.value)} rows={4} className="input-field resize-none" placeholder="What did you think?" />
            </div>
            {reviewStatus === 'error' && <p className="mt-2 text-sm text-red-600">{reviewError}</p>}
            {reviewStatus === 'done' && <p className="mt-2 text-sm text-emerald-600">Thank you for your review!</p>}
            <button type="submit" disabled={reviewStatus === 'loading'} className="btn-primary mt-5 w-full">
              {reviewStatus === 'loading' ? 'Submitting…' : 'Submit Review'}
            </button>
          </form>
        </div>
      </section>

      {/* Related */}
      {related.length > 0 && (
        <section className="mt-16 border-t border-neutral-200 pt-12">
          <h2 className="section-title">You May Also Like</h2>
          <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-9 lg:grid-cols-4">
            {related.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}
    </div>
  );
}
