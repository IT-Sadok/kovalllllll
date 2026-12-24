import React from 'react';
import type { ShippingDetails } from '../../types';
import { getShippingValue, parseShippingDetails } from '../../utils/shippingDetails';

const DeliveryAddress: React.FC<{ shippingDetails: string }> = ({ shippingDetails }) => {
  const shipping = parseShippingDetails(shippingDetails);
  if (!shipping) return null;

  const value = (key: keyof ShippingDetails) => {
    const text = getShippingValue(shipping, key);
    return text === 'N/A' ? '' : text;
  };
  const cityLine = [value('city'), value('state'), value('postalCode')].filter(Boolean).join(', ');

  return (
    <section className="rounded-md bg-page p-4 text-sm leading-relaxed wrap-anywhere">
      <h3 className="mb-1 text-[15px] font-bold">Delivery address</h3>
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
