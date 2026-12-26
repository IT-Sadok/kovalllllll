import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { changeStock } from '../api/admin';
import { getErrorMessage } from '../api/errors';
import type { AdminStockReason, WarehouseItem } from '../types';
import { countOnShelf, formatChange, REASONS_TO_ADD, REASONS_TO_REMOVE } from '../utils/stock';

interface Draft {
  value: string;
  /** The shelf count the admin saw when they started. An order sent meanwhile must not change the difference. */
  startedFrom: number;
}

/** Edits how many parts of one item are on the shelf. */
export const useStockEdit = (item: WarehouseItem) => {
  const [draft, setDraft] = useState<Draft>();
  const [pickedReason, setPickedReason] = useState<AdminStockReason>();

  const onShelf = countOnShelf(item);
  const isEmpty = draft?.value === '';
  const change = draft && !isEmpty ? Number(draft.value) - draft.startedFrom : 0;
  const freeAfter = item.quantity + change;
  const reasons = change > 0 ? REASONS_TO_ADD : REASONS_TO_REMOVE;
  const reason = pickedReason && reasons.includes(pickedReason) ? pickedReason : reasons[0];

  const cancel = () => {
    setDraft(undefined);
    setPickedReason(undefined);
  };

  const mutation = useMutation({
    mutationFn: () => changeStock([item.id], change, reason),
    onSuccess: () => {
      toast.success(`${item.productName}: ${formatChange(change)} pcs`);
      cancel();
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, 'Failed to change the stock')),
  });

  const canSave = change !== 0 && freeAfter >= 0 && !mutation.isPending;

  return {
    value: draft?.value ?? String(onShelf),
    setValue: (value: string) => setDraft({ value, startedFrom: draft?.startedFrom ?? onShelf }),
    change,
    freeAfter,
    tooFew: freeAfter < 0,
    reasons,
    reason,
    setReason: setPickedReason,
    canSave,
    isSaving: mutation.isPending,
    save: () => {
      if (canSave) mutation.mutate();
    },
    cancel,
  };
};
