import React, { useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useQueries } from '@tanstack/react-query';
import { getProducts } from '../../api/products';
import type { ComponentType, Product, ProductFilters } from '../../types';
import { CATEGORY_LABELS } from '../../utils/componentSpecs';
import { thumbnailUrl } from '../../utils/images';
import { formatMoney } from '../../utils/money';
import Skeleton from '../ui/Skeleton';

const MAX_ITEMS = 9;
const ITEMS_PER_VIEW = 3;
const GAP_PX = 12;

const WORKS_WITH: Record<ComponentType, ComponentType[]> = {
  Frame: ['Motor', 'Propeller', 'Stack'],
  Motor: ['Frame', 'Propeller', 'Battery'],
  Propeller: ['Motor', 'Frame'],
  FlightController: ['Frame', 'Esc', 'Battery'],
  Esc: ['Frame', 'Motor', 'Battery'],
  Stack: ['Frame', 'Motor', 'Battery'],
  Battery: ['Motor', 'Esc', 'Stack'],
  VideoTransmitter: ['Camera', 'Antenna', 'Frame'],
  Camera: ['VideoTransmitter', 'Frame'],
  Receiver: ['Radio'],
  Antenna: ['VideoTransmitter'],
  Radio: ['Receiver'],
};

const interleave = (lists: Product[][]): Product[] =>
  Array.from({ length: MAX_ITEMS }).flatMap((_, index) => lists.flatMap((list) => list[index] ?? [])).slice(0, MAX_ITEMS);

const loopWidth = (element: HTMLDivElement, count: number) =>
  (element.children[count] as HTMLElement).offsetLeft - (element.children[0] as HTMLElement).offsetLeft;

const RelatedProducts: React.FC<{ product: Product }> = ({ product }) => {
  const scroller = useRef<HTMLDivElement>(null);

  const sources: ProductFilters[] = product.spec
    ? WORKS_WITH[product.spec.type].map((category) => ({ category, compatibleWith: [product.id] }))
    : [{ category: product.category }];

  const results = useQueries({
    queries: sources.map((source) => {
      const filters: ProductFilters = { ...source, inStock: true, collapseVariants: true, pageSize: MAX_ITEMS + 1 };
      return { queryKey: ['products', filters], queryFn: () => getProducts(filters) };
    }),
  });

  const loading = results.some((result) => result.isLoading);
  const items = loading
    ? []
    : interleave(
        results.map((result) =>
          (result.data?.items ?? []).filter((p) => p.id !== product.id && (!p.groupId || p.groupId !== product.groupId)),
        ),
      );
  const count = items.length;
  const loops = count > ITEMS_PER_VIEW;

  const returnToMiddleCopy = () => {
    const element = scroller.current;
    if (!element || !loops) return;
    const width = loopWidth(element, count);
    if (element.scrollLeft < width - 1) element.scrollLeft += width;
    else if (element.scrollLeft >= width * 2 - 1) element.scrollLeft -= width;
  };

  useLayoutEffect(() => {
    const element = scroller.current;
    if (element && loops) element.scrollLeft = loopWidth(element, count);
  }, [count, loops]);

  const scroll = (direction: 1 | -1) => {
    const element = scroller.current;
    if (!element) return;
    returnToMiddleCopy();
    element.scrollBy({ left: direction * (element.clientWidth + GAP_PX), behavior: 'smooth' });
  };

  if (loading) return <Skeleton className="h-60 w-full" />;
  if (count === 0) return null;

  return (
    <section id="related-products">
      <div className="flex items-center justify-between mb-3 min-h-8">
        <h2 className="text-sm font-semibold text-white">{product.spec ? 'Works with this part' : 'Similar products'}</h2>
        {loops && (
          <div className="flex gap-2">
            {([-1, 1] as const).map((direction) => (
              <button
                key={direction}
                type="button"
                id={direction === 1 ? 'related-next' : 'related-prev'}
                aria-label={direction === 1 ? 'Next parts' : 'Previous parts'}
                onClick={() => scroll(direction)}
                className="w-8 h-8 flex items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:border-cyan-500/40 hover:text-cyan-400 transition-colors cursor-pointer"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={direction === 1 ? 'M9 5l7 7-7 7' : 'M15 19l-7-7 7-7'} />
                </svg>
              </button>
            ))}
          </div>
        )}
      </div>
      <div ref={scroller} onScrollEnd={returnToMiddleCopy} className="relative flex gap-3 overflow-x-auto snap-x snap-mandatory [&::-webkit-scrollbar]:hidden">
        {(loops ? [...items, ...items, ...items] : items).map((item, index) => {
          const isCopy = loops && Math.floor(index / count) !== 1;
          const title = item.group?.name ?? item.name;
          const image = item.images?.find((img) => img.isPrimary) ?? item.images?.[0];
          return (
            <Link
              key={index}
              to={`/products/${item.id}`}
              id={isCopy ? undefined : `related-${item.id}`}
              aria-hidden={isCopy || undefined}
              tabIndex={isCopy ? -1 : undefined}
              title={title}
              className="group snap-start flex-shrink-0 w-[calc((100%-0.75rem)/2)] xl:w-[calc((100%-1.5rem)/3)] rounded-xl overflow-hidden border border-white/5 bg-white/[0.03] hover:border-cyan-500/40 transition-colors"
            >
              <div className="h-36 bg-slate-800 overflow-hidden">
                {image && (
                  <img src={thumbnailUrl(image.url, 600)} alt={title} loading="lazy" className="w-full h-full object-cover" />
                )}
              </div>
              <div className="px-3 py-2.5 space-y-1">
                <p className="text-sm text-white truncate group-hover:text-cyan-400 transition-colors">{title}</p>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-400 truncate">{CATEGORY_LABELS[item.category]}</span>
                  <span className="text-cyan-400 font-semibold whitespace-nowrap">{formatMoney(item.group?.minPrice ?? item.price)}</span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
};

export default RelatedProducts;
