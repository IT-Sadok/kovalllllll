import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { changeStock } from '../../api/admin';
import { getErrorMessage } from '../../api/errors';
import type { AdminStockReason } from '../../types';
import { REASONS_TO_ADD } from '../../utils/stock';
import Button from '../ui/Button';
import QuantityStepper from './QuantityStepper';
import StockReasonPicker from './StockReasonPicker';

interface BulkStockBarProps {
  itemIds: string[];
  onClear: () => void;
}

const BulkStockBar: React.FC<BulkStockBarProps> = ({ itemIds, onClear }) => {
  const [value, setValue] = useState('10');
  const [reason, setReason] = useState<AdminStockReason>(REASONS_TO_ADD[0]);
  const quantity = Number(value);

  const mutation = useMutation({
    mutationFn: () => changeStock(itemIds, quantity, reason),
    onSuccess: () => {
      toast.success(`Added ${quantity} pcs to ${itemIds.length} ${itemIds.length === 1 ? 'product' : 'products'}`);
      onClear();
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, 'Failed to add stock')),
  });

  const canSave = quantity > 0 && !mutation.isPending;
  const handleSave = () => {
    if (canSave) mutation.mutate();
  };

  return (
    <div className="max-xl:hidden px-4.5 py-3 flex flex-wrap items-center gap-3 border-t-2 border-brand text-sm">
      <b className="mr-auto text-[15px]">{itemIds.length} selected</b>
      <span className="text-ink-soft">Add to each</span>
      <QuantityStepper id="stock-bulk-quantity" label="Add to each" value={value} onChange={setValue} onEnter={handleSave} min={1} />
      <StockReasonPicker id="stock-bulk-reason" reasons={REASONS_TO_ADD} value={reason} onChange={setReason} />
      <Button variant="fit" size="sm" id="stock-bulk-save" disabled={!canSave} loading={mutation.isPending} onClick={handleSave}>
        Add stock
      </Button>
      <button type="button" id="stock-bulk-clear" onClick={onClear} className="font-semibold text-brand hover:underline cursor-pointer">Clear</button>
    </div>
  );
};

export default BulkStockBar;
