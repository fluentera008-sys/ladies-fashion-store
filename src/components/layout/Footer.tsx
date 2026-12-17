import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Instagram, Facebook, Twitter, Mail, Check } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export default function Footer() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');

  async function subscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setStatus('error');
      setMessage('Please enter a valid email address.');
      return;
    }
    setStatus('loading');
    const { error } = await supabase.from('newsletter_subscribers').insert({ email: email.trim().toLowerCase() });
    if (error) {
      if (error.code === '23505') {
        setStatus('done');
        setMessage('You are already subscribed. Merci!');
      } else {
        setStatus('error');
        setMessage('Something went wrong. Please try again.');
      }
      return;
    }
    setStatus('done');
    setMessage('Welcome to the Maison. Check your inbox for a special treat.');
    setEmail('');
  }

  return (
    <footer className="border-t border-neutral-800 bg-cream-300 text-neutral-300">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-16">
        <div className="grid gap-12 md:grid-cols-4">
          <div className="md:col-span-2 max-w-md">
            <div className="flex flex-col">
              <span className="font-serif text-2xl tracking-[0.2em] text-white">MAISON ADAN BELLE</span>
              <span className="text-[10px] tracking-[0.4em] text-amber-500 uppercase mt-1">Beauty &amp; Fashion</span>
            </div>
            <p className="mt-5 text-sm leading-relaxed text-neutral-400">
              Considered beauty and quietly luxurious fashion, crafted in small batches with the finest ingredients and fabrics. Parisian spirit, made for everywhere.
            </p>
            <div className="mt-6 flex gap-3">
              <a href="https://instagram.com" target="_blank" rel="noreferrer" aria-label="Instagram" className="p-2 rounded-full border border-neutral-700 hover:border-amber-500 hover:text-amber-500 transition-colors">
                <Instagram className="w-4 h-4" />
              </a>
              <a href="https://facebook.com" target="_blank" rel="noreferrer" aria-label="Facebook" className="p-2 rounded-full border border-neutral-700 hover:border-amber-500 hover:text-amber-500 transition-colors">
                <Facebook className="w-4 h-4" />
              </a>
              <a href="https://twitter.com" target="_blank" rel="noreferrer" aria-label="Twitter" className="p-2 rounded-full border border-neutral-700 hover:border-amber-500 hover:text-amber-500 transition-colors">
                <Twitter className="w-4 h-4" />
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-xs uppercase tracking-[0.3em] text-amber-500">Shop</h3>
            <ul className="mt-5 space-y-3 text-sm">
              <li><Link to="/shop" className="hover:text-white transition-colors">All Products</Link></li>
              <li><Link to="/shop?category=makeup" className="hover:text-white transition-colors">Makeup</Link></li>
              <li><Link to="/shop?category=skincare" className="hover:text-white transition-colors">Skincare</Link></li>
              <li><Link to="/shop?category=fashion" className="hover:text-white transition-colors">Fashion</Link></li>
              <li><Link to="/shop?category=accessories" className="hover:text-white transition-colors">Accessories</Link></li>
              <li><Link to="/shop?category=fragrance" className="hover:text-white transition-colors">Fragrance</Link></li>
              <li><Link to="/shop?category=haircare" className="hover:text-white transition-colors">Haircare</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs uppercase tracking-[0.3em] text-amber-500">Newsletter</h3>
            <p className="mt-5 text-sm text-neutral-400">Receive new arrivals and private offers.</p>
            <form onSubmit={subscribe} className="mt-4 flex gap-2">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your email"
                className="w-full min-w-0 rounded-md border border-neutral-700 bg-neutral-900 px-4 py-2.5 text-sm text-white placeholder-neutral-500 outline-none focus:border-amber-500"
              />
              <button
                type="submit"
                disabled={status === 'loading'}
                className="shrink-0 rounded-md bg-amber-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-amber-500 transition-colors disabled:opacity-60"
              >
                {status === 'loading' ? '...' : <Mail className="w-4 h-4" />}
              </button>
            </form>
            {message && (
              <p className={`mt-3 flex items-center gap-1.5 text-xs ${status === 'error' ? 'text-red-400' : 'text-emerald-400'}`}>
                {status === 'done' && <Check className="w-3.5 h-3.5" />}
                {message}
              </p>
            )}
          </div>
        </div>

        <div className="mt-14 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-neutral-800 pt-8 text-xs text-neutral-500">
          <p>© {new Date().getFullYear()} Maison Adan Belle. All rights reserved.</p>
          <p className="flex items-center gap-1.5">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
            Cash on Delivery available
          </p>
        </div>
      </div>
    </footer>
  );
}
