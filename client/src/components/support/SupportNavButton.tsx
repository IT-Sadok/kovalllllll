import React from 'react';
import { useSupportUnread } from '../../hooks/useSupportUnread';
import { useSupportStore } from '../../store/supportStore';

const SupportNavButton: React.FC = () => {
  const { open, setOpen } = useSupportStore();
  const { available, unread } = useSupportUnread();

  if (!available) return null;

  return (
    <button
      type="button"
      id="nav-support"
      aria-label={open ? 'Close support chat' : 'Open support chat'}
      aria-expanded={open}
      onClick={() => setOpen(!open)}
      className="relative xl:hidden p-2 rounded-md text-white hover:bg-white/10 transition-colors cursor-pointer"
    >
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h8M8 14h5M21 12a8 8 0 01-8 8H4l2.2-2.9A8 8 0 1121 12z" />
      </svg>
      {!open && unread > 0 && (
        <span className="absolute top-0 right-0 min-w-4 h-4 px-1 flex items-center justify-center rounded-full bg-red-500 text-white text-[11px] font-bold">
          {unread > 9 ? '9+' : unread}
        </span>
      )}
    </button>
  );
};

export default SupportNavButton;
