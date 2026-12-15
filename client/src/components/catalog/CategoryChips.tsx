import React from 'react';
import { PRODUCT_CATEGORIES, type ProductCategory } from '../../types';
import { CATEGORY_LABELS } from '../../utils/componentSpecs';

interface CategoryChipsProps {
  value: ProductCategory | '';
  onChange: (category: ProductCategory | '') => void;
}

const CategoryChips: React.FC<CategoryChipsProps> = ({ value, onChange }) => (
  <div role="group" aria-label="Category" className="relative flex lg:flex-wrap gap-2 overflow-x-auto [&::-webkit-scrollbar]:hidden mb-6">
    {(['', ...PRODUCT_CATEGORIES] as const).map((category) => (
      <button
        key={category}
        type="button"
        id={`category-${category || 'all'}`}
        aria-pressed={category === value}
        onClick={() => onChange(category)}
        className={`flex-shrink-0 text-sm px-3.5 py-1.5 rounded-full border transition-colors cursor-pointer ${
          category === value
            ? 'border-cyan-400 bg-cyan-500/15 text-cyan-300'
            : 'border-white/10 text-slate-400 hover:border-cyan-500/40 hover:text-white'
        }`}
      >
        {category ? CATEGORY_LABELS[category] : 'All parts'}
      </button>
    ))}
  </div>
);

export default CategoryChips;
