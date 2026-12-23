import React from 'react';
import { Link } from 'react-router-dom';
import type { BuildIssue, LinkState, StationState } from '../../hooks/useBuild';
import type { BuildItem, ComponentType, Product } from '../../types';
import { thumbnailUrl } from '../../utils/images';
import { LINK_CLASS } from '../../utils/linkClass';
import { formatMoney } from '../../utils/money';
import { SLOT_NAMES, inSentence } from '../../utils/specLabel';
import SpecLabel from '../catalog/SpecLabel';
import Button from '../ui/Button';
import Skeleton from '../ui/Skeleton';
import QuantityInput from './QuantityInput';
import StationMark from './StationMark';

interface PartSlotProps {
  slot: ComponentType;
  hint: string;
  part?: BuildItem;
  product?: Product;
  unavailable: boolean;
  state: StationState;
  nextLink?: LinkState;
  isNext: boolean;
  quantityEditable: boolean;
  warnings: BuildIssue[];
  alternative?: { label: string; onClick: () => void };
  children?: React.ReactNode;
  onChoose: () => void;
  onSelectVariant: (productId: string) => void;
  onQuantityChange: (quantity: number) => void;
  onRemove: () => void;
}

const linkButton = 'text-sm font-semibold text-brand hover:underline cursor-pointer';

const PartSlot: React.FC<PartSlotProps> = ({
  slot, hint, part, product, unavailable, state, nextLink, isNext, quantityEditable, warnings, alternative, children,
  onChoose, onSelectVariant, onQuantityChange, onRemove,
}) => {
  const name = SLOT_NAMES[slot];
  const variants = product?.group?.variants ?? [];
  const image = product?.images?.find((img) => img.isPrimary) ?? product?.images?.[0];

  return (
    <li id={`slot-${slot}`} className="relative pl-10 sm:pl-14">
      {nextLink && <span aria-hidden="true" className={`absolute left-[9.5px] sm:left-[17.5px] top-9 -bottom-12 w-[7px] ${LINK_CLASS[nextLink]}`} />}
      <StationMark state={state} className="absolute left-0 sm:left-2 top-[23px] z-10 ring-3 ring-page" />

      <div className="rounded-lg border border-line bg-white overflow-hidden">
        {!part ? (
          <div className="min-h-18 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4.5 py-3">
            <div>
              <h2 className="text-base font-semibold">{name}</h2>
              <p className="text-sm text-ink-soft">{hint}</p>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {alternative && <button type="button" onClick={alternative.onClick} className={linkButton}>{alternative.label}</button>}
              <Button size="sm" variant={isNext ? 'primary' : 'outline'} onClick={onChoose} id={`slot-choose-${slot}`}>
                Choose {inSentence(name)}
              </Button>
            </div>
          </div>
        ) : (
          <div className="min-h-18 grid grid-cols-[56px_minmax(0,1fr)_auto] lg:grid-cols-[56px_minmax(0,1fr)_minmax(0,340px)_88px_64px] items-center gap-x-4 gap-y-2.5 px-4.5 py-2">
            <div className="w-14 h-14 flex items-center justify-center">
              {image && <img src={thumbnailUrl(image.url, 120)} alt="" className="max-w-full max-h-full object-contain" />}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[13px] text-ink-soft">
                <h2>{name}</h2>
                {quantityEditable && (
                  <QuantityInput
                    id={`slot-quantity-${slot}`}
                    label={`${name} quantity`}
                    value={part.quantity}
                    onChange={onQuantityChange}
                  />
                )}
                {product?.stockQuantity === 0 && <span className="font-semibold text-alert-ink">Out of stock</span>}
              </div>
              {product ? (
                <Link to={`/products/${product.id}`} title={product.name} className="block text-[15px] font-semibold leading-5 max-sm:line-clamp-2 sm:truncate hover:text-brand">
                  {product.group?.name ?? product.name}
                </Link>
              ) : unavailable ? (
                <p className="text-sm font-semibold text-alert-ink">No longer available. Choose another one.</p>
              ) : (
                <Skeleton className="h-5 w-40" />
              )}
              {variants.length > 1 && (
                <select
                  id={`slot-variant-${slot}`}
                  aria-label={`${name} variant`}
                  value={product!.id}
                  onChange={(e) => onSelectVariant(e.target.value)}
                  className="mt-1 max-w-full h-7 rounded border border-field bg-white px-1.5 text-[13px] text-ink cursor-pointer"
                >
                  {variants.map((variant) => (
                    <option key={variant.id} value={variant.id}>
                      {variant.variantName ?? 'Default'}, {formatMoney(variant.price)}
                      {variant.stockQuantity === 0 ? ' (out of stock)' : ''}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div className="max-lg:order-last max-lg:col-span-full">{product && <SpecLabel spec={product.spec} inline />}</div>
            <p className="max-lg:hidden text-right text-base font-bold tabular-nums">{product && formatMoney(product.price * part.quantity)}</p>
            <div className="flex flex-col items-end gap-1">
              <p className="lg:hidden text-base font-bold tabular-nums">{product && formatMoney(product.price * part.quantity)}</p>
              <button type="button" onClick={onChoose} id={`slot-choose-${slot}`} aria-label={`Change ${inSentence(name)}`} className={linkButton}>Change</button>
              <button type="button" onClick={onRemove} id={`slot-remove-${slot}`} aria-label={`Remove ${inSentence(name)}`} className="text-[13px] text-ink-soft hover:text-alert-ink hover:underline cursor-pointer">
                Remove
              </button>
            </div>
          </div>
        )}
        {children}
        {warnings.map((warning) => (
          <p key={`${warning.code}-${warning.otherSlot}`} className="border-t border-line px-4.5 py-2.5 text-sm">
            <span className="font-semibold">Check this:</span> {warning.message}
          </p>
        ))}
      </div>
    </li>
  );
};

export default PartSlot;
