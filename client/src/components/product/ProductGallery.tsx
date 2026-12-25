import React, { useRef, useState } from 'react';
import type { Product } from '../../types';
import { thumbnailUrl } from '../../utils/images';
import { ChevronDownIcon } from '../ui/icons';

const SWIPE_DISTANCE = 50;
const ARROW_CLASS = 'absolute top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center rounded-md border border-field bg-white text-brand cursor-pointer hover:border-brand hover:bg-pale disabled:border-line disabled:bg-white disabled:text-field disabled:cursor-not-allowed max-sm:hidden';

const ProductGallery: React.FC<{ product: Product }> = ({ product }) => {
  const [selected, setSelected] = useState(0);
  const [dragStart, setDragStart] = useState<number | null>(null);
  const [dragOffset, setDragOffset] = useState(0);
  const thumbsRef = useRef<HTMLDivElement>(null);
  const images = [...(product.images ?? [])].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary));
  const isFirst = selected === 0;
  const isLast = selected === images.length - 1;
  const isDragging = dragStart !== null;

  const show = (index: number) => {
    setSelected(index);
    const thumbs = thumbsRef.current;
    const thumb = thumbs?.children[index] as HTMLElement | undefined;
    if (thumbs && thumb) {
      thumbs.scrollTo({ left: thumb.offsetLeft - (thumbs.clientWidth - thumb.clientWidth) / 2, behavior: 'smooth' });
    }
  };

  const startDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (images.length < 2 || event.button !== 0 || !event.isPrimary) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragStart(event.clientX);
  };

  const moveDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragStart !== null) setDragOffset(event.clientX - dragStart);
  };

  const cancelDrag = () => {
    setDragStart(null);
    setDragOffset(0);
  };

  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragStart === null) return;
    const distance = event.clientX - dragStart;
    if (distance <= -SWIPE_DISTANCE && !isLast) show(selected + 1);
    if (distance >= SWIPE_DISTANCE && !isFirst) show(selected - 1);
    cancelDrag();
  };

  return (
    <div>
      <div className="relative h-72 sm:h-110 lg:h-auto lg:aspect-square overflow-hidden rounded-lg border border-line bg-white">
        {images.length === 0 && (
          <span className="absolute inset-0 flex items-center justify-center text-ink-soft">No photo</span>
        )}
        <div
          id="product-photos"
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onPointerCancel={cancelDrag}
          style={{ transform: `translateX(calc(${selected * -100}% + ${dragOffset}px))` }}
          className={`absolute inset-0 flex touch-pan-y select-none ${images.length > 1 ? 'cursor-grab active:cursor-grabbing' : ''} ${
            isDragging ? '' : 'transition-transform duration-300 motion-reduce:transition-none'
          }`}
        >
          {images.map((image, index) => (
            <div key={image.id} aria-hidden={index !== selected} className="w-full h-full flex-none flex items-center justify-center p-2">
              <img
                src={image.url}
                alt={product.name}
                id={index === selected ? 'product-image' : undefined}
                draggable={false}
                className="max-w-full max-h-full object-contain"
              />
            </div>
          ))}
        </div>
        {images.length > 1 && (
          <>
            <button type="button" id="product-photo-previous" aria-label="Previous photo" disabled={isFirst} onClick={() => show(selected - 1)} className={`${ARROW_CLASS} left-3`}>
              <ChevronDownIcon className="w-5 h-5 rotate-90" />
            </button>
            <button type="button" id="product-photo-next" aria-label="Next photo" disabled={isLast} onClick={() => show(selected + 1)} className={`${ARROW_CLASS} right-3`}>
              <ChevronDownIcon className="w-5 h-5 -rotate-90" />
            </button>
          </>
        )}
      </div>
      {images.length > 1 && (
        <div ref={thumbsRef} className="relative mt-2 -mx-1 flex gap-2 sm:gap-2.5 overflow-x-auto p-1">
          {images.map((image, index) => (
            <button
              key={image.id}
              type="button"
              id={`product-thumb-${index}`}
              aria-label={`Photo ${index + 1}`}
              aria-pressed={index === selected}
              onClick={() => show(index)}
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
