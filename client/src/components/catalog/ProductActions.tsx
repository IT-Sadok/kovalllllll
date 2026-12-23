import React from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAddToBuild } from '../../hooks/useAddToBuild';
import { useAddToCart } from '../../hooks/useAddToCart';
import { useAuthStore } from '../../store/authStore';
import type { Product } from '../../types';
import { CATEGORY_LABELS } from '../../utils/componentSpecs';
import { CartIcon } from '../ui/icons';

interface ProductActionsProps {
  product: Product;
  building: boolean;
  buildGroupIds: string[];
}

const buttonClass =
  'relative z-10 h-9 inline-flex items-center justify-center rounded-md border border-field bg-white text-brand text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer enabled:hover:border-brand enabled:hover:bg-pale disabled:text-ink-soft disabled:border-line disabled:cursor-not-allowed';

const ProductActions: React.FC<ProductActionsProps> = ({ product, building, buildGroupIds }) => {
  const user = useAuthStore((state) => state.user);
  const addToCart = useAddToCart();
  const { buildSlot, slotPart, inBuild, addToBuild } = useAddToBuild(product);

  if (inBuild || (product.groupId && buildGroupIds.includes(product.groupId))) {
    return <span className="h-9 inline-flex items-center justify-center text-sm font-semibold text-ink-soft">In your build</span>;
  }

  if (product.group) {
    return (
      <Link to={`/products/${product.id}`} id={`choose-variant-${product.id}`} className={`${buttonClass} px-3 hover:border-brand hover:bg-pale`}>
        Choose variant
      </Link>
    );
  }

  const outOfStock = product.stockQuantity === 0;
  const showBuild = building && !!buildSlot;

  const handleAddToCart = () => {
    if (!user) {
      toast.error('Please sign in to add items to cart');
      return;
    }
    addToCart.mutate({ productId: product.id, productName: product.name, quantity: 1 });
  };

  return (
    <div className="flex gap-2">
      <button
        type="button"
        onClick={handleAddToCart}
        disabled={addToCart.isPending || outOfStock}
        id={`add-to-cart-${product.id}`}
        aria-label={showBuild ? `Add ${product.name} to cart` : undefined}
        title={showBuild ? 'Add to cart' : undefined}
        className={`${buttonClass} ${showBuild ? 'w-9' : 'flex-1 px-3'}`}
      >
        {showBuild ? <CartIcon className="w-5 h-5" /> : addToCart.isPending ? 'Adding…' : 'Add to cart'}
      </button>
      {showBuild && (
        <button
          type="button"
          onClick={addToBuild}
          title={slotPart ? `Replaces the ${CATEGORY_LABELS[buildSlot].toLowerCase()} in your build` : undefined}
          id={`add-to-build-${product.id}`}
          className={`${buttonClass} flex-1 px-3`}
        >
          {slotPart ? 'Swap in' : 'Add to build'}
        </button>
      )}
    </div>
  );
};

export default ProductActions;
