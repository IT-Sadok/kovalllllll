import React from 'react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../api/errors';
import { updateOrderStatus } from '../../api/orders';
import type { Order, OrderStatus } from '../../types';
import { formatMoney } from '../../utils/money';
import { orderNumber } from '../../utils/orderNumber';
import Button from '../ui/Button';
import Modal from '../ui/Modal';

interface ChangeOrderStatusModalProps {
  order: Order;
  /** Sending has its own form, TrackingModal. */
  status: Exclude<OrderStatus, 2>;
  onClose: () => void;
}

const describeChange = (order: Order, status: ChangeOrderStatusModalProps['status']) => {
  const number = orderNumber(order.id);

  switch (status) {
    case 1:
      return {
        title: `Mark ${number} as paid?`,
        text: 'Do this only if you received the money outside Stripe. The customer gets an email that the payment arrived.',
        button: 'Mark as paid',
        done: 'Order marked as paid',
      };
    case 3:
      return {
        title: `Complete order ${number}?`,
        text: 'Do this when the customer has the parts. They can then review them.',
        button: 'Mark as completed',
        done: 'Order completed',
      };
    default:
      return order.status === 1
        ? {
          title: `Cancel ${number} and refund?`,
          text: `If it was paid through Stripe, ${formatMoney(order.totalPrice)} goes back to the customer. The parts return to stock.`,
          button: 'Cancel and refund',
          done: 'Order cancelled',
        }
        : {
          title: `Cancel order ${number}?`,
          text: 'The parts return to stock and the customer gets an email.',
          button: 'Cancel order',
          done: 'Order cancelled',
        };
  }
};

const ChangeOrderStatusModal: React.FC<ChangeOrderStatusModalProps> = ({ order, status, onClose }) => {
  const change = describeChange(order, status);

  const mutation = useMutation({
    mutationFn: () => updateOrderStatus(order.id, status),
    onSuccess: () => {
      toast.success(change.done);
      onClose();
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'Could not change the status'));
      onClose();
    },
  });

  return (
    <Modal isOpen onClose={onClose} title={change.title} light>
      <p className="mb-5 text-[15px] text-ink-soft">{change.text} You cannot undo this.</p>
      <div className="flex flex-wrap gap-3">
        <Button
          variant={status === 4 ? 'danger' : 'fit'}
          loading={mutation.isPending}
          onClick={() => mutation.mutate()}
          id="order-status-confirm"
        >
          {change.button}
        </Button>
        <Button variant="outline" onClick={onClose} id="order-status-keep">Not now</Button>
      </div>
    </Modal>
  );
};

export default ChangeOrderStatusModal;
