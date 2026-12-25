import React from 'react';
import { Link } from 'react-router-dom';
import { useQueries } from '@tanstack/react-query';
import { getProducts } from '../../api/products';
import type { Product, ProductFilters } from '../../types';
import { thumbnailUrl } from '../../utils/images';
import { includesCamera } from '../../utils/componentSpecs';
import { formatMoney } from '../../utils/money';
import { CATEGORY_PLURALS, inSentence, thisPart } from '../../utils/specLabel';
import { WORKS_WITH } from '../../utils/worksWith';
import Skeleton from '../ui/Skeleton';

const ITEMS_PER_CATEGORY = 3;

const COLUMNS: Record<number, string> = {
  1: '',
  2: 'lg:grid-cols-2',
  3: 'lg:grid-cols-3',
};

interface RelatedProductsProps {
  product: Product;
  besideGallery: boolean;
}

const RelatedProducts: React.FC<RelatedProductsProps> = ({ product, besideGallery }) => {
  const { spec } = product;
  const relatedTypes = spec ? WORKS_WITH[spec.type] : [product.category];
  const categories = includesCamera(spec) ? relatedTypes.filter((type) => type !== 'Camera') : relatedTypes;

  const results = useQueries({
    queries: categories.map((category) => {
      const filters: ProductFilters = {
        category,
        worksWith: spec ? product.id : undefined,
        inStock: true,
        collapseVariants: true,
        pageSize: ITEMS_PER_CATEGORY + 1,
      };
      return { queryKey: ['products', filters], queryFn: () => getProducts(filters) };
    }),
  });

  const isOther = (item: Product) => item.id !== product.id && (!item.groupId || item.groupId !== product.groupId);
  const lists = results.map((result) => (result.data?.items ?? []).filter(isOther).slice(0, ITEMS_PER_CATEGORY));
  if (!spec && results[0].isSuccess && lists[0].length === 0) return null;

  const isSingle = categories.length === 1;
  const placement = besideGallery ? 'xl:col-start-2 xl:col-span-1 xl:mt-1.5 xl:border-t xl:border-line xl:pt-4.5' : '';
  const besideHeading = besideGallery ? 'xl:text-xl' : '';
  const besideGrid = besideGallery ? 'xl:mt-3 xl:gap-x-5 2xl:gap-x-7' : '';
  const besideItem = besideGallery && !isSingle ? 'xl:nth-3:hidden' : '';
  const priceBelowTitle = besideGallery && categories.length === 3 ? 'xl:max-2xl:block' : '';
  const singleList = besideGallery ? 'lg:max-xl:grid lg:grid-cols-3 lg:gap-x-9' : 'lg:grid lg:grid-cols-3 lg:gap-x-9';

  return (
    <section id="related-products" className={`min-w-0 mt-6 lg:mt-10 lg:col-span-2 ${placement}`}>
      <h2 className={`label-heading text-[21px] sm:text-2xl ${besideHeading}`}>{spec ? `Works with ${thisPart(spec.type)}` : 'Similar products'}</h2>
      <div className={`mt-4 grid gap-x-9 gap-y-6 ${COLUMNS[categories.length]} ${besideGrid}`}>
        {categories.map((category, index) => {
          const { data, isLoading, isError } = results[index];
          const items = lists[index];
          const plural = inSentence(CATEGORY_PLURALS[category]);
          const allHref = spec ? `/?category=${category}&worksWith=${product.id}&inStock=true` : `/?category=${category}`;
          return (
            <div key={category} className="min-w-0">
              <div className="flex items-baseline justify-between gap-3 border-b-2 border-brand pb-2.5">
                <h3 className="text-base font-bold">{CATEGORY_PLURALS[category]}</h3>
                {items.length > 0 && (
                  <Link to={allHref} id={`related-all-${category}`} aria-label={`All ${data!.totalCount} ${plural}`} className="font-semibold text-brand hover:underline">
                    All {data!.totalCount}
                  </Link>
                )}
              </div>
              {isLoading && <Skeleton className="mt-2.5 h-15 w-full" count={ITEMS_PER_CATEGORY} />}
              {isError && <p className="py-3 text-sm text-alert-ink">Failed to load {plural}.</p>}
              {data && items.length === 0 && (
                <p className="py-3 text-sm text-ink-soft">No {plural} in stock are confirmed to fit.</p>
              )}
              <ul className={isSingle ? singleList : ''}>
                {items.map((item) => {
                  const image = item.images?.find((img) => img.isPrimary) ?? item.images?.[0];
                  const title = item.group?.name ?? item.name;
                  return (
                    <li key={item.id} className={`group relative flex items-center gap-3 border-b border-line py-2.5 max-sm:not-first:hidden ${besideItem}`}>
                      <span className="w-15 h-15 flex-none flex items-center justify-center rounded-md bg-white p-1">
                        {image && <img src={thumbnailUrl(image.url, 120)} alt="" loading="lazy" className="max-w-full max-h-full object-contain" />}
                      </span>
                      <div className={`flex-1 min-w-0 flex items-center gap-3 ${priceBelowTitle}`}>
                        <Link
                          to={`/products/${item.id}`}
                          id={`related-${item.id}`}
                          title={title}
                          className="flex-1 min-w-0 text-[15px] font-medium leading-5 line-clamp-2 group-hover:text-brand after:absolute after:inset-0"
                        >
                          {title}
                        </Link>
                        <span className="font-bold tabular-nums">{formatMoney(item.group?.minPrice ?? item.price)}</span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default RelatedProducts;
