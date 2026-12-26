import { api } from './axiosInstance';
import { unwrap, unwrapPaged } from './response';
import type { ApiResponse, Order, OrderCounts, OrderStatus, OrderTrackingDetails, ShippingDetails, PaymentSession } from '../types';

// GET /orders?page&pageSize → PagedResult<Order>
export const getOrders = (page = 1, pageSize = 20) =>
  api.get<ApiResponse<Order[]>>(`/orders?page=${page}&pageSize=${pageSize}`).then(unwrapPaged);

// POST /orders body: ShippingDetails → Order
export const createOrder = (payload: ShippingDetails) =>
  api.post<ApiResponse<Order>>('/orders', payload).then(unwrap);

// POST /orders/{orderId}/payment → Stripe Checkout URL, or isPaid when no redirect is needed
export const startOrderPayment = (orderId: string) =>
  api.post<ApiResponse<PaymentSession>>(`/orders/${orderId}/payment`).then(unwrap);

export const cancelOrder = (orderId: string) =>
  api.patch(`/orders/${orderId}/cancel`);

// GET /orders/admin — all orders for admin
export const getAdminOrders = (page = 1, pageSize = 20, status?: OrderStatus, userId?: string, search?: string) =>
  api.get<ApiResponse<Order[]>>('/orders/admin', { params: { page, pageSize, status, userId, search } }).then(unwrapPaged);

export const getOrderCounts = () =>
  api.get<ApiResponse<OrderCounts>>('/orders/admin/counts').then(unwrap);

// PATCH /orders/{orderId}/status
export const updateOrderStatus = (orderId: string, status: OrderStatus, tracking?: OrderTrackingDetails) =>
  api.patch(`/orders/${orderId}/status`, { status, tracking });

export const updateOrderTracking = (orderId: string, tracking: OrderTrackingDetails) =>
  api.patch(`/orders/${orderId}/tracking`, tracking);
