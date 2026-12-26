import type { Order } from '../types';
import { formatChatTime } from './chatTime';

/** Texts under the steps placed, paid, sent and completed. Empty when the time is not known. */
export const orderStepTimes = (order: Order) =>
  [order.createdAt, order.paidAt, order.sentAt, order.completedAt]
    .map((time) => (time ? formatChatTime(time) : ''));
