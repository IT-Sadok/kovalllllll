import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { deleteImage, setPrimaryImage, uploadImage } from '../../api/admin';
import { getErrorMessage } from '../../api/errors';
import type { Image } from '../../types';
import { thumbnailUrl } from '../../utils/images';
import Button from '../ui/Button';
import AddPhotoButton from './AddPhotoButton';

interface ProductPhotosProps {
  productId: string;
  images: Image[];
}

/** Photos of a saved product. Every change here is saved at once, apart from the rest of the form. */
const ProductPhotos: React.FC<ProductPhotosProps> = ({ productId, images }) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = images.find((image) => image.id === selectedId);

  const uploadMutation = useMutation({
    mutationFn: async (files: File[]) => {
      for (const file of files) await uploadImage(file, productId);
    },
    onSuccess: () => toast.success('Photos added'),
    onError: (error: unknown) => toast.error(getErrorMessage(error, 'Failed to add the photo')),
  });

  const mainMutation = useMutation({
    mutationFn: setPrimaryImage,
    onSuccess: () => toast.success('Main photo changed'),
    onError: (error: unknown) => toast.error(getErrorMessage(error, 'Failed to change the main photo')),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteImage,
    onSuccess: () => toast.success('Photo deleted'),
    onError: (error: unknown) => toast.error(getErrorMessage(error, 'Failed to delete the photo')),
  });

  return (
    <section className="mt-5">
      <h3 className="mb-2.5 label-heading text-[17px]">
        Photos <span className="ml-1 text-sm font-normal [font-stretch:100%] text-ink-soft">{images.length}</span>
      </h3>
      <div className="flex flex-wrap gap-2">
        {images.map((image, index) => (
          <button
            key={image.id}
            type="button"
            id={`product-photo-${image.id}`}
            aria-label={image.isPrimary ? `Photo ${index + 1}, main` : `Photo ${index + 1}`}
            aria-pressed={image === selected}
            onClick={() => setSelectedId(image === selected ? null : image.id)}
            className={`relative w-18 h-16 p-1 flex items-center justify-center rounded-md border overflow-hidden cursor-pointer ${
              image === selected ? 'border-brand bg-pale' : 'border-line hover:border-brand'
            }`}
          >
            <img src={thumbnailUrl(image.url, 160)} alt="" className="max-w-full max-h-full object-contain mix-blend-multiply" />
            {image.isPrimary && <span className="absolute left-0 bottom-0 px-1.5 rounded-tr-sm bg-brand text-white text-[11px] font-bold">Main</span>}
          </button>
        ))}
        <AddPhotoButton busy={uploadMutation.isPending} onAdd={(files) => uploadMutation.mutate(files)} />
      </div>
      {selected && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          {!selected.isPrimary && (
            <Button type="button" variant="outline" size="sm" id="product-photo-main" loading={mainMutation.isPending} onClick={() => mainMutation.mutate(selected.id)}>
              Make main
            </Button>
          )}
          <Button type="button" variant="danger" size="sm" id="product-photo-delete" loading={deleteMutation.isPending} onClick={() => deleteMutation.mutate(selected.id)}>
            Delete photo
          </Button>
        </div>
      )}
    </section>
  );
};

export default ProductPhotos;
