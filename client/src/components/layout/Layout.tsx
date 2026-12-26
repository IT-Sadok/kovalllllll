import React from 'react';
import { useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useSupportConnection } from '../../hooks/useSupportConnection';
import { useBuilderStore } from '../../store/builderStore';
import { useSupportStore } from '../../store/supportStore';
import SupportWidget from '../support/SupportWidget';
import { CheckIcon, CrossIcon } from '../ui/icons';
import ToastIcon from '../ui/ToastIcon';
import Footer from './Footer';
import Navbar from './Navbar';
import ScrollTopButton from './ScrollTopButton';

const BUILD_ROUTES = ['/', '/builder'];
const LABEL_ROUTES = [...BUILD_ROUTES, '/cart', '/checkout', '/orders', '/builds', '/login', '/register', '/confirm-email', '/forgot-password', '/reset-password', '/admin', '/admin/orders', '/admin/support', '/admin/stock', '/admin/products'];

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  useSupportConnection();
  const { pathname } = useLocation();
  const onProduct = pathname.startsWith('/products/');
  const onAdmin = pathname === '/admin' || pathname.startsWith('/admin/');
  const light = LABEL_ROUTES.includes(pathname) || onProduct;
  const supportOpen = useSupportStore((state) => state.open);
  const building = useBuilderStore((state) => Object.keys(state.parts).length > 0);

  // On small screens these pages pin their own bar to the bottom, so the buttons and the footer stay clear of it.
  let floatingPosition = 'bottom-5';
  let footerPadding = '';
  if (onProduct) {
    floatingPosition = 'bottom-24 lg:bottom-5';
    footerPadding = 'pb-20 lg:pb-0';
  } else if (BUILD_ROUTES.includes(pathname) && building) {
    floatingPosition = 'bottom-24 xl:bottom-5';
    footerPadding = 'pb-20 xl:pb-0';
  }

  return (
    <div className={`min-h-screen flex flex-col ${light ? 'theme-label' : 'bg-[var(--color-bg)]'}`}>
      <Navbar />
      <div className={`flex-1 flex flex-col ${onAdmin ? '' : 'pb-3'}`}>
        <main className={`flex-1 pt-16 ${onAdmin ? '' : 'mb-9'}`}>
          {children}
        </main>
        {/* Sticky inside this wrapper, so the buttons stop above the footer. An open chat needs the full height and stays fixed. */}
        <div className={`${supportOpen ? 'fixed right-0' : 'sticky'} z-40 h-0 flex justify-end items-end pr-5 ${floatingPosition}`}>
          <div className="flex flex-col gap-3">
            <ScrollTopButton />
            <SupportWidget />
          </div>
        </div>
      </div>
      <Footer className={footerPadding} />

      <Toaster
        position="top-right"
        containerStyle={{ top: 76 }}
        toastOptions={{
          className: 'site-toast font-archivo font-semibold',
          style: {
            width: 'min(390px, 100%)',
            maxWidth: 'none',
            padding: '10px 14px',
            background: 'var(--color-navy)',
            color: '#fff',
            border: '1px solid rgba(255, 255, 255, 0.15)',
            borderRadius: '8px',
            boxShadow: '0 10px 28px rgba(16, 24, 58, 0.25)',
          },
          success: { icon: <ToastIcon tone="success"><CheckIcon /></ToastIcon> },
          error: { icon: <ToastIcon tone="error"><CrossIcon /></ToastIcon> },
        }}
      />
    </div>
  );
};

export default Layout;
