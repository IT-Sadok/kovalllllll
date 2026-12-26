import type { Order } from '../types';

export const countParts = (order: Order) => {
  const count = order.orderItems.reduce((sum, item) => sum + item.quantity, 0);
  return count === 1 ? '1 part' : `${count} parts`;
};
