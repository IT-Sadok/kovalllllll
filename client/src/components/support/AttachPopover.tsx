import React, { useEffect, useRef, useState } from 'react';
import { PlusIcon } from '../ui/icons';

interface AttachPopoverProps {
  label: string;
  children: (close: () => void) => React.ReactNode;
}

const AttachPopover: React.FC<AttachPopoverProps> = ({ label, children }) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const close = () => {
    setOpen(false);
    document.getElementById('chat-input')?.focus();
  };

  useEffect(() => {
    if (!open) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    // Choosing an item can remove it from the page before this handler runs, so contains() would miss it.
    const closeOutside = (event: PointerEvent) => {
      if (rootRef.current && !event.composedPath().includes(rootRef.current)) setOpen(false);
    };

    document.addEventListener('keydown', closeOnEscape);
    document.addEventListener('pointerdown', closeOutside);
    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      document.removeEventListener('pointerdown', closeOutside);
    };
  }, [open]);

  return (
    <div ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        id="chat-attach"
        aria-label={label}
        aria-expanded={open}
        aria-controls="chat-attach-panel"
        onClick={() => setOpen(!open)}
        className="w-10 h-10 flex items-center justify-center rounded-md border border-field bg-white text-brand hover:border-brand hover:bg-pale transition-colors cursor-pointer"
      >
        <PlusIcon className="w-4.5 h-4.5" />
      </button>
      {open && (
        <div
          id="chat-attach-panel"
          role="group"
          aria-label={label}
          className="absolute z-10 left-3 bottom-full mb-2 w-80 max-w-[calc(100%-1.5rem)] max-h-80 overflow-y-auto rounded-lg border border-line bg-white p-1.5 shadow-lg shadow-ink/20"
        >
          {children(close)}
        </div>
      )}
    </div>
  );
};

export default AttachPopover;
