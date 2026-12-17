import { useEffect, useState } from 'react';
import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router-dom';
import type { NavLinkProps } from 'react-router-dom';
import {
  BadgePercent, Images, LayoutDashboard, Loader2, LogOut, Menu, MessageSquare,
  Package, Settings, ShoppingCart, Users, X,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { navigate } from '@/lib/navigate';

const NAV = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/banners', label: 'Banners', icon: Images },
  { to: '/admin/coupons', label: 'Coupons', icon: BadgePercent },
  { to: '/admin/reviews', label: 'Reviews', icon: MessageSquare },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export default function AdminLayout() {
  const { user, isAdmin, loading } = useAuth();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => setSidebarOpen(false), [location.pathname]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream-100">
        <Loader2 className="w-7 h-7 animate-spin text-amber-700" />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (!isAdmin) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-cream-100 px-4 text-center">
        <p className="section-eyebrow">Restricted</p>
        <h1 className="mt-3 font-serif text-4xl">Admins Only</h1>
        <p className="mt-4 max-w-sm text-sm text-neutral-500">
          Your account does not have store administration privileges. If you believe this is a mistake, contact the store owner.
        </p>
        <Link to="/" className="btn-primary mt-8">Back to Store</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream-100">
      {/* Mobile top bar */}
      <div className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-neutral-800 bg-neutral-950 px-4 text-white lg:hidden">
        <span className="font-serif tracking-[0.2em]">MAISON ADAN BELLE · Admin</span>
        <button onClick={() => setSidebarOpen(!sidebarOpen)} aria-label="Toggle menu">
          {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      <div className="flex">
        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 w-64 transform bg-neutral-950 text-neutral-300 transition-transform duration-300 lg:sticky lg:h-screen lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
        >
          <div className="flex h-16 items-center border-b border-neutral-800 px-6">
            <div className="flex flex-col leading-none">
              <span className="font-serif text-lg tracking-[0.18em] text-white">MAISON ADAN BELLE</span>
              <span className="text-[9px] uppercase tracking-[0.4em] text-amber-500">Admin Dashboard</span>
            </div>
          </div>
          <nav className="space-y-1 p-4">
            {NAV.map((item) => (
              <NavSideLink
                key={item.to}
                to={item.to}
                end={item.end}
                icon={item.icon}
                label={item.label}
              />
            ))}
          </nav>
          <div className="absolute inset-x-0 bottom-0 border-t border-neutral-800 p-4">
            <Link to="/" className="flex items-center gap-3 rounded-lg px-4 py-2.5 text-sm hover:bg-neutral-900 hover:text-white">
              Storefront
            </Link>
            <button
              onClick={async () => {
                await supabase.auth.signOut();
                navigate('/');
              }}
              className="flex w-full items-center gap-3 rounded-lg px-4 py-2.5 text-sm hover:bg-neutral-900 hover:text-white"
            >
              <LogOut className="w-4.5 h-4.5" /> Sign Out
            </button>
          </div>
        </aside>

        {sidebarOpen && <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setSidebarOpen(false)} />}

        {/* Content */}
        <main className="min-w-0 flex-1 p-4 sm:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function NavSideLink({ to, end, icon: Icon, label }: NavLinkProps & { icon: React.ComponentType<React.SVGProps<SVGSVGElement>>; label: string }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `flex items-center gap-3 rounded-lg px-4 py-2.5 text-sm transition-colors ${
          isActive ? 'bg-amber-700/20 text-amber-400' : 'hover:bg-neutral-900 hover:text-white'
        }`
      }
    >
      <Icon className="w-4 h-4" />
      {label}
    </NavLink>
  );
}
