import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getCartItems } from '../../api/cart';
import { thumbnailUrl } from '../../utils/images';
import { formatMoney } from '../../utils/money';
import Skeleton from '../ui/Skeleton';

interface OrderSummaryProps {
  /** The submit button and its note, under the total. */
  children: React.ReactNode;
}

const OrderSummary: React.FC<OrderSummaryProps> = ({ children }) => {
  const { data: items, isError } = useQuery({ queryKey: ['cart'], queryFn: getCartItems });
  const totalPrice = items?.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <section aria-labelledby="order-summary-title" className="lg:sticky lg:top-20 rounded-lg border border-line bg-white p-5">
      <div className="flex items-baseline justify-between gap-3 mb-2">
        <h2 id="order-summary-title" className="label-heading text-[19px]">Your order</h2>
        <Link to="/cart" id="checkout-edit-cart" className="text-sm font-semibold text-brand hover:underline">Edit cart</Link>
      </div>

      {isError && <p className="py-2 text-sm text-alert-ink">Your cart could not be loaded.</p>}
      {!items && !isError && <Skeleton className="h-11 my-3" count={3} />}
      {items?.length === 0 && <p className="py-2 text-sm text-ink-soft">Your cart is empty.</p>}

      <ul>
        {items?.map((item) => (
          <li key={item.productId} className="py-2.5 grid grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-3 text-sm">
            <div className="h-11 flex items-center justify-center">
              {item.productImageUrl && (
                <img src={thumbnailUrl(item.productImageUrl, 120)} alt="" className="max-w-full max-h-full object-contain" />
              )}
            </div>
            <div>
              <p className="font-semibold leading-snug wrap-anywhere">{item.productName}</p>
              <p className="text-[13px] text-ink-soft">{item.quantity} pcs</p>
            </div>
            <p className="text-[15px] font-bold tabular-nums">{formatMoney(item.price * item.quantity)}</p>
          </li>
        ))}
      </ul>

      {totalPrice !== undefined && (
        <div className="mt-2 pt-3 border-t border-line flex items-baseline justify-between gap-3">
          <span className="font-semibold">Total</span>
          <span className="text-[26px] font-extrabold tabular-nums">{formatMoney(totalPrice)}</span>
        </div>
      )}
      {children}
    </section>
  );
};

export default OrderSummary;
