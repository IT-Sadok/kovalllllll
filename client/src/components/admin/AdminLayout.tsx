import React, { Suspense, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAdminTodo } from '../../hooks/useAdminTodo';
import PageSpinner from '../ui/PageSpinner';
import { BoxIcon, ChatIcon, ChevronDownIcon, ImportIcon, MotorIcon, OverviewIcon, WarehouseIcon } from '../ui/icons';

interface Section {
  to: string;
  id: string;
  label: string;
  Icon: React.FC<{ className?: string }>;
}

const OVERVIEW: Section = { to: '/admin', id: 'admin-nav-overview', label: 'Overview', Icon: OverviewIcon };
const ORDERS: Section = { to: '/admin/orders', id: 'admin-nav-orders', label: 'Orders', Icon: BoxIcon };
const SUPPORT: Section = { to: '/admin/support', id: 'admin-nav-support', label: 'Support', Icon: ChatIcon };
const PRODUCTS: Section = { to: '/admin/products', id: 'admin-nav-products', label: 'Products', Icon: MotorIcon };
const WAREHOUSE: Section = { to: '/admin/warehouse', id: 'admin-nav-warehouse', label: 'Warehouse', Icon: WarehouseIcon };
const IMPORT: Section = { to: '/admin/import', id: 'admin-nav-import', label: 'Import', Icon: ImportIcon };

const GROUPS = [
  { title: 'Sales', sections: [ORDERS, SUPPORT] },
  { title: 'Catalog', sections: [PRODUCTS, WAREHOUSE, IMPORT] },
];

const AdminLayout: React.FC = () => {
  const { pathname } = useLocation();
  const { ordersToSend, waitingSupport } = useAdminTodo();
  const [menuOpen, setMenuOpen] = useState(false);

  const current = GROUPS.flatMap((group) => group.sections).find((section) => pathname.startsWith(section.to)) ?? OVERVIEW;
  const waiting = new Map([[ORDERS, ordersToSend], [SUPPORT, waitingSupport]]);

  const renderLink = (section: Section) => {
    const count = waiting.get(section) ?? 0;

    return (
      <NavLink
        key={section.to}
        to={section.to}
        id={section.id}
        end={section === OVERVIEW}
        onClick={() => setMenuOpen(false)}
        className={({ isActive }) =>
          `h-11 px-3 flex items-center gap-3 rounded-md text-[15px] font-semibold transition-colors ${
            isActive ? 'bg-brand text-white' : 'text-ink hover:bg-pale [&>svg]:text-brand'
          }`}
      >
        <section.Icon className="w-5 h-5" />
        {section.label}
        {count > 0 && (
          <span className="ml-auto min-w-5.5 h-5 px-1.5 flex items-center justify-center rounded-full bg-fit text-ink text-xs font-bold">
            {count > 99 ? '99+' : count}
            <span className="sr-only"> waiting</span>
          </span>
        )}
      </NavLink>
    );
  };

  return (
    <div className="lg:grid lg:grid-cols-[216px_minmax(0,1fr)] lg:min-h-[calc(100dvh-4rem)]">
      <aside className="theme-label">
        <div className="h-full bg-white border-b lg:border-b-0 lg:border-r border-line">
          <button
            type="button"
            id="admin-menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="admin-menu"
            onClick={() => setMenuOpen(!menuOpen)}
            className="lg:hidden w-full h-13 px-4 flex items-center gap-3 font-bold cursor-pointer"
          >
            <current.Icon className="w-5 h-5 text-brand" />
            {current.label}
            <ChevronDownIcon className={`ml-auto w-5 h-5 text-ink-soft transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
          </button>
          <nav
            id="admin-menu"
            aria-label="Admin"
            className={`${menuOpen ? 'block' : 'hidden'} lg:block lg:sticky lg:top-16 px-3 pt-1 pb-4 lg:py-6`}
          >
            {renderLink(OVERVIEW)}
            {GROUPS.map((group) => (
              <div key={group.title}>
                <p className="px-3 pt-5 pb-1.5 text-[13px] font-semibold text-ink-soft">{group.title}</p>
                {group.sections.map(renderLink)}
              </div>
            ))}
          </nav>
        </div>
      </aside>
      <div className="min-w-0">
        <Suspense fallback={<PageSpinner />}>
          <Outlet />
        </Suspense>
      </div>
    </div>
  );
};

export default AdminLayout;
