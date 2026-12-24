import React from 'react';
import { useSupportUnread } from '../../hooks/useSupportUnread';
import { useSupportStore } from '../../store/supportStore';
import { ChatIcon } from '../ui/icons';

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
      <ChatIcon className="w-5 h-5" />
      {!open && unread > 0 && (
        <span className="absolute top-0 right-0 min-w-4 h-4 px-1 flex items-center justify-center rounded-full bg-alert text-white text-[11px] font-bold">
          {unread > 9 ? '9+' : unread}
        </span>
      )}
    </button>
  );
};

export default SupportNavButton;
