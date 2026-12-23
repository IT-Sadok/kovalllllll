import React, { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../../store/authStore';
import { useCartStore } from '../../store/cartStore';
import { getCartItems } from '../../api/cart';
import { signOut } from '../../api/auth';
import { getSupportUnreadCount } from '../../api/support';
import SupportNavButton from '../support/SupportNavButton';
import NavSearch from './NavSearch';

const CartIcon = ({ count }: { count: number }) => (
  <div className="relative">
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
      />
    </svg>
    {count > 0 && (
      <span className="absolute -top-2 -right-2 w-4 h-4 bg-white text-navy text-[11px] font-bold rounded-full flex items-center justify-center">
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
  const isAdmin = user?.role === 'Admin';

  const { data: unreadSupport = 0 } = useQuery({
    queryKey: ['support', 'unread'],
    queryFn: getSupportUnreadCount,
    enabled: user?.role === 'Admin',
  });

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
    `text-sm font-semibold whitespace-nowrap rounded-md transition-colors ${
      isActive ? 'bg-white text-brand' : 'text-white hover:bg-white/10'
    }`;
  const desktopLinkClass = (state: { isActive: boolean }) => `${navLinkClass(state)} px-3 py-2`;
  const menuLinkClass = (state: { isActive: boolean }) => `${navLinkClass(state)} block px-3 py-1`;

  return (
    <header
      className="site-header fixed top-0 left-0 right-0 z-40 bg-navy text-white font-archivo"
    >
      <div className="max-w-400 mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between gap-4 h-16">
          {/* Logo */}
          <Link to="/" id="nav-logo" className="font-archivo label-heading text-[22px] text-white">DroneBuilder</Link>

          {/* Desktop Nav */}
          <nav className={`hidden items-center gap-1 ${isAdmin ? 'xl:flex' : 'lg:flex ml-4'}`}>
            <NavLink to="/" id="nav-home" className={desktopLinkClass} end>Catalog</NavLink>
            <NavLink to="/builder" id="nav-builder" className={desktopLinkClass}>Builder</NavLink>
            {user?.role === 'Admin' && (
              <>
                <NavLink to="/admin/products" id="nav-admin-products" className={desktopLinkClass}>
                  Products
                </NavLink>
                <NavLink to="/admin/warehouse" id="nav-admin-warehouse" className={desktopLinkClass}>
                  Warehouse
                </NavLink>
                <NavLink to="/admin/import" id="nav-admin-import" className={desktopLinkClass}>
                  Import
                </NavLink>
                <NavLink to="/admin/orders" id="nav-admin-orders" className={desktopLinkClass}>
                  Manage Orders
                </NavLink>
                <NavLink to="/admin/support" id="nav-admin-support" className={desktopLinkClass}>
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

          <NavSearch id="nav-search" className={`hidden flex-1 max-w-130 mx-auto ${isAdmin ? '2xl:block' : 'lg:block'}`} />

          {/* Right side */}
          <div className="flex items-center gap-1 sm:gap-3">
            <SupportNavButton />
            {user ? (
              <>
                <NavLink
                  to="/cart"
                  id="nav-cart"
                  aria-label="Cart"
                  className="p-2 rounded-md text-white hover:bg-white/10 transition-colors"
                >
                  <CartIcon count={itemCount} />
                </NavLink>
                <NavLink
                  to="/builds"
                  id="nav-builds"
                  className={({ isActive }) =>
                    `hidden sm:block ${desktopLinkClass({ isActive })}`
                  }
                >
                  My builds
                </NavLink>
                <NavLink
                  to="/orders"
                  id="nav-orders"
                  className={({ isActive }) =>
                    `hidden sm:block ${desktopLinkClass({ isActive })}`
                  }
                >
                  Orders
                </NavLink>
                <div className="hidden sm:flex items-center gap-2 pl-3 border-l border-white/20">
                  <span className="hidden 2xl:block text-xs text-white/80 max-w-[120px] truncate">
                    {user.email}
                  </span>
                  {user.role === 'Admin' && (
                    <span className="text-xs px-2 py-0.5 rounded bg-white/15 text-white font-semibold">
                      Admin
                    </span>
                  )}
                  <button
                    onClick={handleLogout}
                    id="nav-logout"
                    className="text-sm font-semibold text-white px-2 py-2 rounded-md hover:bg-white/10 transition-colors cursor-pointer"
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
                  className="text-sm font-semibold text-white px-3 py-2 rounded-md hover:bg-white/10 transition-colors whitespace-nowrap"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  id="nav-register"
                  className="hidden sm:block text-sm font-semibold px-4 py-2 rounded-md border border-white/50 text-white hover:bg-white/10 transition-colors"
                >
                  Register
                </Link>
              </>
            )}

            {/* Mobile hamburger */}
            <button
              className={`p-2 rounded-md text-white hover:bg-white/10 transition-colors cursor-pointer ${isAdmin ? 'xl:hidden' : 'lg:hidden'}`}
              onClick={() => setMenuOpen(!menuOpen)}
              id="nav-mobile-toggle"
              aria-label="Menu"
              aria-expanded={menuOpen}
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
          <div className={`border-t border-white/15 py-3 space-y-1 max-h-[calc(100dvh-4rem)] overflow-y-auto ${isAdmin ? 'xl:hidden' : 'lg:hidden'}`}>
            <NavLink to="/" className={menuLinkClass} onClick={() => setMenuOpen(false)} end>
              <div className="py-2">Catalog</div>
            </NavLink>
            <NavLink to="/builder" className={menuLinkClass} onClick={() => setMenuOpen(false)}>
              <div className="py-2">Builder</div>
            </NavLink>
            {user && (
              <>
                <NavLink to="/cart" className={menuLinkClass} onClick={() => setMenuOpen(false)}>
                  <div className="py-2">Cart ({itemCount})</div>
                </NavLink>
                <NavLink to="/builds" className={menuLinkClass} onClick={() => setMenuOpen(false)}>
                  <div className="py-2">My builds</div>
                </NavLink>
                <NavLink to="/orders" className={menuLinkClass} onClick={() => setMenuOpen(false)}>
                  <div className="py-2">Orders</div>
                </NavLink>
              </>
            )}
            {user?.role === 'Admin' && (
              <>
                <NavLink to="/admin/products" className={menuLinkClass} onClick={() => setMenuOpen(false)}>
                  <div className="py-2">Admin Products</div>
                </NavLink>
                <NavLink to="/admin/warehouse" className={menuLinkClass} onClick={() => setMenuOpen(false)}>
                  <div className="py-2">Warehouse</div>
                </NavLink>
                <NavLink to="/admin/import" className={menuLinkClass} onClick={() => setMenuOpen(false)}>
                  <div className="py-2">Import</div>
                </NavLink>
                <NavLink to="/admin/orders" className={menuLinkClass} onClick={() => setMenuOpen(false)}>
                  <div className="py-2">Manage Orders</div>
                </NavLink>
                <NavLink to="/admin/support" className={menuLinkClass} onClick={() => setMenuOpen(false)}>
                  <div className="py-2">Support{unreadSupport > 0 && ` (${unreadSupport})`}</div>
                </NavLink>
              </>
            )}
            {user ? (
              <button
                onClick={handleLogout}
                className="block px-3 py-3 text-sm font-semibold text-white cursor-pointer"
              >
                Logout
              </button>
            ) : (
              <NavLink to="/register" className={menuLinkClass} onClick={() => setMenuOpen(false)}>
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
