import React from 'react';
import { Link } from 'react-router-dom';
import { useStockEdit } from '../../hooks/useStockEdit';
import type { WarehouseItem } from '../../types';
import { thumbnailUrl } from '../../utils/images';
import { formatChange } from '../../utils/stock';
import Button from '../ui/Button';
import { ChevronDownIcon } from '../ui/icons';
import QuantityStepper from './QuantityStepper';
import StockHistory from './StockHistory';
import StockReasonPicker from './StockReasonPicker';

interface StockItemViewProps {
  item: WarehouseItem;
  onBack: () => void;
}

/** One product with its history. Below the xl width the quantity is edited here, on wide screens in the list. */
const StockItemView: React.FC<StockItemViewProps> = ({ item, onBack }) => {
  const edit = useStockEdit(item);

  return (
    <div className="flex-1 min-h-0 overflow-y-auto">
      <header className="flex items-center gap-3 px-4 xl:px-4.5 py-3 border-b border-line">
        <button type="button" onClick={onBack} aria-label="Back to stock" className="xl:hidden -ml-2 p-2 text-brand cursor-pointer">
          <ChevronDownIcon className="w-5 h-5 rotate-90" />
        </button>
        <div className="w-11.5 h-11.5 shrink-0 flex items-center justify-center">
          {item.productImageUrl && (
            <img src={thumbnailUrl(item.productImageUrl, 120)} alt="" className="max-w-full max-h-full object-contain" />
          )}
        </div>
        <div className="min-w-0">
          <h2 className="text-[15px] leading-tight font-bold wrap-anywhere">{item.productName}</h2>
          <Link to={`/products/${item.productId}`} className="text-sm font-semibold text-brand hover:underline">Open product</Link>
        </div>
      </header>

      <div className="xl:hidden px-4 py-4 grid gap-3 bg-pale">
        <div className="flex items-center justify-between gap-3">
          On the shelf
          <QuantityStepper
            large
            id="stock-item-quantity"
            label="On the shelf"
            value={edit.value}
            onChange={edit.setValue}
            onEnter={edit.save}
            onEscape={edit.cancel}
            min={item.inOrders}
            changed={edit.change !== 0}
          />
        </div>
        <p className="flex justify-between gap-3">
          In orders <b className="w-37 text-center text-lg tabular-nums">{item.inOrders}</b>
        </p>
        <p className="flex justify-between gap-3">
          Free to sell <b className="w-37 text-center text-lg tabular-nums">{Math.max(0, edit.freeAfter)}</b>
        </p>
        {edit.tooFew && (
          <p className="text-sm font-medium text-alert-ink">{item.inOrders} pcs are in orders, so at least that many must stay.</p>
        )}
        {edit.change !== 0 && (
          <>
            {!edit.tooFew && (
              <StockReasonPicker id="stock-item-reason" reasons={edit.reasons} value={edit.reason} onChange={edit.setReason} />
            )}
            <div className="grid grid-cols-2 gap-2.5">
              <Button variant="fit" id="stock-item-save" disabled={!edit.canSave} loading={edit.isSaving} onClick={edit.save}>
                Save {formatChange(edit.change)}
              </Button>
              <Button variant="outline" id="stock-item-cancel" onClick={edit.cancel}>Cancel</Button>
            </div>
          </>
        )}
      </div>

      <StockHistory itemId={item.id} />
    </div>
  );
};

export default StockItemView;
