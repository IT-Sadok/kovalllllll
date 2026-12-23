import React from 'react';
import { Link } from 'react-router-dom';
import type { Product } from '../../types';
import { toComponentType } from '../../utils/componentSpecs';
import { thumbnailUrl } from '../../utils/images';
import { formatMoney } from '../../utils/money';
import FactsLabel from './FactsLabel';
import FitBadge from './FitBadge';
import ProductActions from './ProductActions';
import SpecLabel from './SpecLabel';

interface ProductCardProps {
  product: Product;
  building: boolean;
  buildGroupIds: string[];
}

const ProductCard: React.FC<ProductCardProps> = ({ product, building, buildGroupIds }) => {
  const group = product.group;
  const title = group?.name ?? product.name;
  const outOfStock = (group ? group.totalStock : product.stockQuantity) === 0;
  const image = product.images?.find((img) => img.isPrimary) ?? product.images?.[0];

  return (
    <article
      id={`product-card-${product.id}`}
      className="group relative flex flex-col rounded-lg border border-line bg-white transition-[border-color,box-shadow] hover:border-field hover:shadow-[0_6px_18px_rgba(16,24,58,0.10)]"
    >
      <div className="relative h-32 max-sm:pt-6 sm:h-40 m-2 sm:m-2.5 mb-0 sm:mb-0 flex items-center justify-center">
        {image ? (
          <img
            src={thumbnailUrl(image.url, 400)}
            alt=""
            loading="lazy"
            className={`max-w-full max-h-full object-contain ${outOfStock ? 'opacity-60' : ''}`}
          />
        ) : (
          <span className="text-sm text-ink-soft">No photo</span>
        )}
        {outOfStock && (
          <span className="absolute max-sm:bottom-0 sm:top-0 left-0 rounded bg-white border border-line px-2 py-0.5 text-xs font-semibold text-ink-soft">
            Out of stock
          </span>
        )}
        <FitBadge product={product} className="absolute top-0 right-0" />
      </div>

      <div className="flex max-sm:flex-col items-start justify-between gap-x-2 gap-y-0.5 px-2.5 sm:px-3.5 pt-2 pb-2.5 min-h-20 sm:min-h-15">
        <h3 className="text-sm sm:text-[15px] font-semibold leading-snug line-clamp-2" title={title}>
          <Link to={`/products/${product.id}`} className="after:absolute after:inset-0 after:rounded-lg group-hover:text-brand transition-colors">
            {title}
          </Link>
        </h3>
        {product.averageRating != null && (
          <span
            id={`product-rating-${product.id}`}
            aria-label={`Rated ${product.averageRating.toFixed(1)} out of 5 in ${product.reviewCount} reviews`}
            className="flex flex-shrink-0 items-center gap-1 text-[13px] leading-5"
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d="m8 1.5 2 4.2 4.6.6-3.4 3.2.9 4.6L8 11.8l-4.1 2.3.9-4.6L1.4 6.3 6 5.7Z" />
            </svg>
            {product.averageRating.toFixed(1)} ({product.reviewCount})
          </span>
        )}
      </div>

      {toComponentType(product.category) ? (
        <SpecLabel
          spec={product.spec}
          caption={group && product.spec?.type === 'Motor' ? `${group.variantCount} variants` : undefined}
          className="mx-2 sm:mx-2.5"
        />
      ) : (
        <FactsLabel product={product} className="mx-2 sm:mx-2.5" />
      )}

      <div className="mt-auto flex max-sm:flex-col sm:items-center justify-between gap-2 px-2.5 sm:px-3.5 py-2.5 sm:py-3">
        <span className="text-lg font-bold tabular-nums">
          {group && group.minPrice !== group.maxPrice && <span className="text-[13px] font-medium text-ink-soft mr-1">from</span>}
          {formatMoney(group ? group.minPrice : product.price)}
        </span>
        <ProductActions product={product} building={building} buildGroupIds={buildGroupIds} />
      </div>
    </article>
  );
};

export default ProductCard;
