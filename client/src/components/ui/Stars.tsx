import React from 'react';

const Stars: React.FC<{ value: number; className?: string }> = ({ value, className = '' }) => (
  <span role="img" aria-label={`${value} out of 5`} className={`relative inline-block leading-none whitespace-nowrap ${className}`}>
    <span className="text-slate-700 label:text-[#c3cbe0]">★★★★★</span>
    <span className="absolute inset-y-0 left-0 overflow-hidden text-amber-400" style={{ width: `${(value / 5) * 100}%` }}>
      ★★★★★
    </span>
  </span>
);

export default Stars;
