import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Flame, Menu, ShoppingBag, User, X } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { scrollToTop } from '../../utils/scroll';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Menu', to: '/menu' },
  { label: 'Build Your Pizza', to: '/build-pizza' },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();
  const { totalItems } = useCart();
  const { user, isAuthenticated } = useAuth();

  const handleNavClick = (targetPath) => {
    setMobileOpen(false);
    if (pathname === targetPath) {
      scrollToTop('smooth');
    }
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm font-semibold transition-colors px-3 py-2 rounded-xl ${
      isActive
        ? 'text-brand-orange bg-brand-orange/10'
        : 'text-brand-text hover:text-brand-orange'
    }`;

  const profileTarget = isAuthenticated ? '/profile' : '/login';

  return (
    <header className="sticky top-0 z-40 border-b border-brand-black/10 bg-brand-cream/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 min-h-[4.25rem] flex items-center justify-between gap-4">
        <Link
          to="/"
          className="flex items-center gap-2.5 group shrink-0"
          onClick={() => handleNavClick('/')}
        >
          <span className="w-10 h-10 rounded-2xl bg-brand-orange text-white flex items-center justify-center shadow-soft group-hover:scale-105 transition-transform">
            <Flame className="w-5 h-5" />
          </span>
          <div className="leading-tight">
            <span className="font-display font-bold text-xl tracking-tight text-brand-black block">
              PIZZORA
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-muted block">
              Wood-Fired Kitchen
            </span>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              onClick={() => handleNavClick(link.to)}
              className={navLinkClass}
            >
              {link.label}
            </NavLink>
          ))}
          {isAuthenticated && (
            <NavLink
              to="/dashboard"
              onClick={() => handleNavClick('/dashboard')}
              className={navLinkClass}
            >
              Dashboard
            </NavLink>
          )}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            to="/cart"
            onClick={() => handleNavClick('/cart')}
            aria-label={`Shopping cart with ${totalItems} items`}
            className="relative inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-brand-surface border border-brand-black/10 text-sm font-semibold text-brand-black hover:border-brand-orange hover:text-brand-orange transition-colors shadow-sm"
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="hidden sm:inline">Cart</span>
            <span className="inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1.5 rounded-full bg-brand-orange text-white text-xs font-bold">
              {totalItems}
            </span>
          </Link>

          <Link
            to={profileTarget}
            onClick={() => handleNavClick(profileTarget)}
            className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-black text-white text-sm font-semibold hover:bg-brand-orange transition-colors shadow-sm"
          >
            <User className="w-4 h-4" />
            <span>
              {isAuthenticated ? user?.name?.split(' ')[0] || 'Profile' : 'Login / Profile'}
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="lg:hidden w-10 h-10 rounded-xl bg-brand-surface border border-brand-black/10 flex items-center justify-center text-brand-black hover:border-brand-orange transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="lg:hidden overflow-hidden border-t border-brand-black/10 bg-brand-surface"
          >
            <nav className="px-4 py-4 flex flex-col gap-1" aria-label="Mobile navigation">
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  onClick={() => handleNavClick(link.to)}
                  className={({ isActive }) =>
                    `px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${
                      isActive
                        ? 'bg-brand-orange/10 text-brand-orange'
                        : 'text-brand-text hover:bg-brand-cream'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
              {isAuthenticated && (
                <NavLink
                  to="/dashboard"
                  onClick={() => handleNavClick('/dashboard')}
                  className={({ isActive }) =>
                    `px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${
                      isActive
                        ? 'bg-brand-orange/10 text-brand-orange'
                        : 'text-brand-text hover:bg-brand-cream'
                    }`
                  }
                >
                  Dashboard
                </NavLink>
              )}
              <Link
                to={profileTarget}
                onClick={() => handleNavClick(profileTarget)}
                className="mt-2 px-4 py-3 rounded-xl bg-brand-black text-white text-sm font-semibold flex items-center justify-center gap-2"
              >
                <User className="w-4 h-4" />
                <span>
                  {isAuthenticated ? `${user?.name?.split(' ')[0]} (Profile)` : 'Login / Profile'}
                </span>
              </Link>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
