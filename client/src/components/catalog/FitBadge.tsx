import React from 'react';
import type { Product } from '../../types';
import { CheckIcon } from '../ui/icons';

const FitBadge: React.FC<{ product: Product; className?: string }> = ({ product, className = '' }) =>
  product.matchedSpecs?.length ? (
    <span className={`inline-flex items-center gap-1 rounded bg-fit px-2 py-0.5 text-xs font-semibold text-ink whitespace-nowrap ${className}`}>
      <CheckIcon className="w-3 h-3" />
      Fits your build
    </span>
  ) : null;

export default FitBadge;
