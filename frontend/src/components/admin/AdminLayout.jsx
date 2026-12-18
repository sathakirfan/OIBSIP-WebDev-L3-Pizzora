import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Boxes,
  ChefHat,
  ExternalLink,
  Flame,
  LayoutDashboard,
  LogOut,
  Menu,
  PackageCheck,
  Pizza,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { scrollToTop } from '../../utils/scroll';

const ADMIN_NAV = [
  { label: 'Overview', to: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Products', to: '/admin/products', icon: Pizza },
  { label: 'Inventory', to: '/admin/inventory', icon: Boxes },
  { label: 'Orders', to: '/admin/orders', icon: PackageCheck },
];

export function AdminLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { pathname } = useLocation();
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleNavClick = (targetPath) => {
    setSidebarOpen(false);
    if (pathname === targetPath) {
      scrollToTop('smooth');
    }
  };

  const handleLogout = async () => {
    await logout();
    showToast({
      title: 'Admin Signed Out',
      message: 'Session ended safely.',
      type: 'info',
    });
    navigate('/admin/login');
  };

  const navClass = ({ isActive }) =>
    `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${
      isActive
        ? 'bg-brand-orange text-white shadow-soft'
        : 'text-brand-cream/75 hover:bg-white/10 hover:text-white'
    }`;

  const SidebarContent = (
    <div className="h-full flex flex-col justify-between bg-brand-black text-brand-cream p-5">
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <Link
            to="/admin"
            onClick={() => handleNavClick('/admin')}
            className="flex items-center gap-2.5"
          >
            <span className="w-10 h-10 rounded-2xl bg-brand-orange text-white flex items-center justify-center">
              <Flame className="w-5 h-5" />
            </span>
            <div>
              <span className="font-display font-bold text-lg text-white block leading-none">
                PIZZORA
              </span>
              <span className="text-[10px] font-bold uppercase tracking-widest text-brand-orange">
                Admin Kitchen
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-brand-cream/70 hover:text-white"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="space-y-1.5" aria-label="Admin navigation">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => handleNavClick(item.to)}
                className={navClass}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 pt-6 border-t border-white/10">
        <div className="px-3 py-2 rounded-xl bg-white/5 text-xs">
          <p className="font-semibold text-white truncate">{user?.name}</p>
          <p className="text-brand-cream/60 truncate">{user?.email}</p>
        </div>

        <Link
          to="/"
          onClick={() => handleNavClick('/')}
          className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-brand-cream/75 hover:text-white hover:bg-white/10 transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          Customer Storefront
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-red-400 hover:bg-red-500/10 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-brand-cream text-brand-text flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-brand-black/60"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-64 h-full">{SidebarContent}</aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-brand-surface border-b border-brand-black/10 px-4 sm:px-6 lg:px-8 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden w-9 h-9 rounded-xl border border-brand-black/15 flex items-center justify-center"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs font-semibold text-brand-muted">
              <ChefHat className="w-4 h-4 text-brand-orange" />
              <span>Operations &amp; Inventory Control</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <nav className="hidden md:flex items-center gap-1" aria-label="Admin quick navigation">
              {ADMIN_NAV.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => handleNavClick(item.to)}
                  className={({ isActive }) =>
                    `px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      isActive
                        ? 'bg-brand-orange/15 text-brand-orange'
                        : 'text-brand-muted hover:text-brand-black'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-brand-orange/10 text-brand-orange">
              Role: Admin
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
