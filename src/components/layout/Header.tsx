import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Heart, Menu, Search, ShoppingBag, User as UserIcon, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';

interface NavCategory {
  id: string;
  name: string;
  slug: string;
}

export default function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [categories, setCategories] = useState<NavCategory[]>([]);
  const { user, isAdmin } = useAuth();
  const { count } = useCart();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    supabase
      .from('categories')
      .select('id, name, slug')
      .order('sort_order', { ascending: true })
      .then(({ data }) => setCategories(data ?? []));
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
    setSearchOpen(false);
  }, [location.pathname]);

  return (
    <header className={`sticky top-0 z-50 bg-cream-100/95 backdrop-blur border-b transition-all ${scrolled ? 'border-neutral-800 shadow-[0_2px_24px_rgba(0,0,0,0.4)]' : 'border-neutral-800/60'}`}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex h-16 items-center justify-between gap-4">
          <nav className="hidden lg:flex items-center gap-8 flex-1">
            <NavLink to="/">Home</NavLink>
            <NavLink to="/shop">Shop</NavLink>
            {categories.slice(0, 3).map((c) => (
              <NavLink key={c.id} to={`/shop?category=${c.slug}`}>{c.name}</NavLink>
            ))}
          </nav>

          <button className="lg:hidden p-2 -ml-2" onClick={() => setOpen(!open)} aria-label="Menu">
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <Link to="/" className="flex flex-col items-center leading-none">
            <span className="font-serif text-xl md:text-2xl tracking-[0.2em] text-cream-50">MAISON ADAN BELLE</span>
            <span className="hidden sm:block text-[10px] tracking-[0.4em] text-amber-500 uppercase mt-1">Beauty &amp; Fashion</span>
          </Link>

          <div className="flex items-center justify-end gap-1 sm:gap-2 flex-1">
            <button className="p-2 hover:text-amber-700 transition-colors" onClick={() => setSearchOpen(!searchOpen)} aria-label="Search">
              <Search className="w-5 h-5" />
            </button>
            {isAdmin && (
              <Link to="/admin" className="hidden md:inline px-3 py-1.5 text-xs uppercase tracking-widest text-amber-500 border border-amber-600/40 rounded-full hover:bg-amber-600/10 transition-colors">
                Admin
              </Link>
            )}
            <Link to={user ? '/account' : '/login'} className="p-2 hover:text-amber-700 transition-colors" aria-label="Account">
              <UserIcon className="w-5 h-5" />
            </Link>
            <Link to="/wishlist" className="p-2 hover:text-amber-700 transition-colors relative" aria-label="Wishlist">
              <Heart className="w-5 h-5" />
            </Link>
            <Link to="/cart" className="p-2 hover:text-amber-700 transition-colors relative" aria-label="Cart">
              <ShoppingBag className="w-5 h-5" />
              {count > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-amber-700 text-white text-[10px] flex items-center justify-center">
                  {count}
                </span>
              )}
            </Link>
          </div>
        </div>

        {searchOpen && (
          <form
            className="pb-4 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              navigate(`/shop?q=${encodeURIComponent(query)}`);
              setSearchOpen(false);
              setQuery('');
            }}
          >
            <input
              autoFocus
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products..."
              className="flex-1 rounded-full border border-neutral-700 bg-cream-300 px-5 py-2.5 text-sm text-cream-50 placeholder-neutral-500 outline-none focus:border-amber-600"
            />
            <button type="submit" className="rounded-full bg-cream-50 text-neutral-900 px-6 text-sm hover:bg-amber-600 hover:text-white transition-colors">
              Search
            </button>
          </form>
        )}
      </div>

      {open && (
        <nav className="lg:hidden border-t border-neutral-800 bg-cream-100 px-4 py-4 space-y-1">
          <MobileLink to="/">Home</MobileLink>
          <MobileLink to="/shop">Shop All</MobileLink>
          {categories.map((c) => (
            <MobileLink key={c.id} to={`/shop?category=${c.slug}`}>{c.name}</MobileLink>
          ))}
          {isAdmin && <MobileLink to="/admin">Admin Dashboard</MobileLink>}
        </nav>
      )}
    </header>
  );
}

function NavLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <Link to={to} className="text-sm uppercase tracking-widest text-neutral-300 hover:text-amber-500 transition-colors">
      {children}
    </Link>
  );
}

function MobileLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <Link to={to} className="block px-2 py-2.5 text-sm uppercase tracking-widest text-neutral-200 hover:text-amber-500">
      {children}
    </Link>
  );
}
