import React from 'react';
import type { Product } from '../../types';
import { CATEGORY_LABELS } from '../../utils/componentSpecs';
import { primaryImage, thumbnailUrl } from '../../utils/images';
import { formatMoney } from '../../utils/money';

interface ProductRowProps {
  product: Product;
  shown: boolean;
  /** False where every product of the list has no spec. */
  tagNoSpec: boolean;
  /** False for delisted products, because their list comes without the stock. */
  showStock: boolean;
  onOpen: () => void;
}

const ProductRow: React.FC<ProductRowProps> = ({ product, shown, tagNoSpec, showStock, onOpen }) => {
  const image = primaryImage(product);

  return (
    <li className={`relative px-4 xl:px-4.5 py-2.5 grid grid-cols-[46px_minmax(0,1fr)_auto] gap-x-3.5 items-center ${shown ? 'xl:bg-pale' : 'hover:bg-page'}`}>
      <div className="w-11.5 h-11.5 flex items-center justify-center">
        {image && (
          <img src={thumbnailUrl(image.url, 120)} alt="" loading="lazy" className="max-w-full max-h-full object-contain mix-blend-multiply" />
        )}
      </div>
      <div className="min-w-0">
        <button
          type="button"
          id={`product-item-${product.id}`}
          aria-current={shown}
          onClick={onOpen}
          className="text-left text-[15px] leading-tight font-semibold wrap-anywhere cursor-pointer after:absolute after:inset-0 focus-visible:outline-none! focus-visible:after:outline-3 focus-visible:after:outline-brand focus-visible:after:-outline-offset-3"
        >
          {product.name}
        </button>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[13px] text-ink-soft">
          {CATEGORY_LABELS[product.category]}
          {tagNoSpec && product.needsReview && <span className="px-1.5 rounded-sm bg-fit text-ink text-xs font-bold">No spec</span>}
        </p>
      </div>
      <div className="text-right">
        <p className="text-[15px] font-bold tabular-nums">{formatMoney(product.price)}</p>
        {showStock && (
          <p className={`text-[13px] whitespace-nowrap ${product.stockQuantity > 0 ? 'text-ink-soft' : 'font-semibold text-alert-ink'}`}>
            {product.stockQuantity > 0 ? `${product.stockQuantity} free` : 'Out of stock'}
          </p>
        )}
      </div>
    </li>
  );
};

export default ProductRow;
