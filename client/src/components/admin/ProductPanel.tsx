import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { adminUpdateProduct, getProductForEdit } from '../../api/admin';
import { getErrorMessage } from '../../api/errors';
import type { UpdateProductRequest } from '../../types';
import { primaryImage, thumbnailUrl } from '../../utils/images';
import {
  countChanges, findErrors, needsThrust, needsWeight, toForm, toUpdateRequest,
  type FormErrors, type ProductForm,
} from '../../utils/productForm';
import Button from '../ui/Button';
import Skeleton from '../ui/Skeleton';
import DelistProductModal from './DelistProductModal';
import ProductFormFields from './ProductFormFields';
import ProductPanelLayout from './ProductPanelLayout';
import ProductPhotos from './ProductPhotos';

const LINK_CLASS = 'text-sm font-semibold text-brand hover:underline';

const missingDataNote = (form: ProductForm): { title: string; effect: string } | null => {
  const noWeight = needsWeight(form);
  const noThrust = needsThrust(form);

  if (noWeight && noThrust) {
    return {
      title: 'Weight and max thrust are missing.',
      effect: "The builder can't count this motor in the take-off weight or show thrust to weight.",
    };
  }
  if (noWeight) return { title: 'Weight is missing.', effect: "The builder can't count this part in the take-off weight." };
  if (noThrust) return { title: 'Max thrust is missing.', effect: "The builder can't show thrust to weight with this motor." };
  return null;
};

interface ProductPanelProps {
  productId: string;
  draft?: ProductForm;
  onDraftChange: (draft?: ProductForm) => void;
  onBack: () => void;
  onDelisted: () => void;
}

/** One product with everything that can be edited. The draft lives in the page, which asks before losing it. */
const ProductPanel: React.FC<ProductPanelProps> = ({ productId, draft, onDraftChange, onBack, onDelisted }) => {
  const queryClient = useQueryClient();
  const queryKey = ['admin', 'products', 'edit', productId];
  const [errors, setErrors] = useState<FormErrors>({});
  const [delisting, setDelisting] = useState(false);

  const { data, isError } = useQuery({ queryKey, queryFn: () => getProductForEdit(productId) });

  const mutation = useMutation({
    mutationFn: (request: UpdateProductRequest) => adminUpdateProduct(productId, request),
    onSuccess: async () => {
      // The draft goes only after the new values are here, so the old ones never flash in the form.
      await queryClient.invalidateQueries({ queryKey });
      onDraftChange(undefined);
      toast.success('Product saved');
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, 'Failed to save the product')),
  });

  if (!data) {
    return (
      <ProductPanelLayout title={isError ? 'Product not found' : 'Loading'} onBack={onBack}>
        {isError
          ? <p className="text-ink-soft">It may have been delisted. Look for it in the Delisted tab.</p>
          : <div className="space-y-4"><Skeleton className="h-14 w-full" count={5} /></div>}
      </ProductPanelLayout>
    );
  }

  const { product, importedValues } = data;
  const saved = toForm(product);
  const form = draft ?? saved;
  const changes = countChanges(form, saved);
  const note = missingDataNote(form);
  const image = primaryImage(product);

  const handleChange = (next: ProductForm) => {
    setErrors({});
    onDraftChange(countChanges(next, saved) > 0 ? next : undefined);
  };

  const handleCancel = () => {
    setErrors({});
    onDraftChange(undefined);
  };

  const handleSave = () => {
    const found = findErrors(form);
    setErrors(found);
    if (Object.keys(found).length === 0) mutation.mutate(toUpdateRequest(form, saved));
  };

  return (
    <ProductPanelLayout
      title={product.name}
      imageUrl={image && thumbnailUrl(image.url, 160)}
      onBack={onBack}
      details={
        <p className="mt-0.5 flex flex-wrap gap-x-4">
          <Link to={`/products/${product.id}`} className={LINK_CLASS}>View in shop</Link>
          <Link to={`/admin/stock?level=all&search=${encodeURIComponent(product.name)}`} className={LINK_CLASS}>
            Stock: {product.stockQuantity}
          </Link>
          {product.sourceUrl && (
            <a href={product.sourceUrl} target="_blank" rel="noreferrer" className={LINK_CLASS}>RaceDayQuads</a>
          )}
        </p>
      }
      footer={
        <>
          <button type="button" id="product-delist" onClick={() => setDelisting(true)} className="mr-auto py-2 text-[15px] font-semibold text-alert-ink hover:underline cursor-pointer">
            Delist
          </button>
          {changes > 0 && (
            <>
              <span className="text-sm text-ink-soft">{changes} unsaved {changes === 1 ? 'change' : 'changes'}</span>
              <Button variant="outline" id="product-cancel" disabled={mutation.isPending} onClick={handleCancel}>Cancel</Button>
            </>
          )}
          <Button variant="fit" id="product-save" disabled={changes === 0} loading={mutation.isPending} onClick={handleSave}>Save</Button>
        </>
      }
    >
      {note && (
        <p className="mb-4 px-3.5 py-2.5 rounded-md bg-pale text-sm">
          <b>{note.title}</b> {note.effect}
        </p>
      )}
      <fieldset disabled={mutation.isPending} className="min-w-0">
        <ProductFormFields
          form={form}
          savedSpec={saved.spec}
          importedValues={importedValues}
          errors={errors}
          onChange={handleChange}
          photos={<ProductPhotos productId={product.id} images={product.images ?? []} />}
        />
      </fieldset>
      {delisting && <DelistProductModal product={product} onClose={() => setDelisting(false)} onDelisted={onDelisted} />}
    </ProductPanelLayout>
  );
};

export default ProductPanel;
