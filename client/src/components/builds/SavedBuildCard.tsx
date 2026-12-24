import React from 'react';
import type { ComponentType, SavedBuild } from '../../types';
import { CATEGORY_LABELS } from '../../utils/componentSpecs';
import { formatMoney } from '../../utils/money';
import { inSentence } from '../../utils/specLabel';
import Button from '../ui/Button';
import { TrashIcon } from '../ui/icons';
import BuildRoute from './BuildRoute';

interface SavedBuildCardProps {
  build: SavedBuild;
  inBuilder: boolean;
  addingToCart: boolean;
  onOpen: () => void;
  onAddToCart: () => void;
  onDelete: () => void;
}

const formatDate = (value: string) =>
  new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(value));

const routeSlots = (build: SavedBuild): ComponentType[] => {
  const has = (slot: ComponentType) => build.items.some((item) => item.category === slot);
  const separateBoards = !has('Stack') && (has('FlightController') || has('Esc'));

  return separateBoards
    ? ['Frame', 'Motor', 'FlightController', 'Esc', 'Propeller', 'Battery']
    : ['Frame', 'Motor', 'Stack', 'Propeller', 'Battery'];
};

const SavedBuildCard: React.FC<SavedBuildCardProps> = ({ build, inBuilder, addingToCart, onOpen, onAddToCart, onDelete }) => {
  const slots = routeSlots(build);
  const otherParts = build.items
    .filter((item) => !(slots as string[]).includes(item.category))
    .map((item) => {
      const name = inSentence(CATEGORY_LABELS[item.category]);
      return item.isAvailable ? name : `${name} (no longer sold)`;
    });
  const unavailableCount = build.items.filter((item) => !item.isAvailable).length;

  return (
    <li id={`build-${build.id}`} className="rounded-lg border border-line bg-white p-3.5 sm:px-5 sm:py-4.5">
      <div className="flex justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <h2 className="text-[17px] sm:text-lg font-bold wrap-anywhere">{build.name}</h2>
            {inBuilder && <span className="px-2 py-0.5 rounded bg-fit text-ink text-[13px] font-bold">In the builder now</span>}
          </div>
          <p className="mt-0.5 text-sm text-ink-soft">
            {build.items.length} {build.items.length === 1 ? 'part' : 'parts'}, updated {formatDate(build.updatedAt)}
          </p>
        </div>
        <p className="text-lg sm:text-xl font-extrabold tabular-nums">{formatMoney(build.totalPrice)}</p>
      </div>

      <BuildRoute slots={slots} items={build.items} />

      {otherParts.length > 0 && (
        <p className="mt-3.5 text-sm text-ink-soft"><span className="font-bold text-ink">Also:</span> {otherParts.join(', ')}</p>
      )}
      {unavailableCount > 0 && (
        <p className="mt-3.5 px-3 py-2 rounded-md bg-alert/10 text-sm text-alert-ink">
          {unavailableCount === 1 ? '1 part is' : `${unavailableCount} parts are`} no longer sold and left out of the total.
        </p>
      )}

      <div className="mt-4 flex items-center gap-1.5 sm:gap-2.5">
        <Button onClick={onOpen} id={`build-open-${build.id}`} className="max-sm:px-3! max-[359px]:px-1.5! max-[359px]:text-[13px]! whitespace-nowrap">Open in builder</Button>
        <Button
          variant="outline"
          disabled={unavailableCount === build.items.length || addingToCart}
          onClick={onAddToCart}
          id={`build-cart-${build.id}`}
          className="max-sm:px-3! max-[359px]:px-1.5! max-[359px]:text-[13px]! whitespace-nowrap"
        >
          Add to cart
        </Button>
        <button
          type="button"
          onClick={onDelete}
          id={`build-delete-${build.id}`}
          aria-label={`Delete ${build.name}`}
          className="ml-auto h-10 min-w-10 px-2 flex items-center justify-center gap-1.5 rounded-md text-sm font-semibold text-alert-ink hover:bg-alert/10 cursor-pointer"
        >
          <TrashIcon className="w-5 h-5 sm:w-4.5 sm:h-4.5" />
          <span className="max-sm:hidden">Delete</span>
        </button>
      </div>
    </li>
  );
};

export default SavedBuildCard;
