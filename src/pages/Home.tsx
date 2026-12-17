import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, ChevronLeft, ChevronRight, Leaf, Loader2, Quote, Sparkles, Truck } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Banner, Product, Review } from '@/lib/types';
import ProductCard from '@/components/shop/ProductCard';
import Spinner from '@/components/common/Spinner';

const TESTIMONIALS = [
  { name: 'Amélie R.', text: 'The velvet lipstick is unlike anything I have owned. The packaging alone feels like a gift, and the color lasts from morning to night.', location: 'Paris' },
  { name: 'Sofia M.', text: 'My cashmere coat arrived beautifully wrapped and fits like it was made for me. This is how luxury should feel online.', location: 'Milan' },
  { name: 'Hana K.', text: 'The radiance serum genuinely changed my skin. Three weeks in and even my friends noticed. I am a customer for life.', location: 'Tokyo' },
];

const FEATURES = [
  { icon: Sparkles, title: 'Clean Formulas', text: 'Cruelty-free beauty crafted with the finest ingredients.' },
  { icon: Truck, title: 'Cash on Delivery', text: 'Pay when your order arrives at your door.' },
  { icon: Leaf, title: 'Mindful Luxury', text: 'Small-batch production with responsibly sourced materials.' },
];

export default function Home() {
  const [newArrivals, setNewArrivals] = useState<Product[]>([]);
  const [bestSellers, setBestSellers] = useState<Product[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [heroIndex, setHeroIndex] = useState(0);

  useEffect(() => {
    async function load() {
      const [productsRes, featuredRes, bannerRes, reviewRes] = await Promise.all([
        supabase.from('products').select('*, categories(id, name, slug), product_images(*)').eq('is_active', true).order('created_at', { ascending: false }).limit(4),
        supabase.from('products').select('*, categories(id, name, slug), product_images(*)').eq('is_active', true).eq('is_featured', true).limit(4),
        supabase.from('banners').select('*').eq('is_active', true).order('sort_order').limit(3),
        supabase.from('reviews').select('*').eq('is_approved', true).order('created_at', { ascending: false }).limit(3),
      ]);
      setNewArrivals(productsRes.data ?? []);
      setBestSellers(featuredRes.data ?? []);
      setBanners(bannerRes.data ?? []);
      setReviews(reviewRes.data ?? []);
      setLoading(false);
    }
    load();
  }, []);

  useEffect(() => {
    if (banners.length <= 1) return;
    const t = setInterval(() => setHeroIndex((i) => (i + 1) % banners.length), 6000);
    return () => clearInterval(t);
  }, [banners.length]);

  const hero = banners[heroIndex];
  const slide = (dir: number) => {
    setHeroIndex((i) => (i + dir + banners.length) % banners.length);
  };

  return (
    <div>
      {/* ============ HERO ============ */}
      <section className="relative h-[72vh] min-h-[520px] overflow-hidden bg-neutral-900">
        {hero?.image_url ? (
          <>
            {banners.map((b, i) => (
              <img
                key={b.id}
                src={b.image_url ?? ''}
                alt=""
                className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${i === heroIndex ? 'opacity-100' : 'opacity-0'}`}
              />
            ))}
          </>
        ) : (
          <img
            src="https://images.pexels.com/photos/2688992/pexels-photo-2688992.jpeg?auto=compress&cs=tinysrgb&w=1800"
            alt="Maison Adan Belle editorial"
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-transparent" />

        <div className="relative mx-auto flex h-full max-w-7xl flex-col items-center justify-center px-4 text-center">
          <p className="animate-fade-up text-xs uppercase tracking-[0.5em] text-amber-300">
            {hero?.subtitle ?? 'New Season · Autumn Collection'}
          </p>
          <h1 className="animate-fade-up mt-5 max-w-3xl font-serif text-5xl md:text-7xl leading-tight text-white">
            {hero?.title ?? 'Beauty, Tailored to You'}
          </h1>
          <p className="animate-fade-up mt-5 max-w-xl text-base text-neutral-200 leading-relaxed">
            Discover luxury makeup and fashion crafted with intention — where every detail is designed to make you feel extraordinary.
          </p>
          <div className="animate-fade-up mt-9 flex flex-col sm:flex-row gap-4">
            <Link to="/shop" className="btn-gold">
              {hero?.button_text ?? 'Shop Now'}
            </Link>
            <Link to="/shop?sort=newest" className="inline-flex items-center justify-center gap-2 rounded-full border border-white/70 px-8 py-3.5 text-xs font-medium uppercase tracking-[0.2em] text-white transition-all hover:bg-white hover:text-neutral-900">
              Explore Collection <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {banners.length > 1 && (
          <>
            <button onClick={() => slide(-1)} aria-label="Previous" className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-white/15 p-3 text-white backdrop-blur transition hover:bg-white/30">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button onClick={() => slide(1)} aria-label="Next" className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-white/15 p-3 text-white backdrop-blur transition hover:bg-white/30">
              <ChevronRight className="w-5 h-5" />
            </button>
            <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 gap-2">
              {banners.map((_, i) => (
                <button key={i} onClick={() => setHeroIndex(i)} aria-label={`Slide ${i + 1}`} className={`h-1 rounded-full transition-all ${i === heroIndex ? 'w-8 bg-amber-400' : 'w-3 bg-white/50'}`} />
              ))}
            </div>
          </>
        )}
      </section>

      {/* ============ FEATURES ============ */}
      <section className="border-b border-neutral-800 bg-cream-200">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-3 sm:px-6">
          {FEATURES.map((f) => (
            <div key={f.title} className="flex items-start gap-4">
              <div className="rounded-full bg-amber-600/15 p-3 text-amber-500">
                <f.icon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-medium uppercase tracking-wider">{f.title}</h3>
                <p className="mt-1 text-sm text-neutral-500">{f.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ============ NEW ARRIVALS ============ */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="flex items-end justify-between">
          <div>
            <p className="section-eyebrow">Just Landed</p>
            <h2 className="section-title mt-2">New Arrivals</h2>
          </div>
          <Link to="/shop?sort=newest" className="group flex items-center gap-2 text-xs uppercase tracking-widest text-neutral-400 hover:text-amber-500">
            View All <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
        {loading ? (
          <Spinner label="Loading products..." />
        ) : (
          <div className="mt-9 grid grid-cols-2 gap-x-5 gap-y-9 lg:grid-cols-4">
            {newArrivals.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </section>

      {/* ============ PROMO BANNER ============ */}
      <section className="relative overflow-hidden bg-cream-300 py-24">
        <img src="https://images.pexels.com/photos/2113855/pexels-photo-2113855.jpeg?auto=compress&cs=tinysrgb&w=1800" alt="" className="absolute inset-0 h-full w-full object-cover opacity-20" />
        <div className="relative mx-auto max-w-3xl px-4 text-center">
          <p className="text-xs uppercase tracking-[0.5em] text-amber-400">Limited Time</p>
          <h2 className="mt-4 font-serif text-4xl md:text-5xl text-white">The Autumn Edit</h2>
          <p className="mt-4 text-neutral-300 leading-relaxed">
            Warm nudes, deep burgundies and silks that move like water. Discover pieces composed for the season of quiet luxury.
          </p>
          <Link to="/shop" className="btn-gold mt-8">Shop the Edit</Link>
        </div>
      </section>

      {/* ============ BEST SELLERS ============ */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="flex items-end justify-between">
          <div>
            <p className="section-eyebrow">Most Loved</p>
            <h2 className="section-title mt-2">Best Sellers</h2>
          </div>
          <Link to="/shop" className="group flex items-center gap-2 text-xs uppercase tracking-widest text-neutral-400 hover:text-amber-500">
            View All <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
        {loading ? (
          <Spinner label="Loading products..." />
        ) : bestSellers.length > 0 ? (
          <div className="mt-9 grid grid-cols-2 gap-x-5 gap-y-9 lg:grid-cols-4">
            {bestSellers.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        ) : (
          <p className="mt-9 text-sm text-neutral-400">Featured products will appear here once marked in the dashboard.</p>
        )}
      </section>

      {/* ============ TESTIMONIALS ============ */}
      <section className="bg-cream-200 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center">
            <p className="section-eyebrow">Kind Words</p>
            <h2 className="section-title mt-2">What Our Customers Say</h2>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <figure key={t.name} className="card flex h-full flex-col p-7">
                <Quote className="w-7 h-7 text-amber-500" />
                <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-neutral-300">{t.text}</blockquote>
                <figcaption className="mt-6 border-t border-neutral-800 pt-4">
                  <p className="text-sm font-medium text-cream-50">{t.name}</p>
                  <p className="text-xs text-neutral-400">{t.location}</p>
                </figcaption>
              </figure>
            ))}
          </div>
          {reviews.length > 0 && (
            <p className="mt-8 text-center text-xs text-neutral-500">{reviews.length}+ verified reviews from our community</p>
          )}
        </div>
      </section>

      {/* ============ NEWSLETTER ============ */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="card relative overflow-hidden px-6 py-14 text-center sm:px-12">
          <div className="mx-auto max-w-xl">
            <p className="section-eyebrow">Stay in Touch</p>
            <h2 className="section-title mt-2">Join the Maison</h2>
            <p className="mt-4 text-sm leading-relaxed text-neutral-500">
              Be the first to discover new arrivals, private sales and stories from the atelier. Enjoy 10% off your first order when you subscribe.
            </p>
            <HomeNewsletter />
          </div>
        </div>
      </section>
    </div>
  );
}

function HomeNewsletter() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');

  async function subscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\S@\S+\.\S+$/.test(email)) {
      setStatus('error');
      setMessage('Please enter a valid email address.');
      return;
    }
    setStatus('loading');
    const { error } = await supabase
      .from('newsletter_subscribers')
      .insert({ email: email.trim().toLowerCase() });
    if (error && error.code !== '23505') {
      setStatus('error');
      setMessage('Something went wrong. Please try again.');
      return;
    }
    setStatus('done');
    setMessage('Welcome to the Maison. Enjoy 10% off your first order.');
    setEmail('');
  }

  return (
    <form onSubmit={subscribe} className="mt-8 flex flex-col sm:flex-row gap-3">
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Your email address"
        className="input-field flex-1 rounded-full text-center sm:text-left"
      />
      <button type="submit" disabled={status === 'loading'} className="btn-gold">
        {status === 'loading' ? <Loader2 className="w-4 h-4 animate-spin" /> : status === 'done' ? <><Check className="w-4 h-4" /> Subscribed</> : 'Subscribe'}
      </button>
      {message && (
        <p className={`sm:absolute sm:mt-14 text-xs ${status === 'error' ? 'text-red-600' : 'text-emerald-600'}`}>{message}</p>
      )}
    </form>
  );
}
