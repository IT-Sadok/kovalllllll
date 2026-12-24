import React, { useEffect, useState } from 'react';

const TOP_ZONE_PX = 400;
const SHOW_AFTER_UP_PX = 80;
const HIDE_AFTER_DOWN_PX = 10;

const ScrollTopButton: React.FC = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let shown = false;
    let turnedAt = window.scrollY;

    const show = (next: boolean) => {
      shown = next;
      turnedAt = window.scrollY;
      setVisible(next);
    };

    const handler = () => {
      const y = window.scrollY;

      if (y <= TOP_ZONE_PX) {
        show(false);
      } else if (shown) {
        turnedAt = Math.min(turnedAt, y);
        if (y - turnedAt >= HIDE_AFTER_DOWN_PX) show(false);
      } else {
        turnedAt = Math.max(turnedAt, y);
        if (turnedAt - y >= SHOW_AFTER_UP_PX) show(true);
      }
    };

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
