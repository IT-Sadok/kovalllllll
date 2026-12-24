import React from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { useSupportStore } from '../../store/supportStore';
import logo from '../../assets/logo-on-navy.svg';

const SHOP_LINKS = [
  { label: 'All parts', to: '/' },
  { label: 'Builder', to: '/builder' },
  { label: 'Frames', to: '/?category=Frame' },
  { label: 'Motors', to: '/?category=Motor' },
  { label: 'Batteries', to: '/?category=Battery' },
  { label: 'Props', to: '/?category=Propeller' },
];

const ACCOUNT_LINKS = [
  { label: 'Cart', to: '/cart' },
  { label: 'Orders', to: '/orders' },
  { label: 'My builds', to: '/builds' },
];

const headingClass = 'mb-1.5 font-bold';
const groupClass = 'md:pl-6 md:border-l md:border-white/20';

const FooterLink: React.FC<{ label: string; to: string }> = ({ label, to }) => (
  <li>
    <Link
      to={to}
      onClick={() => window.scrollTo({ top: 0, behavior: 'instant' })}
      className="inline-block py-2 md:py-1.5 lg:py-0.5 text-[15px] text-line hover:text-white hover:underline"
    >
      {label}
    </Link>
  </li>
);

interface FooterProps {
  className?: string;
}

const Footer: React.FC<FooterProps> = ({ className = '' }) => {
  const isAdmin = useAuthStore((state) => state.user?.role === 'Admin');
  const setSupportOpen = useSupportStore((state) => state.setOpen);

  return (
    <footer className={`site-footer bg-navy text-white font-archivo ${className}`}>
      <div className="max-w-400 mx-auto px-4 sm:px-6 py-6 grid grid-cols-[1.25fr_1fr] md:grid-cols-[1.1fr_auto_auto_1fr] md:gap-x-5 lg:gap-x-0 lg:grid-cols-[1.25fr_1.15fr_0.75fr_1.1fr] gap-y-6">
        <div className="max-md:col-span-2">
          <img src={logo} alt="DroneBuilder" width={1253} height={200} className="h-7 lg:h-8 w-auto" />
          <p className="mt-2 text-sm text-line">
            FPV parts and a quad builder.
            <br />
            Card payments go through Stripe.
          </p>
          <p className="mt-2 text-[13px] text-line">© {new Date().getFullYear()} DroneBuilder</p>
        </div>

        <nav aria-labelledby="footer-shop" className={groupClass}>
          <h2 id="footer-shop" className={headingClass}>Shop</h2>
          <ul className="grid grid-cols-[auto_auto] justify-start gap-x-5">
            {SHOP_LINKS.map((link) => <FooterLink key={link.to} {...link} />)}
          </ul>
        </nav>

        <nav aria-labelledby="footer-account" className={`pl-4 border-l border-white/20 ${groupClass}`}>
          <h2 id="footer-account" className={headingClass}>Your account</h2>
          <ul>
            {ACCOUNT_LINKS.map((link) => <FooterLink key={link.to} {...link} />)}
          </ul>
        </nav>

        {!isAdmin && (
          <div className={`max-md:col-span-2 ${groupClass}`}>
            <h2 className={headingClass}>Need help?</h2>
            <p className="text-sm text-line">Ask about parts, compatibility or your order.</p>
            <button
              type="button"
              id="footer-support"
              onClick={() => setSupportOpen(true)}
              className="mt-2.5 px-3.5 py-2 rounded-md border border-white/50 text-sm font-semibold hover:bg-white/10 transition-colors cursor-pointer"
            >
              Open support chat
            </button>
          </div>
        )}
      </div>
    </footer>
  );
};

export default Footer;
