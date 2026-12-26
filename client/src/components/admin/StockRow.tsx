import React from 'react';
import { useStockEdit } from '../../hooks/useStockEdit';
import type { WarehouseItem } from '../../types';
import { thumbnailUrl } from '../../utils/images';
import { countOnShelf, formatChange } from '../../utils/stock';
import Button from '../ui/Button';
import FreeStock from './FreeStock';
import QuantityStepper from './QuantityStepper';
import StockReasonPicker from './StockReasonPicker';

export const STOCK_GRID = 'grid grid-cols-[46px_minmax(0,1fr)_50px] xl:grid-cols-[18px_46px_minmax(0,1fr)_112px_66px_80px] gap-x-3.5 items-center';

interface StockRowProps {
  item: WarehouseItem;
  shown: boolean;
  checked: boolean;
  onCheck: (checked: boolean) => void;
  onOpen: () => void;
}

const StockRow: React.FC<StockRowProps> = ({ item, shown, checked, onCheck, onOpen }) => {
  const edit = useStockEdit(item);

  const handleChange = (value: string) => {
    edit.setValue(value);
    if (!shown) onOpen();
  };

  return (
    <li className={`relative px-4 xl:px-4.5 py-2.5 ${shown ? 'xl:bg-pale' : 'hover:bg-page'}`}>
      <div className={STOCK_GRID}>
        <input
          type="checkbox"
          id={`stock-check-${item.id}`}
          aria-label={`Select ${item.productName}`}
          checked={checked}
          onChange={(event) => onCheck(event.target.checked)}
          className="relative z-1 max-xl:hidden w-4.5 h-4.5 accent-brand cursor-pointer"
        />
        <div className="w-11.5 h-11.5 flex items-center justify-center">
          {item.productImageUrl && (
            <img src={thumbnailUrl(item.productImageUrl, 120)} alt="" loading="lazy" className="max-w-full max-h-full object-contain mix-blend-multiply" />
          )}
        </div>
        <div className="min-w-0">
          <button
            type="button"
            id={`stock-item-${item.id}`}
            aria-current={shown}
            onClick={onOpen}
            className="text-left text-[15px] leading-tight font-semibold wrap-anywhere cursor-pointer after:absolute after:inset-0 focus-visible:outline-none! focus-visible:after:outline-3 focus-visible:after:outline-brand focus-visible:after:-outline-offset-3"
          >
            {item.productName}
          </button>
          <p className="xl:hidden mt-0.5 text-[13px] text-ink-soft">
            {countOnShelf(item)} on the shelf{item.inOrders > 0 && `, ${item.inOrders} in orders`}
          </p>
        </div>
        <div className="relative z-1 max-xl:hidden">
          <QuantityStepper
            id={`stock-quantity-${item.id}`}
            label={`${item.productName} on the shelf`}
            value={edit.value}
            onChange={handleChange}
            onEnter={edit.save}
            onEscape={edit.cancel}
            min={item.inOrders}
            changed={edit.change !== 0}
          />
        </div>
        <span className="max-xl:hidden text-center text-ink-soft tabular-nums">{item.inOrders || '–'}</span>
        <FreeStock quantity={Math.max(0, edit.freeAfter)} />
      </div>

      {edit.change !== 0 && (
        <div className="relative z-1 max-xl:hidden mt-2 pl-19.5 flex flex-wrap items-center gap-3">
          <span className="min-w-8.5 text-[17px] font-extrabold text-brand tabular-nums">{formatChange(edit.change)}</span>
          {edit.tooFew ? (
            <p className="text-sm font-medium text-alert-ink">{item.inOrders} pcs are in orders, so at least that many must stay.</p>
          ) : (
            <>
              <StockReasonPicker
                id={`stock-reason-${item.id}`}
                reasons={edit.reasons}
                value={edit.reason}
                onChange={edit.setReason}
              />
              <Button size="sm" id={`stock-save-${item.id}`} loading={edit.isSaving} onClick={edit.save}>Save</Button>
            </>
          )}
          <button type="button" id={`stock-cancel-${item.id}`} onClick={edit.cancel} className="text-sm font-semibold text-brand hover:underline cursor-pointer">
            Cancel
          </button>
        </div>
      )}
    </li>
  );
};

export default StockRow;
