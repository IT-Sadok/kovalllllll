import React from 'react';
import { OrderStatusLabel, type OrderStatus } from '../../types';

const STATUS_CLASSES: Record<OrderStatus, string> = {
  0: 'bg-pale text-brand',
  1: 'bg-fit text-ink',
  2: 'bg-brand text-white',
  3: 'bg-pale text-brand',
  4: 'bg-[#eceef4] text-ink-soft',
};

const OrderStatusBadge: React.FC<{ status: OrderStatus }> = ({ status }) => (
  <span className={`px-2.25 py-0.75 rounded text-[13px] font-bold ${STATUS_CLASSES[status]}`}>
    {OrderStatusLabel[status]}
  </span>
);

export default OrderStatusBadge;
