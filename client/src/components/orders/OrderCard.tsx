import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { cancelOrder, startOrderPayment } from '../../api/orders';
import { getErrorMessage } from '../../api/errors';
import type { Order, OrderStatus } from '../../types';
import { thumbnailUrl } from '../../utils/images';
import { formatMoney } from '../../utils/money';
import { orderStepTimes } from '../../utils/orderStepTimes';
import Button from '../ui/Button';
import { ChevronDownIcon } from '../ui/icons';
import StepLine from '../ui/StepLine';
import CancelOrderModal from './CancelOrderModal';
import DeliveryAddress from './DeliveryAddress';
import OrderTracking from './OrderTracking';

const MAX_THUMBNAILS = 5;
const STEPS = ['Placed', 'Payment', 'Sent', 'Completed'];

const STATUS: Record<OrderStatus, { label: string; className: string }> = {
  0: { label: 'Awaiting payment', className: 'bg-fit text-ink' },
  1: { label: 'Paid', className: 'bg-brand text-white' },
  2: { label: 'Sent', className: 'bg-brand text-white' },
  3: { label: 'Completed', className: 'bg-pale text-brand' },
  4: { label: 'Cancelled', className: 'bg-[#eceef4] text-ink-soft' },
};

const formatDate = (value: string) =>
  new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(value));

const formatTime = (value: string) =>
  new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(new Date(value));

const OrderCard: React.FC<{ order: Order }> = ({ order }) => {
  const awaitingPayment = order.status === 0;
  const cancelled = order.status === 4;
  const [expanded, setExpanded] = useState(awaitingPayment);
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const detailsId = `order-details-${order.id}`;
  const status = STATUS[order.status];

  const payMutation = useMutation({
    mutationFn: () => startOrderPayment(order.id),
    onSuccess: (session) => {
      if (session.url) {
        window.location.assign(session.url);
      } else if (session.isPaid) {
        toast.success('Order paid');
      }
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, 'Could not start the payment')),
  });

  const cancelMutation = useMutation({
    mutationFn: () => cancelOrder(order.id),
    onSuccess: () => toast.success('Order cancelled'),
    onError: (error: unknown) => toast.error(getErrorMessage(error, 'Could not cancel the order')),
  });

  return (
    <li id={`order-${order.id}`} className="rounded-lg border border-line bg-white">
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={detailsId}
        onClick={() => setExpanded(!expanded)}
        className="w-full p-3.5 sm:px-5 sm:py-4 grid grid-cols-[minmax(0,1fr)_auto_auto] sm:grid-cols-[210px_minmax(0,1fr)_auto_auto] items-center gap-x-3 sm:gap-x-5 gap-y-2.5 rounded-lg text-left cursor-pointer"
      >
        <span>
          <span className={`inline-block px-2 py-0.5 rounded text-[13px] font-bold ${status.className}`}>{status.label}</span>
          <span className="block mt-1.5 font-bold" title={order.id}>Order {order.id.split('-')[0].toUpperCase()}</span>
          <span className="block text-sm text-ink-soft">{formatDate(order.createdAt)}</span>
        </span>

        <span className={`flex gap-2.5 max-sm:row-start-2 max-sm:col-span-3 ${expanded ? 'max-sm:hidden' : ''}`}>
          {!expanded && order.orderItems.slice(0, MAX_THUMBNAILS).map((item) => (
            <span key={item.productId} className="w-12 h-12 flex items-center justify-center">
              {item.productImageUrl && (
                <img src={thumbnailUrl(item.productImageUrl, 120)} alt={item.productName} loading="lazy" className="max-w-full max-h-full object-contain" />
              )}
            </span>
          ))}
          {!expanded && order.orderItems.length > MAX_THUMBNAILS && (
            <span className="h-12 flex items-center text-sm font-semibold text-ink-soft">+{order.orderItems.length - MAX_THUMBNAILS}</span>
          )}
        </span>

        <span className="text-lg sm:text-xl font-extrabold tabular-nums">{formatMoney(order.totalPrice)}</span>
        <ChevronDownIcon className={`w-5 h-5 text-ink-soft transition-transform ${expanded ? 'rotate-180' : ''}`} />
      </button>

      {expanded && (
        <div id={detailsId} className="border-t border-line px-3.5 sm:px-5 py-5">
          {!cancelled && (
            <StepLine
              label="Order progress"
              steps={STEPS}
              doneCount={order.status + 1}
              currentIndex={awaitingPayment ? 1 : undefined}
              details={orderStepTimes(order)}
              className="max-w-170 mx-auto mb-4"
            />
          )}

          {order.refundedAt && (
            <p className="mb-4 text-sm text-ink-soft">
              <span className="font-semibold text-ink">{formatMoney(order.totalPrice)}</span> was refunded to your payment method
              on {formatDate(order.refundedAt)}. Banks usually need 5 to 10 business days to show it.
            </p>
          )}

          {order.trackingNumber && <div className="mb-4"><OrderTracking order={order} /></div>}

          <div className="grid md:grid-cols-[minmax(0,1fr)_250px] gap-4 md:gap-8 items-start">
            <ul className="divide-y divide-line">
              {order.orderItems.map((item) => (
                <li key={item.productId} className="py-2.5 grid grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-3">
                  <div className="h-11 flex items-center justify-center">
                    {item.productImageUrl && (
                      <img src={thumbnailUrl(item.productImageUrl, 120)} alt="" className="max-w-full max-h-full object-contain" />
                    )}
                  </div>
                  <div>
                    <Link to={`/products/${item.productId}`} className="text-[15px] font-semibold leading-snug wrap-anywhere hover:text-brand hover:underline">
                      {item.productName}
                    </Link>
                    <p className="text-sm text-ink-soft tabular-nums">
                      {item.quantity > 1 ? `${item.quantity} pcs, ${formatMoney(item.price)} each` : '1 pcs'}
                    </p>
                  </div>
                  <p className="font-bold tabular-nums">{formatMoney(item.price * item.quantity)}</p>
                </li>
              ))}
            </ul>
            <DeliveryAddress shippingDetails={order.shippingDetails} />
          </div>

          {awaitingPayment && (
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Button
                variant="fit"
                loading={payMutation.isPending}
                disabled={cancelMutation.isPending}
                onClick={() => payMutation.mutate()}
                id={`pay-order-${order.id}`}
                className="max-sm:flex-1 whitespace-nowrap tabular-nums"
              >
                Pay {formatMoney(order.totalPrice)}
              </Button>
              <Button
                variant="outline"
                loading={cancelMutation.isPending}
                disabled={payMutation.isPending}
                onClick={() => setConfirmingCancel(true)}
                id={`cancel-order-${order.id}`}
                className="max-sm:flex-1 whitespace-nowrap label:text-alert-ink!"
              >
                Cancel order
              </Button>
              <p className="text-sm text-ink-soft">
                Pay by card through Stripe before <span className="font-semibold text-ink">{formatTime(order.paymentDueAt)}</span>.
                After that the order is cancelled.
              </p>
            </div>
          )}
        </div>
      )}

      <CancelOrderModal
        isOpen={confirmingCancel}
        onClose={() => setConfirmingCancel(false)}
        onConfirm={() => {
          setConfirmingCancel(false);
          cancelMutation.mutate();
        }}
      />
    </li>
  );
};

export default OrderCard;
