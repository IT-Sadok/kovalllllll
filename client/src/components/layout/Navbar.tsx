import React, { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../../store/authStore';
import { useCartStore } from '../../store/cartStore';
import { getCartItems } from '../../api/cart';
import { signOut } from '../../api/auth';
import { getSupportUnreadCount } from '../../api/support';
import { BookmarkIcon, BoxIcon, CartIcon, CatalogIcon, LogoutIcon, QuadIcon, UserIcon } from '../ui/icons';
import SupportNavButton from '../support/SupportNavButton';
import AccountMenu from './AccountMenu';
import NavSearch from './NavSearch';
import logo from '../../assets/logo-on-navy.svg';

const CartIconWithCount = ({ count }: { count: number }) => (
  <span className="relative">
    <CartIcon className="w-5.5 h-5.5" />
    {count > 0 && (
      <span className="absolute -top-1.5 -right-2.5 min-w-4 h-4 px-1 bg-fit text-ink text-[11px] font-bold rounded-full flex items-center justify-center">
        {count > 9 ? '9+' : count}
      </span>
    )}
  </span>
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
  const mainLinkClass = (state: { isActive: boolean }) =>
    `${navLinkClass(state)} h-10 px-3.5 flex items-center gap-2`;
  const iconNavLinkClass = ({ isActive }: { isActive: boolean }) =>
    `min-w-14 px-1.5 py-1.5 flex-col items-center gap-0.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
      isActive ? 'bg-white text-brand' : 'text-white hover:bg-white/10'
    }`;
  const menuLinkClass = (state: { isActive: boolean }) => `${navLinkClass(state)} block px-3 py-1`;

  const menuRowClass = 'py-2 flex items-center gap-3';

  return (
    <header
      className="site-header fixed top-0 left-0 right-0 z-40 bg-navy text-white font-archivo"
    >
      <div className="max-w-400 mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between gap-4 h-16">
          {/* Logo */}
          <Link to="/" id="nav-logo" className="shrink-0">
            <img src={logo} alt="DroneBuilder" width={1253} height={200} className="h-5 min-[360px]:h-6 lg:h-8 w-auto" />
          </Link>

          {/* Desktop Nav */}
          <nav className={`hidden items-center ${isAdmin ? 'gap-1 xl:flex' : 'gap-2 lg:flex ml-4'}`}>
            <NavLink
              to="/"
              id="nav-home"
              className={(state) => `${mainLinkClass(state)} ${state.isActive ? '' : 'bg-brand'}`}
              end
            >
              <CatalogIcon className="w-5 h-5" />
              Catalog
            </NavLink>
            <NavLink
              to="/builder"
              id="nav-builder"
              className={(state) => `${mainLinkClass(state)} ring-1 ring-inset ring-white/35`}
            >
              <QuadIcon className="w-5 h-5" />
              Builder
            </NavLink>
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
                    <span className="ml-1.5 inline-flex min-w-4.5 h-4.5 px-1 items-center justify-center rounded-full bg-alert text-white text-[11px] font-bold">
                      {unreadSupport > 9 ? '9+' : unreadSupport}
                    </span>
                  )}
                </NavLink>
              </>
            )}
          </nav>

          <NavSearch id="nav-search" className={`hidden flex-1 max-w-130 mx-auto ${isAdmin ? '2xl:block' : 'lg:block'}`} />

          {/* Right side */}
          <div className="flex items-center gap-1">
            <SupportNavButton />
            {user ? (
              <>
                <AccountMenu user={user} buttonClass={iconNavLinkClass} onLogout={handleLogout} />
                <NavLink to="/orders" id="nav-orders" className={(state) => `hidden sm:flex ${iconNavLinkClass(state)}`}>
                  <BoxIcon className="w-5.5 h-5.5" />
                  Orders
                </NavLink>
                <NavLink to="/cart" id="nav-cart" aria-label="Cart" className={(state) => `flex max-sm:min-w-10 max-sm:py-2 ${iconNavLinkClass(state)}`}>
                  <CartIconWithCount count={itemCount} />
                  <span className="max-sm:hidden">Cart</span>
                </NavLink>
              </>
            ) : (
              <NavLink to="/login" id="nav-login" className={(state) => `flex ${iconNavLinkClass(state)}`}>
                <UserIcon className="w-5.5 h-5.5" />
                Sign in
              </NavLink>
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
              <div className={menuRowClass}><CatalogIcon className="w-5.5 h-5.5" />Catalog</div>
            </NavLink>
            <NavLink to="/builder" className={menuLinkClass} onClick={() => setMenuOpen(false)}>
              <div className={menuRowClass}><QuadIcon className="w-5.5 h-5.5" />Builder</div>
            </NavLink>
            {user && (
              <>
                <NavLink to="/cart" className={menuLinkClass} onClick={() => setMenuOpen(false)}>
                  <div className={menuRowClass}><CartIcon className="w-5.5 h-5.5" />Cart ({itemCount})</div>
                </NavLink>
                <NavLink to="/builds" className={menuLinkClass} onClick={() => setMenuOpen(false)}>
                  <div className={menuRowClass}><BookmarkIcon className="w-5.5 h-5.5" />My builds</div>
                </NavLink>
                <NavLink to="/orders" className={menuLinkClass} onClick={() => setMenuOpen(false)}>
                  <div className={menuRowClass}><BoxIcon className="w-5.5 h-5.5" />Orders</div>
                </NavLink>
              </>
            )}
            {user?.role === 'Admin' && (
              <>
                <NavLink to="/admin/products" className={menuLinkClass} onClick={() => setMenuOpen(false)}>
                  <div className="py-2 pl-8.5">Admin Products</div>
                </NavLink>
                <NavLink to="/admin/warehouse" className={menuLinkClass} onClick={() => setMenuOpen(false)}>
                  <div className="py-2 pl-8.5">Warehouse</div>
                </NavLink>
                <NavLink to="/admin/import" className={menuLinkClass} onClick={() => setMenuOpen(false)}>
                  <div className="py-2 pl-8.5">Import</div>
                </NavLink>
                <NavLink to="/admin/orders" className={menuLinkClass} onClick={() => setMenuOpen(false)}>
                  <div className="py-2 pl-8.5">Manage Orders</div>
                </NavLink>
                <NavLink to="/admin/support" className={menuLinkClass} onClick={() => setMenuOpen(false)}>
                  <div className="py-2 pl-8.5">Support{unreadSupport > 0 && ` (${unreadSupport})`}</div>
                </NavLink>
              </>
            )}
            {user ? (
              <button
                onClick={handleLogout}
                className="w-full px-3 py-1 rounded-md text-sm font-semibold text-white hover:bg-white/10 cursor-pointer"
              >
                <span className={menuRowClass}><LogoutIcon className="w-5.5 h-5.5" />Logout</span>
              </button>
            ) : (
              <NavLink to="/register" className={menuLinkClass} onClick={() => setMenuOpen(false)}>
                <div className="py-2 pl-8.5">Register</div>
              </NavLink>
            )}
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;
