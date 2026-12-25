import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getProducts } from '../../api/products';
import type { ComponentType, Product } from '../../types';
import { includesCamera } from '../../utils/componentSpecs';
import { thumbnailUrl } from '../../utils/images';
import { formatMoney } from '../../utils/money';
import { CATEGORY_PLURALS, SLOT_NAMES, inSentence } from '../../utils/specLabel';
import FitBadge from '../catalog/FitBadge';
import SpecLabel from '../catalog/SpecLabel';
import Modal from '../ui/Modal';
import Pagination from '../ui/Pagination';
import Skeleton from '../ui/Skeleton';
import Switch from '../ui/Switch';

const PAGE_SIZE = 8;

interface PartPickerProps {
  slot: ComponentType | null;
  selectedId?: string;
  otherPartIds: string[];
  hasCamera: boolean;
  onPick: (product: Product) => void;
  onClose: () => void;
}

const PartPicker: React.FC<PartPickerProps> = ({ slot, selectedId, otherPartIds, hasCamera, onPick, onClose }) => {
  const [name, setName] = useState('');
  const [page, setPage] = useState(1);
  const [onlyCompatible, setOnlyCompatible] = useState(true);
  const hasOthers = otherPartIds.length > 0;
  const compatibleWith = onlyCompatible && hasOthers ? otherPartIds : undefined;
  const matchWith = !onlyCompatible && hasOthers ? otherPartIds : undefined;

  const { data, isLoading, isError } = useQuery({
    queryKey: ['builder-parts', slot, name, page, compatibleWith, matchWith],
    queryFn: () => getProducts({
      category: slot!, name, page, pageSize: PAGE_SIZE, collapseVariants: true, compatibleWith, matchWith,
      kitsReplaceCamera: slot === 'VideoTransmitter',
      antennaPurpose: slot === 'Antenna' ? 'Video' : undefined,
    }),
    enabled: slot !== null,
    placeholderData: (previous, query) => (query?.queryKey[1] === slot ? previous : undefined),
  });

  const close = () => {
    setName('');
    setPage(1);
    onClose();
  };

  return (
    <Modal isOpen={slot !== null} onClose={close} title={slot ? `Choose ${inSentence(SLOT_NAMES[slot])}` : ''} size="xl" light>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 mb-4">
        <input
          autoFocus
          type="search"
          id="part-picker-search"
          aria-label="Search by name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setPage(1);
          }}
          placeholder="Search by name"
          className="flex-1 min-w-50 h-10 rounded-md border border-field bg-white px-3 text-sm text-ink placeholder:text-ink-soft"
        />
        {hasOthers && (
          <Switch
            id="part-picker-compatible"
            checked={onlyCompatible}
            onChange={(checked) => {
              setOnlyCompatible(checked);
              setPage(1);
            }}
          >
            Only parts that fit
          </Switch>
        )}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto space-y-2 p-1 -m-1">
        {isError && <p role="alert" className="text-sm font-semibold text-alert-ink">Failed to load parts.</p>}
        {isLoading && <Skeleton className="h-18 w-full" count={4} />}
        {slot && data?.items.length === 0 && (
          <p className="text-sm text-ink-soft py-6 text-center">
            {compatibleWith
              ? `No ${inSentence(CATEGORY_PLURALS[slot])} fit the rest of your build. Turn off “Only parts that fit” to see all of them.`
              : 'No parts found.'}
          </p>
        )}
        {data?.items.map((product) => {
          const image = product.images?.find((img) => img.isPrimary) ?? product.images?.[0];
          const group = product.group;
          const stock = group ? group.totalStock : product.stockQuantity;
          return (
            <button
              key={product.id}
              type="button"
              id={`pick-${product.id}`}
              onClick={() => {
                onPick(product);
                close();
              }}
              className={`w-full grid grid-cols-[56px_minmax(0,1fr)_auto] sm:grid-cols-[56px_minmax(0,1fr)_260px_72px] items-center gap-x-3 gap-y-2 p-2 rounded-lg border bg-white text-left transition-colors cursor-pointer ${
                product.id === selectedId ? 'border-brand ring-1 ring-brand' : 'border-line hover:border-brand'
              }`}
            >
              <span className="w-14 h-14 flex items-center justify-center">
                {image && <img src={thumbnailUrl(image.url, 120)} alt="" className="max-w-full max-h-full object-contain" />}
              </span>
              <span className="min-w-0">
                <span className="text-[15px] font-semibold leading-5 line-clamp-2">{group?.name ?? product.name}</span>
                <span className="block text-[13px] text-ink-soft">
                  {[group && `${group.variantCount} variants`, stock === 0 && 'Out of stock'].filter(Boolean).join(', ')}
                </span>
                {hasCamera && includesCamera(product.spec) && (
                  <span className="block text-[13px] font-semibold">Replaces your camera</span>
                )}
                <FitBadge product={product} className="mt-1" />
              </span>
              <span className="max-sm:order-last max-sm:col-span-full min-w-0">
                <SpecLabel spec={product.spec} inline />
              </span>
              <span className="text-right text-[15px] font-bold tabular-nums">
                {group && group.minPrice !== group.maxPrice && <span className="block text-[13px] font-medium text-ink-soft leading-4">from</span>}
                {formatMoney(group ? group.minPrice : product.price)}
              </span>
            </button>
          );
        })}
      </div>

      {data && <Pagination page={page} totalCount={data.totalCount} pageSize={PAGE_SIZE} onPageChange={setPage} />}
    </Modal>
  );
};

export default PartPicker;
