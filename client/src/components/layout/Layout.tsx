import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useSupportConnection } from '../../hooks/useSupportConnection';
import { useBuilderStore } from '../../store/builderStore';
import SupportWidget from '../support/SupportWidget';
import Navbar from './Navbar';
import ScrollTopButton from './ScrollTopButton';

const LABEL_ROUTES = ['/', '/builder'];

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  useSupportConnection();
  const { pathname } = useLocation();
  const onProduct = pathname.startsWith('/products/');
  const light = LABEL_ROUTES.includes(pathname) || onProduct;
  const building = useBuilderStore((state) => Object.keys(state.parts).length > 0);

  let floatingPosition = 'bottom-5';
  if (onProduct) floatingPosition = 'bottom-24 lg:bottom-5';
  else if (light && building) floatingPosition = 'bottom-24 xl:bottom-5';

  return (
    <div className={`min-h-screen flex flex-col ${light ? 'theme-label' : 'bg-[var(--color-bg)]'}`}>
      <Navbar />
      <main className="flex-1 pt-16">
        {children}
      </main>
      <footer className="border-t border-white/5 label:border-line pt-6 pb-28 xl:pb-24 mt-16">
        <div className="max-w-400 mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <span className="font-archivo label-heading text-sm">DroneBuilder</span>
          <p className="text-xs text-slate-600 label:text-ink-soft">
            © {new Date().getFullYear()} DroneBuilder. FPV parts and a quad builder.
          </p>
          <div className="flex gap-4">
            <Link to="/" className="text-xs text-slate-600 hover:text-slate-400 label:text-ink-soft label:hover:text-brand transition-colors">Catalog</Link>
            <Link to="/builder" className="text-xs text-slate-600 hover:text-slate-400 label:text-ink-soft label:hover:text-brand transition-colors">Builder</Link>
            <Link to="/orders" className="text-xs text-slate-600 hover:text-slate-400 label:text-ink-soft label:hover:text-brand transition-colors">Orders</Link>
          </div>
        </div>
      </footer>

      <div className={`fixed z-40 right-5 flex gap-3 ${floatingPosition}`}>
        <ScrollTopButton />
        <SupportWidget />
      </div>

      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#1a2234',
            border: '1px solid rgba(0,212,255,0.2)',
            color: '#e2e8f0',
            borderRadius: '12px',
            fontSize: '14px',
          },
          success: {
            iconTheme: { primary: '#00d4ff', secondary: '#000' },
          },
          error: {
            iconTheme: { primary: '#ef4444', secondary: '#fff' },
          },
        }}
      />
    </div>
  );
};

export default Layout;
