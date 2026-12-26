import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { adminCreateProduct, uploadImage } from '../../api/admin';
import { getErrorMessage } from '../../api/errors';
import { EMPTY_FORM, countChanges, findErrors, toCreateRequest, type FormErrors, type ProductForm } from '../../utils/productForm';
import Button from '../ui/Button';
import AddPhotoButton from './AddPhotoButton';
import ProductFormFields from './ProductFormFields';
import ProductPanelLayout from './ProductPanelLayout';

interface NewProductPanelProps {
  draft?: ProductForm;
  onDraftChange: (draft?: ProductForm) => void;
  onCreated: (productId: string) => void;
  onClose: () => void;
}

const NewProductPanel: React.FC<NewProductPanelProps> = ({ draft, onDraftChange, onCreated, onClose }) => {
  const [photos, setPhotos] = useState<File[]>([]);
  const [errors, setErrors] = useState<FormErrors>({});
  const form = draft ?? EMPTY_FORM;

  const mutation = useMutation({
    mutationFn: async () => {
      const product = await adminCreateProduct(toCreateRequest(form));
      try {
        for (const photo of photos) await uploadImage(photo, product.id);
      } catch (error) {
        // The product exists by now, so a failed photo must not look like a failed product.
        toast.error(getErrorMessage(error, 'The product was added, but not all of its photos'));
      }
      return product;
    },
    onSuccess: (product) => {
      toast.success('Product added');
      onCreated(product.id);
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, 'Failed to add the product')),
  });

  const handleChange = (next: ProductForm) => {
    setErrors({});
    onDraftChange(countChanges(next, EMPTY_FORM) > 0 ? next : undefined);
  };

  const handleSave = () => {
    const found = findErrors(form);
    setErrors(found);
    if (Object.keys(found).length === 0) mutation.mutate();
  };

  return (
    <ProductPanelLayout
      title="New product"
      onBack={onClose}
      footer={
        <>
          <Button variant="outline" id="product-new-cancel" className="ml-auto" disabled={mutation.isPending} onClick={onClose}>Cancel</Button>
          <Button variant="fit" id="product-new-save" loading={mutation.isPending} onClick={handleSave}>Add product</Button>
        </>
      }
    >
      <fieldset disabled={mutation.isPending} className="min-w-0">
        <ProductFormFields
          form={form}
          errors={errors}
          onChange={handleChange}
          photos={
            <section className="mt-5">
              <h3 className="mb-2.5 label-heading text-[17px]">Photos</h3>
              <div className="flex flex-wrap items-center gap-3">
                <AddPhotoButton onAdd={(files) => setPhotos([...photos, ...files])} />
                {photos.length > 0 && (
                  <p className="min-w-0 text-sm wrap-anywhere">
                    {photos.map((photo) => photo.name).join(', ')}{' '}
                    <button type="button" id="product-new-photos-clear" onClick={() => setPhotos([])} className="font-semibold text-brand hover:underline cursor-pointer">
                      Clear
                    </button>
                  </p>
                )}
              </div>
            </section>
          }
        />
      </fieldset>
    </ProductPanelLayout>
  );
};

export default NewProductPanel;
