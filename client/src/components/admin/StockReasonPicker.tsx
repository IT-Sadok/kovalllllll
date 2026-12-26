import React from 'react';
import type { AdminStockReason } from '../../types';
import { STOCK_REASON_LABELS } from '../../utils/stock';

interface StockReasonPickerProps {
  id: string;
  reasons: AdminStockReason[];
  value: AdminStockReason;
  onChange: (reason: AdminStockReason) => void;
}

const StockReasonPicker: React.FC<StockReasonPickerProps> = ({ id, reasons, value, onChange }) => (
  <div role="group" aria-label="Reason" className="flex rounded-md border border-field bg-white overflow-hidden divide-x divide-line">
    {reasons.map((reason) => (
      <button
        key={reason}
        type="button"
        id={`${id}-${reason}`}
        aria-pressed={reason === value}
        onClick={() => onChange(reason)}
        className={`flex-1 px-3 py-1.75 text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer focus-visible:-outline-offset-3! ${
          reason === value ? 'bg-brand text-white' : 'text-ink-soft hover:text-ink hover:bg-pale'
        }`}
      >
        {STOCK_REASON_LABELS[reason]}
      </button>
    ))}
  </div>
);

export default StockReasonPicker;
