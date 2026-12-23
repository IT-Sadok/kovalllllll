import React, { useState } from 'react';
import type { Product } from '../../types';
import { thumbnailUrl } from '../../utils/images';

const ProductGallery: React.FC<{ product: Product }> = ({ product }) => {
  const [selected, setSelected] = useState(0);
  const images = [...(product.images ?? [])].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary));

  return (
    <div>
      <div className="h-72 sm:h-110 lg:h-auto lg:aspect-square flex items-center justify-center overflow-hidden rounded-lg border border-line bg-white p-2">
        {images[selected] ? (
          <img src={images[selected].url} alt={product.name} id="product-image" className="max-w-full max-h-full object-contain" />
        ) : (
          <span className="text-ink-soft">No photo</span>
        )}
      </div>
      {images.length > 1 && (
        <div className="mt-2 -mx-1 flex gap-2 sm:gap-2.5 overflow-x-auto p-1">
          {images.map((image, index) => (
            <button
              key={image.id}
              type="button"
              id={`product-thumb-${index}`}
              aria-label={`Photo ${index + 1}`}
              aria-pressed={index === selected}
              onClick={() => setSelected(index)}
              className={`w-14 h-14 sm:w-18 sm:h-18 flex-none rounded-md bg-white p-1 cursor-pointer ${
                index === selected ? 'ring-2 ring-brand' : 'ring-1 ring-line hover:ring-field'
              }`}
            >
              <img src={thumbnailUrl(image.url, 150)} alt="" className="w-full h-full object-contain" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProductGallery;
