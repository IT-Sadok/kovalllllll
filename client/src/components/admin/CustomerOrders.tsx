import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getAdminOrders } from '../../api/orders';
import { formatDay } from '../../utils/chatTime';
import { formatMoney } from '../../utils/money';
import Skeleton from '../ui/Skeleton';
import { ChevronDownIcon } from '../ui/icons';
import OrderStatusBadge from './OrderStatusBadge';

const SHOWN_ORDERS = 5;

interface CustomerOrdersProps {
  customerId: string;
  className?: string;
}

/** A side panel on wide screens, a row that opens on narrow ones. */
const CustomerOrders: React.FC<CustomerOrdersProps> = ({ customerId, className = '' }) => {
  const [open, setOpen] = useState(false);
  const { data, isError } = useQuery({
    queryKey: ['admin', 'orders', 'customer', customerId],
    queryFn: () => getAdminOrders(1, SHOWN_ORDERS, undefined, customerId),
  });

  const renderOrders = () => {
    if (isError && !data) return <p className="py-2 text-sm text-alert-ink">Failed to load the orders.</p>;
    if (!data) return <Skeleton className="h-16 w-full" />;
    if (data.totalCount === 0) return <p className="py-2 text-sm text-ink-soft">No orders yet.</p>;

    return (
      <>
        <ul className="divide-y divide-line">
          {data.items.map((order) => (
            <li key={order.id} className="py-2.75 space-y-1">
              <p className="flex items-center justify-between gap-2 font-semibold">
                {order.id.split('-')[0].toUpperCase()}
                <span className="font-bold tabular-nums">{formatMoney(order.totalPrice)}</span>
              </p>
              <p className="flex items-center justify-between gap-2 text-sm text-ink-soft">
                {formatDay(order.createdAt)}
                <OrderStatusBadge status={order.status} />
              </p>
            </li>
          ))}
        </ul>
        <Link
          to={`/admin/orders?customer=${customerId}`}
          id="support-customer-orders"
          className="inline-block mt-2 text-sm font-semibold text-brand hover:underline"
        >
          Manage {data.totalCount === 1 ? 'this order' : `all ${data.totalCount} orders`}
        </Link>
      </>
    );
  };

  return (
    <section aria-label="Customer orders" className={className}>
      <button
        type="button"
        id="support-orders-toggle"
        aria-expanded={open}
        aria-controls="support-orders"
        onClick={() => setOpen(!open)}
        className="xl:hidden w-full h-11 px-4 flex items-center gap-2 bg-page border-b border-line text-sm font-semibold cursor-pointer"
      >
        Orders{data && `: ${data.totalCount}`}
        <ChevronDownIcon className={`ml-auto w-5 h-5 text-ink-soft transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <div
        id="support-orders"
        className={`${open ? 'block' : 'hidden'} xl:block max-xl:max-h-60 xl:h-full overflow-y-auto px-4 max-xl:pb-3 xl:py-4.5 max-xl:border-b border-line`}
      >
        <h3 className="max-xl:sr-only label-heading text-[17px] mb-1">Orders</h3>
        {renderOrders()}
      </div>
    </section>
  );
};

export default CustomerOrders;
