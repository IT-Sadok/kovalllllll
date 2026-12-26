import type { AdminStockReason, StockChangeReason, WarehouseItem } from '../types';

export const LOW_STOCK_MAXIMUM = 4;

export const STOCK_REASON_LABELS: Record<StockChangeReason, string> = {
  Delivery: 'Delivery',
  Correction: 'Correction',
  DamagedOrLost: 'Damaged or lost',
  OrderPlaced: 'Order',
  OrderCancelled: 'Order cancelled',
};

/** The first reason is the default one. */
export const REASONS_TO_ADD: AdminStockReason[] = ['Delivery', 'Correction'];
export const REASONS_TO_REMOVE: AdminStockReason[] = ['Correction', 'DamagedOrLost'];

/** Ordered parts stay on the shelf until the order is sent. */
export const countOnShelf = (item: WarehouseItem) => item.quantity + item.inOrders;

export const formatChange = (change: number) => (change < 0 ? `−${Math.abs(change)}` : `+${change}`);
