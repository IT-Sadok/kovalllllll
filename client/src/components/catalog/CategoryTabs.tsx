import React, { useEffect, useRef } from 'react';
import type { ProductCategory } from '../../types';
import { CATEGORY_PLURALS } from '../../utils/specLabel';

const MAIN: ProductCategory[] = [
  'Frame', 'Motor', 'Propeller', 'Stack', 'FlightController', 'Esc', 'Battery',
  'Camera', 'VideoTransmitter', 'Antenna', 'Receiver', 'Radio', 'Goggles',
];
const MORE: ProductCategory[] = ['Charger', 'Tool', 'ReadyToFly', 'Accessory'];

interface CategoryTabsProps {
  value: ProductCategory | '';
  onChange: (category: ProductCategory | '') => void;
}

const tabClass = (active: boolean) =>
  `flex-shrink-0 h-full text-sm whitespace-nowrap border-b-3 transition-colors cursor-pointer ${
    active ? 'border-brand text-brand font-bold' : 'border-transparent text-ink font-medium hover:text-brand'
  }`;

const CategoryTabs: React.FC<CategoryTabsProps> = ({ value, onChange }) => {
  const other = MORE.find((category) => category === value);
  const rowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const row = rowRef.current;
    const active = document.getElementById(other ? 'category-more' : `category-${value || 'all'}`);
    if (!row || !active) return;
    row.scrollLeft = active.offsetLeft - row.offsetLeft - (row.clientWidth - active.offsetWidth) / 2;
  }, [value, other]);

  return (
    <div className="bg-white border-b border-line">
      <div
        ref={rowRef}
        role="group"
        aria-label="Category"
        className="max-w-400 mx-auto px-4 sm:px-6 h-12 flex items-center gap-5 overflow-x-auto [&::-webkit-scrollbar]:hidden"
      >
        {(['', ...MAIN] as const).map((category) => (
          <button
            key={category}
            type="button"
            id={`category-${category || 'all'}`}
            aria-pressed={category === value}
            onClick={() => onChange(category)}
            className={tabClass(category === value)}
          >
            {category ? CATEGORY_PLURALS[category] : 'All parts'}
          </button>
        ))}
        <select
          id="category-more"
          aria-label="More categories"
          value={other ?? ''}
          onChange={(e) => onChange(e.target.value as ProductCategory)}
          className={`${tabClass(!!other)} bg-transparent field-sizing-content`}
        >
          <option value="" disabled>More</option>
          {MORE.map((category) => (
            <option key={category} value={category}>{CATEGORY_PLURALS[category]}</option>
          ))}
        </select>
      </div>
    </div>
  );
};

export default CategoryTabs;
