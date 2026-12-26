import React from 'react';
import { LOW_STOCK_MAXIMUM } from '../../utils/stock';

const getColors = (quantity: number) => {
  if (quantity <= 0) return 'bg-alert-pale text-alert-ink';
  if (quantity <= LOW_STOCK_MAXIMUM) return 'bg-fit text-ink';
  return 'text-brand';
};

/** Parts that are free to sell. Red means none, yellow means few. */
const FreeStock: React.FC<{ quantity: number }> = ({ quantity }) => (
  <span className={`label-number justify-self-center min-w-11 px-2 py-0.75 rounded text-center text-xl tabular-nums ${getColors(quantity)}`}>
    {quantity}
  </span>
);

export default FreeStock;
