import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  light?: boolean;
  bottom?: boolean;
}

const sizeClasses = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-2xl',
};

const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children, size = 'md', light = false, bottom = false }) => {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div
      className={`fixed inset-0 z-50 flex justify-center ${bottom ? 'items-end' : 'items-center p-4'}`}
      aria-modal="true"
      role="dialog"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Panel */}
      <div
        className={`
          relative w-full ${sizeClasses[size]}
          max-h-[calc(100dvh-2rem)] flex flex-col
          ${light ? 'theme-label border border-line' : 'glass-card'}
          ${bottom ? 'rounded-t-xl border-b-0 bg-white! p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]' : 'p-6'}
          ${light && !bottom ? 'rounded-lg' : ''}
          shadow-2xl
          animate-[fadeIn_0.2s_ease_forwards]
        `}
      >
        {/* Header */}
        {title && (
          <div className={`flex shrink-0 items-center justify-between ${bottom ? 'mb-1' : 'mb-5 pb-4 border-b border-[rgba(0,212,255,0.12)] label:border-line'}`}>
            <h2 className="text-lg font-semibold text-white label:text-ink">{title}</h2>
            <button
              onClick={onClose}
              id="modal-close-btn"
              aria-label="Close"
              className="text-slate-400 hover:text-white label:text-ink-soft label:hover:text-ink transition-colors cursor-pointer"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}
        <div className="min-h-0 overflow-y-auto -m-1 p-1">{children}</div>
      </div>
    </div>,
    document.body
  );
};

export default Modal;
