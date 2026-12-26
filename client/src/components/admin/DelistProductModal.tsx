import React from 'react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { adminDeleteProduct } from '../../api/admin';
import { getErrorMessage } from '../../api/errors';
import type { Product } from '../../types';
import Button from '../ui/Button';
import Modal from '../ui/Modal';

interface DelistProductModalProps {
  product: Product;
  onClose: () => void;
  onDelisted: () => void;
}

const DelistProductModal: React.FC<DelistProductModalProps> = ({ product, onClose, onDelisted }) => {
  const mutation = useMutation({
    mutationFn: () => adminDeleteProduct(product.id),
    onSuccess: () => {
      toast.success('Product delisted');
      onDelisted();
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, 'Failed to delist the product')),
  });

  return (
    <Modal isOpen onClose={onClose} title="Delist this product?" light>
      <p className="mb-5 text-[15px] text-ink-soft">
        <b className="text-ink">{product.name}</b> will disappear from the catalog and from every cart. Past orders keep it.
        You can bring it back from the Delisted tab.
      </p>
      <div className="flex flex-wrap gap-3">
        <Button variant="danger" id="product-delist-confirm" loading={mutation.isPending} onClick={() => mutation.mutate()}>Delist</Button>
        <Button variant="outline" id="product-delist-keep" onClick={onClose}>Cancel</Button>
      </div>
    </Modal>
  );
};

export default DelistProductModal;
