import React from 'react';
import { useForm } from 'react-hook-form';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../api/errors';
import { updateOrderStatus, updateOrderTracking } from '../../api/orders';
import type { Order, OrderTrackingDetails } from '../../types';
import { orderNumber } from '../../utils/orderNumber';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Modal from '../ui/Modal';

const PAID = 1;
const SENT = 2;
const INCOMPLETE = 'Fill in both fields or leave both empty';

interface TrackingModalProps {
  order: Order;
  onClose: () => void;
}

/** Sends a paid order, or corrects the tracking number of an order that was already sent. */
const TrackingModal: React.FC<TrackingModalProps> = ({ order, onClose }) => {
  const sending = order.status === PAID;
  const { register, handleSubmit, getValues, formState: { errors } } = useForm<OrderTrackingDetails>({
    defaultValues: { carrier: order.carrier ?? '', trackingNumber: order.trackingNumber ?? '' },
  });

  const mutation = useMutation({
    mutationFn: (tracking: OrderTrackingDetails) =>
      sending ? updateOrderStatus(order.id, SENT, tracking) : updateOrderTracking(order.id, tracking),
    onSuccess: () => {
      toast.success(sending ? 'Order marked as sent' : 'Tracking number saved');
      onClose();
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, 'Could not save the order')),
  });

  const filledTogether = (value: string, other: keyof OrderTrackingDetails) => {
    const missing = value.trim() === '' && getValues(other).trim() !== '';
    return !missing || INCOMPLETE;
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={sending ? `Send order ${orderNumber(order.id)}?` : `Tracking number of ${orderNumber(order.id)}`}
      light
    >
      <form noValidate onSubmit={handleSubmit((tracking) => mutation.mutate(tracking))}>
        <p className="mb-4 text-[15px] text-ink-soft">
          {sending
            ? 'The customer gets an email that the order is on its way, with the tracking number if you add one. You cannot undo this.'
            : 'The customer sees the new number in their orders. No email is sent.'}
        </p>
        <div className="space-y-4 mb-5">
          <Input
            label="Carrier (optional)"
            id="tracking-carrier"
            maxLength={50}
            error={errors.carrier?.message}
            {...register('carrier', { validate: (value) => filledTogether(value, 'trackingNumber') })}
          />
          <Input
            label="Tracking number (optional)"
            id="tracking-number"
            maxLength={100}
            autoComplete="off"
            error={errors.trackingNumber?.message}
            {...register('trackingNumber', { validate: (value) => filledTogether(value, 'carrier') })}
          />
        </div>
        <div className="flex flex-wrap gap-3">
          <Button type="submit" variant="fit" loading={mutation.isPending} id="tracking-confirm">
            {sending ? 'Mark as sent' : 'Save'}
          </Button>
          <Button type="button" variant="outline" onClick={onClose} id="tracking-keep">Not now</Button>
        </div>
      </form>
    </Modal>
  );
};

export default TrackingModal;
