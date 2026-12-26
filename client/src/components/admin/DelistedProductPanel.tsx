import React from 'react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { adminRestoreProduct } from '../../api/admin';
import { getErrorMessage } from '../../api/errors';
import type { Product } from '../../types';
import { primaryImage, thumbnailUrl } from '../../utils/images';
import Button from '../ui/Button';
import ProductPanelLayout from './ProductPanelLayout';

interface DelistedProductPanelProps {
  product: Product;
  onBack: () => void;
  onRestored: () => void;
}

const DelistedProductPanel: React.FC<DelistedProductPanelProps> = ({ product, onBack, onRestored }) => {
  const image = primaryImage(product);
  const mutation = useMutation({
    mutationFn: () => adminRestoreProduct(product.id),
    onSuccess: () => {
      toast.success('Product restored');
      onRestored();
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, 'Failed to restore the product')),
  });

  return (
    <ProductPanelLayout title={product.name} imageUrl={image && thumbnailUrl(image.url, 160)} onBack={onBack}>
      <p className="mb-4 text-ink-soft">{"Customers can't see this product. Its stock is kept. Restore it to sell it or change it."}</p>
      <Button variant="fit" id="product-restore" loading={mutation.isPending} onClick={() => mutation.mutate()}>Restore</Button>
    </ProductPanelLayout>
  );
};

export default DelistedProductPanel;
