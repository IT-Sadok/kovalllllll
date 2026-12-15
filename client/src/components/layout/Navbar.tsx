import React, { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../../store/authStore';
import { useCartStore } from '../../store/cartStore';
import { getCartItems } from '../../api/cart';
import { signOut } from '../../api/auth';
import { getSupportUnreadCount } from '../../api/support';

const DroneIcon = () => (
  <svg className="w-7 h-7" viewBox="0 0 32 32" fill="none">
    <circle cx="16" cy="16" r="4" fill="#00d4ff" />
    <circle cx="16" cy="16" r="6" stroke="#00d4ff" strokeWidth="1" strokeOpacity="0.4" fill="none" />
    {/* Arms */}
    <line x1="16" y1="10" x2="8" y2="4" stroke="#00d4ff" strokeWidth="1.5" />
    <line x1="16" y1="10" x2="24" y2="4" stroke="#00d4ff" strokeWidth="1.5" />
    <line x1="16" y1="22" x2="8" y2="28" stroke="#00d4ff" strokeWidth="1.5" />
    <line x1="16" y1="22" x2="24" y2="28" stroke="#00d4ff" strokeWidth="1.5" />
    {/* Rotors */}
    <ellipse cx="8" cy="4" rx="6" ry="2" stroke="#00d4ff" strokeWidth="1.2" strokeOpacity="0.7" fill="none" />
    <ellipse cx="24" cy="4" rx="6" ry="2" stroke="#00d4ff" strokeWidth="1.2" strokeOpacity="0.7" fill="none" />
    <ellipse cx="8" cy="28" rx="6" ry="2" stroke="#00d4ff" strokeWidth="1.2" strokeOpacity="0.7" fill="none" />
    <ellipse cx="24" cy="28" rx="6" ry="2" stroke="#00d4ff" strokeWidth="1.2" strokeOpacity="0.7" fill="none" />
  </svg>
);

const CartIcon = ({ count }: { count: number }) => (
  <div className="relative">
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
      />
    </svg>
    {count > 0 && (
      <span className="absolute -top-2 -right-2 w-4 h-4 bg-cyan-400 text-black text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse-glow">
        {count > 9 ? '9+' : count}
      </span>
    )}
  </div>
);

const Navbar: React.FC = () => {
  const { user, clear } = useAuthStore();
  const { itemCount, setItemCount } = useCartStore();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const { data: unreadSupport = 0 } = useQuery({
    queryKey: ['support', 'unread'],
    queryFn: getSupportUnreadCount,
    enabled: user?.role === 'Admin',
  });

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handler);
    return () => window.removeEventListener('scroll', handler);
  }, []);

  // Fetch cart count on mount if logged in
  useEffect(() => {
    if (user) {
      getCartItems()
        .then((items) => setItemCount(items.length))
        .catch(() => {});
    }
  }, [user, setItemCount]);

  const handleLogout = async () => {
    // Only the server can drop an HttpOnly cookie.
    try {
      await signOut();
    } finally {
      clear();
    }
    navigate('/');
    setMenuOpen(false);
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium whitespace-nowrap transition-colors duration-200 ${
      isActive ? 'text-cyan-400' : 'text-slate-400 hover:text-white'
    }`;

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
        scrolled || menuOpen
          ? 'bg-[#080b14]/90 backdrop-blur-xl border-b border-[rgba(0,212,255,0.08)]'
          : 'bg-transparent'
      }`}
    >
      <div className="max-w-400 mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 h-16">
          {/* Logo */}
          <Link to="/" id="nav-logo" className="flex items-center gap-2 group">
            <DroneIcon />
            <span
              className={`font-orbitron font-bold text-lg text-white group-hover:text-cyan-400 transition-colors ${
                user?.role === 'Admin' ? 'lg:hidden xl:inline' : ''
              }`}
            >
              DRONE<span className="text-cyan-400">BUILDER</span>
            </span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-3 xl:gap-6">
            <NavLink to="/" id="nav-home" className={navLinkClass} end>Catalog</NavLink>
            <NavLink to="/builder" id="nav-builder" className={navLinkClass}>Builder</NavLink>
            {user?.role === 'Admin' && (
              <>
                <NavLink to="/admin/products" id="nav-admin-products" className={navLinkClass}>
                  Products
                </NavLink>
                <NavLink to="/admin/warehouse" id="nav-admin-warehouse" className={navLinkClass}>
                  Warehouse
                </NavLink>
                <NavLink to="/admin/import" id="nav-admin-import" className={navLinkClass}>
                  Import
                </NavLink>
                <NavLink to="/admin/orders" id="nav-admin-orders" className={navLinkClass}>
                  Manage Orders
                </NavLink>
                <NavLink to="/admin/support" id="nav-admin-support" className={navLinkClass}>
                  Support
                  {unreadSupport > 0 && (
                    <span className="ml-1.5 inline-flex min-w-4.5 h-4.5 px-1 items-center justify-center rounded-full bg-red-500 text-white text-[11px] font-bold">
                      {unreadSupport > 9 ? '9+' : unreadSupport}
                    </span>
                  )}
                </NavLink>
              </>
            )}
          </nav>

          {/* Right side */}
          <div className="flex items-center gap-3">
            {user ? (
              <>
                <NavLink
                  to="/cart"
                  id="nav-cart"
                  className="p-2 text-slate-400 hover:text-cyan-400 transition-colors"
                >
                  <CartIcon count={itemCount} />
                </NavLink>
                <NavLink
                  to="/builds"
                  id="nav-builds"
                  className={({ isActive }) =>
                    `hidden sm:block text-sm font-medium whitespace-nowrap transition-colors ${
                      isActive ? 'text-cyan-400' : 'text-slate-400 hover:text-white'
                    }`
                  }
                >
                  My builds
                </NavLink>
                <NavLink
                  to="/orders"
                  id="nav-orders"
                  className={({ isActive }) =>
                    `hidden sm:block text-sm font-medium whitespace-nowrap transition-colors ${
                      isActive ? 'text-cyan-400' : 'text-slate-400 hover:text-white'
                    }`
                  }
                >
                  Orders
                </NavLink>
                <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-white/10">
                  <span className="hidden 2xl:block text-xs text-slate-500 max-w-[120px] truncate">
                    {user.email}
                  </span>
                  {user.role === 'Admin' && (
                    <span className="lg:hidden xl:inline text-xs px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-400 border border-violet-500/30 font-medium">
                      Admin
                    </span>
                  )}
                  <button
                    onClick={handleLogout}
                    id="nav-logout"
                    className="text-sm text-slate-400 hover:text-red-400 transition-colors cursor-pointer"
                  >
                    Logout
                  </button>
                </div>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  id="nav-login"
                  className="text-sm text-slate-400 hover:text-white transition-colors whitespace-nowrap"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  id="nav-register"
                  className="hidden sm:block text-sm px-4 py-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/20 transition-all duration-200"
                >
                  Register
                </Link>
              </>
            )}

            {/* Mobile hamburger */}
            <button
              className="lg:hidden text-slate-400 hover:text-white transition-colors"
              onClick={() => setMenuOpen(!menuOpen)}
              id="nav-mobile-toggle"
              aria-label="Menu"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {menuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="lg:hidden border-t border-white/5 py-4 space-y-2">
            <NavLink to="/" className={navLinkClass} onClick={() => setMenuOpen(false)} end>
              <div className="py-2">Catalog</div>
            </NavLink>
            <NavLink to="/builder" className={navLinkClass} onClick={() => setMenuOpen(false)}>
              <div className="py-2">Builder</div>
            </NavLink>
            {user && (
              <>
                <NavLink to="/cart" className={navLinkClass} onClick={() => setMenuOpen(false)}>
                  <div className="py-2">Cart ({itemCount})</div>
                </NavLink>
                <NavLink to="/builds" className={navLinkClass} onClick={() => setMenuOpen(false)}>
                  <div className="py-2">My builds</div>
                </NavLink>
                <NavLink to="/orders" className={navLinkClass} onClick={() => setMenuOpen(false)}>
                  <div className="py-2">Orders</div>
                </NavLink>
              </>
            )}
            {user?.role === 'Admin' && (
              <>
                <NavLink to="/admin/products" className={navLinkClass} onClick={() => setMenuOpen(false)}>
                  <div className="py-2">Admin Products</div>
                </NavLink>
                <NavLink to="/admin/warehouse" className={navLinkClass} onClick={() => setMenuOpen(false)}>
                  <div className="py-2">Warehouse</div>
                </NavLink>
                <NavLink to="/admin/import" className={navLinkClass} onClick={() => setMenuOpen(false)}>
                  <div className="py-2">Import</div>
                </NavLink>
                <NavLink to="/admin/orders" className={navLinkClass} onClick={() => setMenuOpen(false)}>
                  <div className="py-2">Manage Orders</div>
                </NavLink>
                <NavLink to="/admin/support" className={navLinkClass} onClick={() => setMenuOpen(false)}>
                  <div className="py-2">Support{unreadSupport > 0 && ` (${unreadSupport})`}</div>
                </NavLink>
              </>
            )}
            {user ? (
              <button
                onClick={handleLogout}
                className="block py-2 text-sm font-medium text-slate-400 hover:text-red-400 transition-colors cursor-pointer"
              >
                Logout
              </button>
            ) : (
              <NavLink to="/register" className={navLinkClass} onClick={() => setMenuOpen(false)}>
                <div className="py-2">Register</div>
              </NavLink>
            )}
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;
