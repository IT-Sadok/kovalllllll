import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { getCartItems, removeCartItem, clearCart, updateCartItemQuantity } from '../api/cart';
import { getErrorMessage } from '../api/errors';
import { useCartStore } from '../store/cartStore';
import type { CartItem } from '../types';
import Skeleton from '../components/ui/Skeleton';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import { CartIcon, MinusIcon, PlusIcon, TrashIcon } from '../components/ui/icons';
import { thumbnailUrl } from '../utils/images';
import { formatMoney } from '../utils/money';

const CartPage: React.FC = () => {
  const navigate = useNavigate();
  const { setItemCount } = useCartStore();
  const queryClient = useQueryClient();

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['cart'],
    queryFn: async () => {
      const data = await getCartItems();
      setItemCount(data.length);
      return data;
    },
    staleTime: 0,
  });

  // DELETE /carts/items/{productId}
  const removeMutation = useMutation({
    mutationFn: (productId: string) => removeCartItem(productId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      toast.success('Item removed');
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, 'Failed to remove item')),
  });

  const updateQuantityMutation = useMutation({
    mutationFn: ({ productId, quantity }: { productId: string; quantity: number }) => 
      updateCartItemQuantity(productId, quantity),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'Failed to update quantity'));
    },
  });

  const clearMutation = useMutation({
    mutationFn: clearCart,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      setItemCount(0);
      toast.success('Cart cleared');
    },
  });

  // CartItem.price is unit price, totalPrice = price * quantity
  const totalPrice = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const hasShortage = items.some((item) => item.quantity > item.stockQuantity);

  const stockNote = (item: CartItem) => {
    if (item.stockQuantity === 0) return 'Out of stock';
    if (item.quantity >= item.stockQuantity) return `Only ${item.stockQuantity} left`;
    return null;
  };

  const pieceCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const quantityButtonClass =
    'w-9 h-full flex items-center justify-center text-brand cursor-pointer disabled:text-field disabled:cursor-not-allowed';

  return (
    <div className="page-enter max-w-295 mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-baseline justify-between mb-4">
        <h1 className="label-heading text-[30px]">Cart</h1>
        {items.length > 0 && (
          <button
            onClick={() => clearMutation.mutate()}
            id="cart-clear-btn"
            className="text-sm font-semibold text-brand hover:underline cursor-pointer"
            disabled={clearMutation.isPending}
          >
            Clear cart
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="rounded-lg border border-line bg-white divide-y divide-line">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="p-4 flex items-center gap-4">
              <Skeleton className="w-20 h-20" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<CartIcon className="w-8 h-8" />}
          title="Your cart is empty"
          description="Add parts from the catalog or the builder."
          action={
            <Link to="/" id="cart-browse-btn">
              <Button>Browse catalog</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid lg:grid-cols-[minmax(0,1fr)_330px] gap-4 lg:gap-6 items-start">
          {/* Keyed by productId: CartItem has no id of its own */}
          <ul className="rounded-lg border border-line bg-white divide-y divide-line">
            {items.map((item: CartItem) => (
              <li
                key={item.productId}
                id={`cart-item-${item.productId}`}
                className="p-3.5 sm:p-4 grid grid-cols-[72px_minmax(0,1fr)_auto] sm:grid-cols-[88px_minmax(0,1fr)_auto_104px_auto] items-center gap-x-3 sm:gap-x-4.5 gap-y-2"
              >
                <div className="max-sm:col-start-1 max-sm:row-start-1 max-sm:row-span-2 max-sm:self-start h-18 sm:h-20 flex items-center justify-center">
                  {item.productImageUrl && (
                    <img src={thumbnailUrl(item.productImageUrl, 240)} alt="" className="max-w-full max-h-full object-contain" />
                  )}
                </div>

                <div className="min-w-0 max-sm:col-start-2 max-sm:col-span-2 max-sm:row-start-1 max-sm:pr-8">
                  <h2 className="font-semibold leading-snug wrap-anywhere">{item.productName}</h2>
                  <p className="text-sm text-ink-soft tabular-nums">{formatMoney(item.price)} each</p>
                  {stockNote(item) && (
                    <p className={`text-sm font-semibold ${item.quantity > item.stockQuantity ? 'text-alert-ink' : 'text-ink-soft'}`}>
                      {stockNote(item)}
                    </p>
                  )}
                </div>

                <div role="group" aria-label="Quantity" className="max-sm:col-start-2 max-sm:row-start-2 w-fit h-10 flex items-center rounded-md border border-field">
                  <button
                    type="button"
                    aria-label="Less"
                    onClick={() => updateQuantityMutation.mutate({ productId: item.productId, quantity: item.quantity - 1 })}
                    disabled={updateQuantityMutation.isPending || item.quantity <= 1}
                    className={quantityButtonClass}
                  >
                    <MinusIcon />
                  </button>
                  <span aria-live="polite" className="min-w-6 text-center font-bold tabular-nums">{item.quantity}</span>
                  <button
                    type="button"
                    aria-label="More"
                    onClick={() => updateQuantityMutation.mutate({ productId: item.productId, quantity: item.quantity + 1 })}
                    disabled={updateQuantityMutation.isPending || item.quantity >= item.stockQuantity}
                    className={quantityButtonClass}
                  >
                    <PlusIcon />
                  </button>
                </div>

                <p className="max-sm:col-start-3 max-sm:row-start-2 text-right text-lg font-bold tabular-nums">
                  {formatMoney(item.price * item.quantity)}
                </p>

                <button
                  type="button"
                  onClick={() => removeMutation.mutate(item.productId)}
                  id={`remove-cart-item-${item.productId}`}
                  aria-label={`Remove ${item.productName}`}
                  className="max-sm:col-start-3 max-sm:row-start-1 justify-self-end self-start sm:self-center p-2 -m-2 sm:m-0 rounded-md text-ink-soft hover:text-alert cursor-pointer"
                  disabled={removeMutation.isPending}
                >
                  <TrashIcon className="w-5 h-5" />
                </button>
              </li>
            ))}
          </ul>

          <section aria-labelledby="cart-summary-title" className="lg:sticky lg:top-20 rounded-lg border border-line bg-white p-5">
            <h2 id="cart-summary-title" className="label-heading text-[19px]">Order summary</h2>
            <p className="mt-3 text-ink-soft">
              {items.length} {items.length === 1 ? 'part' : 'parts'}, {pieceCount} pcs
            </p>
            <div className="mt-3 pt-3 border-t border-line flex items-baseline justify-between gap-3">
              <span className="font-semibold">Subtotal</span>
              <span className="text-[26px] font-extrabold tabular-nums">{formatMoney(totalPrice)}</span>
            </div>
            <Button
              variant="fit"
              size="lg"
              fullWidth
              disabled={hasShortage}
              onClick={() => navigate('/checkout')}
              id="cart-checkout-btn"
              className="mt-4 mb-2.5"
            >
              Proceed to checkout
            </Button>
            {hasShortage ? (
              <p role="alert" className="text-sm font-semibold text-alert-ink">
                There isn’t enough stock for some parts. Lower the quantity or remove them to continue.
              </p>
            ) : (
              <p className="text-[13px] text-ink-soft">The cart doesn’t hold stock. Parts are reserved when you place the order.</p>
            )}
          </section>
        </div>
      )}
    </div>
  );
};

export default CartPage;
