import React, { useEffect, useState } from 'react';

const SHOW_AFTER_PX = 400;

const ScrollTopButton: React.FC = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const handler = () => setVisible(window.scrollY > SHOW_AFTER_PX);
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      id="scroll-top"
      aria-label="Back to top"
      onClick={() => window.scrollTo({ top: 0 })}
      className="w-14 h-14 flex items-center justify-center rounded-full border border-[rgba(0,212,255,0.3)] bg-[#0d1220] text-cyan-400 shadow-lg shadow-black/50 hover:bg-[#1a2234] label:border-line label:bg-white label:text-brand label:shadow-ink/15 label:hover:bg-pale transition-colors cursor-pointer"
    >
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19V5M5 12l7-7 7 7" />
      </svg>
    </button>
  );
};

export default ScrollTopButton;
