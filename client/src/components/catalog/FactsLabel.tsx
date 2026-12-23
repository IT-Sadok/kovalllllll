import React from 'react';
import type { Product } from '../../types';
import { keyFacts } from '../../utils/keyFacts';

const FactsLabel: React.FC<{ product: Product; className?: string }> = ({ product, className = '' }) => {
  const facts = keyFacts(product.category, product.attributes);

  return (
    <dl className={`flex h-16 flex-col justify-center gap-1 rounded-md bg-pale px-3 text-[13px] ${className}`}>
      {facts.map(({ label, value }) => (
        <div key={label} className="flex items-baseline justify-between gap-3">
          <dt className="flex-none text-ink-soft">{label}</dt>
          <dd className="min-w-0 truncate font-semibold tabular-nums" title={value}>{value}</dd>
        </div>
      ))}
      {facts.length === 0 && <div className="text-center text-sm text-ink-soft">No specs yet</div>}
    </dl>
  );
};

export default FactsLabel;
