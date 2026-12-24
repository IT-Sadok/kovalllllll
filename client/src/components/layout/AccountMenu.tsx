import React, { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import type { AuthUser } from '../../types';
import { BookmarkIcon, LogoutIcon, UserIcon } from '../ui/icons';

interface AccountMenuProps {
  user: AuthUser;
  buttonClass: (state: { isActive: boolean }) => string;
  onLogout: () => void;
}

const itemClass =
  'w-full h-10 px-3 flex items-center gap-3 rounded-md text-sm font-semibold text-ink hover:bg-pale focus-visible:outline-brand! cursor-pointer';

const AccountMenu: React.FC<AccountMenuProps> = ({ user, buttonClass, onLogout }) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const onBuilds = useLocation().pathname === '/builds';

  useEffect(() => {
    if (!open) return;

    const closeOutside = (event: Event) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      buttonRef.current?.focus();
    };

    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('focusin', closeOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative hidden sm:block">
      <button
        ref={buttonRef}
        type="button"
        id="nav-account"
        aria-expanded={open}
        aria-controls="nav-account-menu"
        onClick={() => setOpen(!open)}
        className={`flex ${buttonClass({ isActive: open || onBuilds })}`}
      >
        <UserIcon className="w-5.5 h-5.5" />
        Account
      </button>

      {open && (
        <div
          id="nav-account-menu"
          className="absolute right-0 top-full mt-2.5 w-62 p-1.5 rounded-lg border border-line bg-white text-ink shadow-[0_12px_32px_rgba(16,24,58,0.2)]"
        >
          <div className="px-3 pt-2 pb-3 border-b border-line">
            <p className="text-xs text-ink-soft">Signed in as</p>
            <p className="text-sm font-semibold wrap-anywhere">{user.email}</p>
            {user.role === 'Admin' && (
              <span className="inline-block mt-1.5 px-2 py-0.5 rounded bg-pale text-brand text-xs font-semibold">Admin</span>
            )}
          </div>
          <div className="py-1.5 border-b border-line">
            <NavLink to="/builds" id="nav-builds" onClick={() => setOpen(false)} className={itemClass}>
              <BookmarkIcon className="w-5 h-5 text-brand" />
              My builds
            </NavLink>
          </div>
          <div className="pt-1.5">
            <button type="button" id="nav-logout" onClick={onLogout} className={itemClass}>
              <LogoutIcon className="w-5 h-5 text-brand" />
              Logout
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AccountMenu;
