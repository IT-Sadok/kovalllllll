import React from 'react';
import type { Order } from '../../types';
import { copyText } from '../../utils/copyText';

interface OrderTrackingProps {
  order: Order;
  onEdit?: () => void;
}

const OrderTracking: React.FC<OrderTrackingProps> = ({ order, onEdit }) => {
  const { carrier, trackingNumber } = order;
  if (!trackingNumber) return null;

  const buttonClass = 'text-sm font-semibold text-brand hover:underline cursor-pointer';

  return (
    <section aria-label="Tracking number" className="flex items-center gap-4 rounded-md bg-pale px-4 py-3">
      <div className="flex-1 min-w-0 wrap-anywhere">
        <h3 className="text-[13px] text-ink-soft">Tracking number</h3>
        <p className="text-lg font-extrabold leading-snug text-brand">{trackingNumber}</p>
        <p className="text-[13px] text-ink-soft">{carrier}</p>
      </div>
      <button type="button" onClick={() => copyText(trackingNumber, 'Tracking number copied')} className={buttonClass}>
        Copy
      </button>
      {onEdit && <button type="button" id="edit-tracking" onClick={onEdit} className={buttonClass}>Edit</button>}
    </section>
  );
};

export default OrderTracking;
