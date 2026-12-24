import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import ToastMessage from '../components/ui/ToastMessage';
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
    toast.success(
      <ToastMessage
        title={slotPart ? 'Replaced in your build' : 'Added to your build'}
        detail={CATEGORY_LABELS[buildSlot]}
        action={<Link to="/builder">Open builder</Link>}
      />,
      { duration: 4000 },
    );
  };

  return { buildSlot, slotPart, inBuild: !!product && slotPart?.productId === product.id, addToBuild };
};
