import React, { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getProducts } from '../../api/products';
import type { ChatAttachment } from '../../types';
import { thumbnailUrl } from '../../utils/images';
import { formatMoney } from '../../utils/money';
import DebouncedInput from '../catalog/DebouncedInput';
import AttachPopover from '../support/AttachPopover';
import Skeleton from '../ui/Skeleton';

const SHOWN_PRODUCTS = 8;

const ProductSearch: React.FC<{ onAttach: (attachment: ChatAttachment) => void }> = ({ onAttach }) => {
  const [name, setName] = useState('');
  const { data: products, isError } = useQuery({
    queryKey: ['products', 'attach', name],
    queryFn: () => getProducts({ name, page: 1, pageSize: SHOWN_PRODUCTS }),
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <DebouncedInput
        id="attach-search"
        type="search"
        autoFocus
        aria-label="Search products"
        placeholder="Search products"
        value={name}
        onCommit={setName}
        className="w-full h-10 px-3 rounded-md border border-field bg-white text-sm placeholder:text-ink-soft"
      />
      {isError && !products && <p className="px-3 py-2 text-sm text-alert-ink">Failed to load products.</p>}
      {!isError && !products && <Skeleton className="mt-1.5 h-16 w-full" />}
      {products?.items.length === 0 && <p className="px-3 py-2 text-sm text-ink-soft">No products found.</p>}
      <ul className="mt-1.5">
        {products?.items.map((product) => {
          const image = product.images?.find((img) => img.isPrimary) ?? product.images?.[0];
          return (
            <li key={product.id}>
              <button
                type="button"
                onClick={() => onAttach({ kind: 'product', product })}
                className="w-full flex items-center gap-3 rounded-md px-2 py-2 text-left text-sm hover:bg-pale cursor-pointer"
              >
                <span className="shrink-0 w-9 h-9 flex items-center justify-center">
                  {image && <img src={thumbnailUrl(image.url, 120)} alt="" className="max-w-full max-h-full object-contain" />}
                </span>
                <span className="flex-1 min-w-0 line-clamp-2">{product.name}</span>
                <span className="font-bold tabular-nums">{formatMoney(product.price)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
};

const AttachProduct: React.FC<{ onAttach: (attachment: ChatAttachment) => void }> = ({ onAttach }) => (
  <AttachPopover label="Attach a product">
    {(close) => (
      <ProductSearch
        onAttach={(attachment) => {
          onAttach(attachment);
          close();
        }}
      />
    )}
  </AttachPopover>
);

export default AttachProduct;
