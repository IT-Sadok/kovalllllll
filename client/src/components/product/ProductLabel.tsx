import React from 'react';
import type { Product } from '../../types';
import { toComponentType } from '../../utils/componentSpecs';
import { keyFacts } from '../../utils/keyFacts';
import { productFacts } from '../../utils/productFacts';
import { specLabel } from '../../utils/specLabel';

const mainSize = (text: string) => {
  if (text.length <= 4) return 'text-[34px] sm:text-[46px]';
  if (text.length <= 6) return 'text-[26px] sm:text-[40px]';
  return text.length <= 8 ? 'text-lg sm:text-[28px]' : 'text-[15px] sm:text-2xl';
};

const WIDE_VALUE_LENGTH = 12;

const ProductLabel: React.FC<{ product: Product }> = ({ product }) => {
  const { spec, category, attributes } = product;

  if (!spec && toComponentType(category)) {
    return (
      <p id="product-label" className="rounded-lg bg-pale px-5 py-4 text-[15px]">
        <span className="font-semibold">No specs yet.</span> We can’t check what this part fits.
      </p>
    );
  }

  const facts = spec
    ? productFacts(spec)
    : keyFacts(category, attributes).map(({ label, value }) => ({ label: label.toLowerCase(), value }));
  if (facts.length === 0) return null;

  const label = spec && specLabel(spec);
  const twoColumns = facts.length > 2;
  const isWide = (value: string | null) => twoColumns && !!value && value.length > WIDE_VALUE_LENGTH;
  return (
    <div id="product-label" className="flex min-h-28 sm:min-h-32 overflow-hidden rounded-lg bg-pale">
      {label && (
        <div className="w-[42%] flex-none flex flex-col justify-center bg-brand px-3 sm:px-5 py-3 text-white">
          <span className={`label-number wrap-anywhere ${mainSize(label.main.text)}`}>{label.main.text}</span>
          <span className="text-[15px] sm:text-lg font-semibold">{label.caption}</span>
        </div>
      )}
      <dl className={`flex-1 min-w-0 grid items-center gap-x-3 gap-y-2 px-3 sm:px-4 py-3 ${twoColumns ? 'grid-cols-2' : ''}`}>
        {facts.map((fact) => (
          <div key={fact.label} className={`min-w-0 flex flex-col-reverse ${isWide(fact.value) ? 'col-span-2 order-last' : ''}`}>
            <dt className="text-xs sm:text-[13px] text-ink-soft">{fact.label}</dt>
            <dd className={`leading-tight ${fact.value ? 'text-[15px] sm:text-lg font-bold' : 'text-[15px] text-ink-soft'}`}>
              {fact.value ?? 'No data'}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
};

export default ProductLabel;
