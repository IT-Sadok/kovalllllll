import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getAdminOrders } from '../../api/orders';
import type { Order, OrderStatus } from '../../types';
import { formatChatTime } from '../../utils/chatTime';
import { thumbnailUrl } from '../../utils/images';
import { formatMoney } from '../../utils/money';
import { orderNumber } from '../../utils/orderNumber';
import { countParts } from '../../utils/orderParts';
import { orderStepTimes } from '../../utils/orderStepTimes';
import { parseShippingDetails } from '../../utils/shippingDetails';
import DeliveryAddress from '../orders/DeliveryAddress';
import OrderTracking from '../orders/OrderTracking';
import Button from '../ui/Button';
import { ChevronDownIcon } from '../ui/icons';
import StepLine from '../ui/StepLine';
import ChangeOrderStatusModal from './ChangeOrderStatusModal';
import OrderStatusBadge from './OrderStatusBadge';
import TrackingModal from './TrackingModal';

const STEPS = ['Placed', 'Paid', 'Sent', 'Completed'];
const SENT = 2;
const COMPLETED = 3;
const CANCELLED = 4;

const NEXT_STATUS: Partial<Record<OrderStatus, { status: OrderStatus; label: string }>> = {
  0: { status: 1, label: 'Mark as paid' },
  1: { status: 2, label: 'Mark as sent' },
  2: { status: 3, label: 'Mark as completed' },
};

interface AdminOrderViewProps {
  order: Order;
  /** The list already shows only this customer. */
  customerShown: boolean;
  onBack: () => void;
}

const AdminOrderView: React.FC<AdminOrderViewProps> = ({ order, customerShown, onBack }) => {
  const [newStatus, setNewStatus] = useState<OrderStatus>();
  const [editingTracking, setEditingTracking] = useState(false);
  const { data: customerOrders } = useQuery({
    queryKey: ['admin', 'orders', 'customer-count', order.userId],
    queryFn: () => getAdminOrders(1, 1, undefined, order.userId),
    enabled: !customerShown,
  });

  const cancelled = order.status === CANCELLED;
  const wasSent = order.status === SENT || order.status === COMPLETED;
  const nextStatus = NEXT_STATUS[order.status];
  const canCancel = order.status === 0 || order.status === 1;
  const customerOrderCount = customerOrders?.totalCount ?? 0;

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      <header className="flex items-center gap-3 px-4 lg:px-5.5 py-3 border-b border-line">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to orders"
          className="lg:hidden -ml-2 p-2 text-brand cursor-pointer"
        >
          <ChevronDownIcon className="w-5 h-5 rotate-90" />
        </button>
        <div className="flex-1 min-w-0">
          <h2 className="label-heading text-xl">{orderNumber(order.id)}</h2>
          <p className="truncate text-sm text-ink-soft">{order.userEmail}</p>
        </div>
        <OrderStatusBadge status={order.status} />
      </header>

      <div className="flex-1 min-h-0 overflow-y-auto px-4 lg:px-5.5 py-5 space-y-5">
        {!cancelled && (
          <StepLine
            label="Order progress"
            steps={STEPS}
            doneCount={order.status + 1}
            currentIndex={order.status + 1}
            details={orderStepTimes(order)}
          />
        )}

        {cancelled && (
          <p className="text-sm text-ink-soft">
            Placed {formatChatTime(order.createdAt)}.
            {order.paidAt && ` Paid ${formatChatTime(order.paidAt)}.`}
            {order.refundedAt && ` Refunded ${formatChatTime(order.refundedAt)}.`}
          </p>
        )}

        <OrderTracking order={order} onEdit={() => setEditingTracking(true)} />
        {wasSent && !order.trackingNumber && (
          <button
            type="button"
            id="add-tracking"
            onClick={() => setEditingTracking(true)}
            className="text-sm font-semibold text-brand hover:underline cursor-pointer"
          >
            Add tracking number
          </button>
        )}

        <div>
          <ul className="@container divide-y divide-line border-b border-line">
            {order.orderItems.map((item) => (
              <li key={item.productId} className="py-2.5 grid grid-cols-[48px_minmax(0,1fr)_auto] @lg:grid-cols-[48px_minmax(0,1fr)_auto_84px] items-center gap-x-3.5 gap-y-1">
                <div className="@max-lg:row-span-2 h-11 flex items-center justify-center">
                  {item.productImageUrl && (
                    <img src={thumbnailUrl(item.productImageUrl, 120)} alt="" className="max-w-full max-h-full object-contain" />
                  )}
                </div>
                <Link
                  to={`/products/${item.productId}`}
                  className="@max-lg:col-span-2 text-[15px] font-semibold leading-snug wrap-anywhere hover:text-brand hover:underline"
                >
                  {item.productName}
                </Link>
                <span
                  className={`justify-self-start text-sm whitespace-nowrap tabular-nums ${
                    item.quantity > 1 ? 'px-2 py-0.5 rounded bg-pale text-brand font-bold' : '@lg:px-2 text-ink-soft'
                  }`}
                >
                  {item.quantity} pcs
                </span>
                <span className="text-right font-bold tabular-nums">{formatMoney(item.price * item.quantity)}</span>
              </li>
            ))}
          </ul>
          <p className="pt-2.5 flex items-baseline justify-between text-ink-soft">
            {countParts(order)}
            <span className="text-xl font-extrabold text-ink tabular-nums">{formatMoney(order.totalPrice)}</span>
          </p>
        </div>

        {parseShippingDetails(order.shippingDetails)
          ? <DeliveryAddress shippingDetails={order.shippingDetails} copyable />
          : <p className="rounded-md bg-page p-4 text-sm wrap-anywhere">{order.shippingDetails || 'No delivery address.'}</p>}

        {!customerShown && customerOrderCount > 1 && (
          <Link
            to={`/admin/orders?customer=${order.userId}`}
            id="order-customer-orders"
            className="inline-block text-sm font-semibold text-brand hover:underline"
          >
            All {customerOrderCount} orders of this customer
          </Link>
        )}
      </div>

      {nextStatus && (
        <div className="flex gap-3 px-4 lg:px-5.5 py-3.5 border-t border-line">
          <Button
            variant={order.status === 1 ? 'fit' : 'primary'}
            onClick={() => setNewStatus(nextStatus.status)}
            id="order-next-status"
            className="max-sm:flex-1 whitespace-nowrap"
          >
            {nextStatus.label}
          </Button>
          {canCancel && (
            <Button
              variant="outline"
              onClick={() => setNewStatus(CANCELLED)}
              id="order-cancel"
              className="max-sm:flex-1 whitespace-nowrap label:text-alert-ink!"
            >
              {order.status === 1 ? 'Cancel and refund' : 'Cancel order'}
            </Button>
          )}
        </div>
      )}

      {editingTracking && <TrackingModal order={order} onClose={() => setEditingTracking(false)} />}
      {newStatus === SENT && <TrackingModal order={order} onClose={() => setNewStatus(undefined)} />}
      {newStatus !== undefined && newStatus !== SENT && (
        <ChangeOrderStatusModal order={order} status={newStatus} onClose={() => setNewStatus(undefined)} />
      )}
    </div>
  );
};

export default AdminOrderView;
