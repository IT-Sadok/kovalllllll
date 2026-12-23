import React from 'react';
import { StarIcon } from './icons';

const STARS = [1, 2, 3, 4, 5];

const row = (tone: string) => (
  <span className={`flex w-max gap-px ${tone}`}>
    {STARS.map((star) => <StarIcon key={star} className="w-[1em] h-[1em]" />)}
  </span>
);

const Stars: React.FC<{ value: number; className?: string }> = ({ value, className = '' }) => (
  <span role="img" aria-label={`${value} out of 5`} className={`relative inline-block ${className}`}>
    {row('text-[#c3cbe0]')}
    <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${(value / 5) * 100}%` }}>
      {row('text-ink')}
    </span>
  </span>
);

export default Stars;
