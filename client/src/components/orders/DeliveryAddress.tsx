import React from 'react';
import type { ShippingDetails } from '../../types';
import { copyText } from '../../utils/copyText';
import { getShippingValue, parseShippingDetails } from '../../utils/shippingDetails';

interface DeliveryAddressProps {
  shippingDetails: string;
  copyable?: boolean;
}

const DeliveryAddress: React.FC<DeliveryAddressProps> = ({ shippingDetails, copyable = false }) => {
  const shipping = parseShippingDetails(shippingDetails);
  if (!shipping) return null;

  const value = (key: keyof ShippingDetails) => {
    const text = getShippingValue(shipping, key);
    return text === 'N/A' ? '' : text;
  };
  const cityLine = [value('city'), value('state'), value('postalCode')].filter(Boolean).join(', ');

  const copy = () => {
    const lines = [
      value('fullName'), value('addressLine1'), value('addressLine2'), cityLine, value('country'), value('phoneNumber'),
    ];
    return copyText(lines.filter(Boolean).join('\n'), 'Address copied');
  };

  return (
    <section className="rounded-md bg-page p-4 text-sm leading-relaxed wrap-anywhere">
      <div className="mb-1 flex items-baseline justify-between gap-3">
        <h3 className="text-[15px] font-bold">Delivery address</h3>
        {copyable && (
          <button type="button" id="copy-address" onClick={copy} className="font-semibold text-brand hover:underline cursor-pointer">
            Copy
          </button>
        )}
      </div>
      <p className="font-semibold">{value('fullName')}</p>
      <p>{value('addressLine1')}</p>
      <p>{value('addressLine2')}</p>
      <p>{cityLine}</p>
      <p>{value('country')}</p>
      <p className="mt-1.5">{value('phoneNumber')}</p>
    </section>
  );
};

export default DeliveryAddress;
