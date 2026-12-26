import React from 'react';
import { OrderStatusLabel, type Order, type OrderStatus } from '../../types';
import { formatMoney } from '../../utils/money';
import { getShippingValue, parseShippingDetails } from '../../utils/shippingDetails';
import { formatTimeAgo } from '../../utils/timeAgo';
import OverviewCard from './OverviewCard';

const STATUS_CLASSES: Record<OrderStatus, string> = {
  0: 'bg-pale text-brand',
  1: 'bg-fit text-ink',
  2: 'bg-brand text-white',
  3: 'bg-pale text-brand',
  4: 'bg-[#eceef4] text-ink-soft',
};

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
          <span className={`px-2.25 py-0.75 rounded text-[13px] font-bold ${STATUS_CLASSES[order.status]}`}>
            {OrderStatusLabel[order.status]}
          </span>
          <span className="min-w-19.5 text-right font-bold tabular-nums">{formatMoney(order.totalPrice)}</span>
        </li>
      ))}
    </ul>
  </OverviewCard>
);

export default LatestOrders;
