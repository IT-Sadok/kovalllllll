import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useBuilderStore } from '../store/builderStore';
import type { Product } from '../types';
import { CATEGORY_LABELS, toComponentType } from '../utils/componentSpecs';

export const useAddToBuild = (product?: Product) => {
  const buildSlot = product ? toComponentType(product.category) : null;
  const slotPart = useBuilderStore((state) => (buildSlot ? state.parts[buildSlot] : undefined));
  const setBuildPart = useBuilderStore((state) => state.setPart);

  const addToBuild = () => {
    if (!product || !buildSlot) return;
    setBuildPart(buildSlot, product.id);
    const label = CATEGORY_LABELS[buildSlot].toLowerCase();
    toast.success(
      <span>
        {slotPart ? `Replaced the ${label} in your build. ` : `Added to your build as the ${label}. `}
        <Link to="/builder" className="underline text-cyan-400">Open builder</Link>
      </span>,
    );
  };

  return { buildSlot, slotPart, inBuild: !!product && slotPart?.productId === product.id, addToBuild };
};
