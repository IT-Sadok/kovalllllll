import React from 'react';
import type { Order } from '../../types';
import { formatMoney } from '../../utils/money';
import { getShippingValue, parseShippingDetails } from '../../utils/shippingDetails';
import { formatTimeAgo } from '../../utils/timeAgo';
import OrderStatusBadge from './OrderStatusBadge';
import OverviewCard from './OverviewCard';

const customerName = (order: Order) => {
  const name = getShippingValue(parseShippingDetails(order.shippingDetails), 'fullName');
  return name === 'N/A' ? order.userEmail : name;
};

const LatestOrders: React.FC<{ orders: Order[] }> = ({ orders }) => (
  <OverviewCard title="Latest orders">
    {orders.length === 0 && <p className="text-ink-soft">No orders yet.</p>}
    <ul className="divide-y divide-line">
      {orders.map((order) => (
        <li key={order.id} className="py-2.5 flex items-center gap-3 sm:gap-4">
          <p className="flex-1 min-w-0 font-semibold leading-tight">
            {order.id.split('-')[0].toUpperCase()}
            <span className="block mt-0.5 truncate text-sm font-normal text-ink-soft">
              {customerName(order)}, {formatTimeAgo(order.createdAt)}
            </span>
          </p>
          <OrderStatusBadge status={order.status} />
          <span className="min-w-19.5 text-right font-bold tabular-nums">{formatMoney(order.totalPrice)}</span>
        </li>
      ))}
    </ul>
  </OverviewCard>
);

export default LatestOrders;
