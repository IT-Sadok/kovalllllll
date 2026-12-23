import React from 'react';
import { Link } from 'react-router-dom';
import type { Product } from '../../types';
import { CATEGORY_LABELS, specParts, toComponentType } from '../../utils/componentSpecs';
import { thumbnailUrl } from '../../utils/images';
import { formatMoney } from '../../utils/money';
import Stars from '../ui/Stars';
import FitBadge from './FitBadge';
import ProductActions from './ProductActions';

interface ProductTableProps {
  products: Product[];
  building: boolean;
  buildGroupIds: string[];
}

const ProductTable: React.FC<ProductTableProps> = ({ products, building, buildGroupIds }) => (
  <ul id="catalog-table" className="border-t border-ink">
    {products.map((product) => {
      const group = product.group;
      const image = product.images?.find((img) => img.isPrimary) ?? product.images?.[0];
      const outOfStock = (group ? group.totalStock : product.stockQuantity) === 0;

      return (
        <li
          key={product.id}
          id={`product-row-${product.id}`}
          className="group relative flex gap-4 border-b border-line py-3 pr-3 transition-colors hover:bg-white"
        >
          <div className="flex h-24 w-28 flex-none items-center justify-center self-center bg-page transition-colors group-hover:bg-white lg:w-32">
            {image ? (
              <img
                src={thumbnailUrl(image.url, 400)}
                alt=""
                loading="lazy"
                className={`max-h-full max-w-full object-contain mix-blend-multiply ${outOfStock ? 'opacity-60' : ''}`}
              />
            ) : (
              <span className="text-sm text-ink-soft">No photo</span>
            )}
          </div>

          <div className="grid min-w-0 flex-1 content-center gap-x-5 gap-y-3 md:grid-cols-[minmax(0,1fr)_6.5rem_9.5rem]">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-ink-soft">
                {CATEGORY_LABELS[product.category]}
                <FitBadge product={product} />
                {outOfStock && <span className="font-semibold text-alert-ink">Out of stock</span>}
              </p>
              <h3 className="mt-0.5 text-base font-semibold leading-snug">
                <Link to={`/products/${product.id}`} className="after:absolute after:inset-0 group-hover:text-brand transition-colors">
                  {group?.name ?? product.name}
                </Link>
              </h3>
              {product.spec ? (
                <ul className="mt-1.5 flex flex-wrap gap-x-3.5 gap-y-1 text-sm text-ink-soft tabular-nums">
                  {specParts(product.spec, group ? ['kv'] : []).map(({ key, text }) => (
                    <li key={key}>{text}</li>
                  ))}
                </ul>
              ) : toComponentType(product.category) && (
                <p className="mt-1.5 text-sm text-ink-soft">No specs yet</p>
              )}
              {product.averageRating != null && (
                <p className="mt-1.5 flex items-center gap-2 text-[13px] text-ink-soft tabular-nums">
                  <Stars value={product.averageRating} className="text-sm" />
                  <span className="font-semibold text-ink">{product.averageRating.toFixed(1)}</span>
                  ({product.reviewCount})
                </p>
              )}
            </div>

            <div className="flex items-baseline gap-x-3 self-center md:flex-col md:items-end">
              <span className="text-lg font-bold whitespace-nowrap tabular-nums">
                {group && group.minPrice !== group.maxPrice && <span className="mr-1 text-[13px] font-medium text-ink-soft">from</span>}
                {formatMoney(group ? group.minPrice : product.price)}
              </span>
              {group && <span className="text-[13px] text-ink-soft">{group.variantCount} variants</span>}
            </div>

            <div className="flex self-center md:*:flex-1">
              <ProductActions product={product} building={building} buildGroupIds={buildGroupIds} />
            </div>
          </div>
        </li>
      );
    })}
  </ul>
);

export default ProductTable;
