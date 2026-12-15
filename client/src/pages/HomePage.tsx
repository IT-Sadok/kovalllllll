import React, { useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../api/errors';
import { getManufacturers, getProducts } from '../api/products';
import { useAddToBuild } from '../hooks/useAddToBuild';
import { useAddToCart } from '../hooks/useAddToCart';
import { useAuthStore } from '../store/authStore';
import { otherPartIds, useBuilderStore } from '../store/builderStore';
import type { Product, ProductFilters, ProductSort } from '../types';
import CategoryChips from '../components/catalog/CategoryChips';
import DebouncedInput from '../components/catalog/DebouncedInput';
import SpecFilters from '../components/catalog/SpecFilters';
import {
  EMPTY_FILTERS,
  getActiveFilters,
  readFilterForm,
  toProductFilters,
  type CatalogFilterForm,
} from '../utils/catalogFilters';
import { ProductCardSkeleton } from '../components/ui/Skeleton';
import Pagination from '../components/ui/Pagination';
import EmptyState from '../components/ui/EmptyState';
import Button from '../components/ui/Button';
import Stars from '../components/ui/Stars';
import { CATEGORY_LABELS, specSummary, toComponentType } from '../utils/componentSpecs';
import { thumbnailUrl } from '../utils/images';
import { formatMoney } from '../utils/money';

const SORT_OPTIONS: { value: ProductSort; label: string }[] = [
  { value: 'InStockFirst', label: 'In stock first' },
  { value: 'Popular', label: 'Popular' },
  { value: 'TopRated', label: 'Top rated' },
  { value: 'Name', label: 'Name' },
  { value: 'PriceAsc', label: 'Price: low to high' },
  { value: 'PriceDesc', label: 'Price: high to low' },
];

const PAGE_SIZE_OPTIONS = [12, 24, 48];

const fieldClass =
  'w-full bg-[#111827] border border-[rgba(0,212,255,0.12)] rounded-xl px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500/50 transition-all';

const ProductCard: React.FC<{ product: Product }> = ({ product }) => {
  const { user } = useAuthStore();
  const addToCartMutation = useAddToCart();
  const adding = addToCartMutation.isPending;
  const { buildSlot, slotPart, inBuild, addToBuild } = useAddToBuild(product);

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error('Please sign in to add items to cart');
      return;
    }
    addToCartMutation.mutate({ productId: product.id, productName: product.name, quantity: 1 });
  };

  const handleAddToBuild = (e: React.MouseEvent) => {
    e.preventDefault();
    addToBuild();
  };

  const group = product.group;
  const title = group?.name ?? product.name;
  const spec = product.spec && specSummary(product.spec, group ? ['kv'] : []);
  const outOfStock = (group ? group.totalStock : product.stockQuantity) === 0;

  const primaryImage = product.images?.find(img => img.isPrimary) || product.images?.[0];
  const imageUrl = primaryImage?.url;

  return (
    <Link to={`/products/${product.id}`} id={`product-card-${product.id}`} className="block group">
      <div className="glass-card overflow-hidden h-full flex flex-col transition-all duration-300">
        {/* Image */}
        <div className="relative h-48 bg-gradient-to-br from-slate-800 to-slate-900 overflow-hidden">
          {imageUrl ? (
            <img
              src={thumbnailUrl(imageUrl, 600)}
              alt={title}
              loading="lazy"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <svg className="w-20 h-20 text-slate-700" viewBox="0 0 32 32" fill="none">
                <circle cx="16" cy="16" r="4" fill="currentColor" />
                <line x1="16" y1="10" x2="8" y2="4" stroke="currentColor" strokeWidth="1.5" />
                <line x1="16" y1="10" x2="24" y2="4" stroke="currentColor" strokeWidth="1.5" />
                <line x1="16" y1="22" x2="8" y2="28" stroke="currentColor" strokeWidth="1.5" />
                <line x1="16" y1="22" x2="24" y2="28" stroke="currentColor" strokeWidth="1.5" />
                <ellipse cx="8" cy="4" rx="6" ry="2" stroke="currentColor" strokeWidth="1.2" fill="none" />
                <ellipse cx="24" cy="4" rx="6" ry="2" stroke="currentColor" strokeWidth="1.2" fill="none" />
                <ellipse cx="8" cy="28" rx="6" ry="2" stroke="currentColor" strokeWidth="1.2" fill="none" />
                <ellipse cx="24" cy="28" rx="6" ry="2" stroke="currentColor" strokeWidth="1.2" fill="none" />
              </svg>
            </div>
          )}
          {/* Category tag */}
          {product.category && (
            <span className="absolute top-2 left-2 text-xs px-2 py-1 rounded-md bg-black/60 backdrop-blur-sm text-cyan-400 border border-cyan-500/20 font-medium">
              {CATEGORY_LABELS[product.category]}
            </span>
          )}
          {outOfStock && (
            <span className="absolute top-2 right-2 text-xs px-2 py-1 rounded-md bg-black/60 backdrop-blur-sm text-red-400 border border-red-500/30 font-medium">
              Out of stock
            </span>
          )}
        </div>

        {/* Content */}
        <div className="p-4 flex flex-col flex-1 gap-3">
          <h3 className="font-semibold text-white text-sm leading-tight group-hover:text-cyan-400 transition-colors line-clamp-2">
            {title}
          </h3>
          {spec && (
            <p className="text-xs text-slate-400 truncate" title={spec} id={`product-spec-${product.id}`}>
              {spec}
            </p>
          )}

          {product.averageRating != null && (
            <p className="flex items-center gap-1.5 text-xs text-slate-400" id={`product-rating-${product.id}`}>
              <Stars value={product.averageRating} className="text-sm" />
              <span className="font-semibold text-white">{product.averageRating.toFixed(1)}</span>
              ({product.reviewCount})
            </p>
          )}

          <div className="mt-auto flex items-center justify-between">
            <span className="text-xl font-bold text-cyan-400 font-orbitron">
              {group && group.minPrice !== group.maxPrice && <span className="text-xs text-slate-400 font-sans mr-1">from</span>}
              {formatMoney(group ? group.minPrice : product.price)}
            </span>
            {group && (
              <span className="text-xs text-slate-400" id={`product-variants-${product.id}`}>
                {group.variantCount} variants
              </span>
            )}
          </div>
          {group ? (
            <span
              id={`choose-variant-${product.id}`}
              className="text-xs text-center px-3 py-1.5 rounded-lg border bg-cyan-500/10 border-cyan-500/20 text-cyan-400"
            >
              Choose a variant
            </span>
          ) : (
            <div className="flex gap-2">
              <button
                onClick={handleAddToCart}
                disabled={adding || outOfStock}
                id={`add-to-cart-${product.id}`}
                className={`flex-1 flex items-center justify-center gap-1.5 text-xs px-2 py-1.5 rounded-lg border transition-all duration-200 ${
                  outOfStock 
                  ? 'bg-slate-800/50 border-slate-700 text-slate-500 cursor-not-allowed'
                  : 'bg-cyan-500/10 border-cyan-500/20 text-cyan-400 hover:bg-cyan-500/20 hover:border-cyan-500/40 cursor-pointer'
                } disabled:opacity-50`}
              >
                {adding ? (
                  <svg className="animate-spin w-3 h-3" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                  </svg>
                ) : outOfStock ? (
                  <span>Sold Out</span>
                ) : (
                  <>
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    <span>Add to cart</span>
                  </>
                )}
              </button>
              {buildSlot && (
                <button
                  onClick={handleAddToBuild}
                  disabled={inBuild}
                  title={slotPart && !inBuild ? `Replaces the ${CATEGORY_LABELS[buildSlot].toLowerCase()} in your build` : undefined}
                  id={`add-to-build-${product.id}`}
                  className="flex-1 text-xs px-2 py-1.5 rounded-lg border border-violet-500/30 bg-violet-500/10 text-violet-300 hover:bg-violet-500/20 transition-all cursor-pointer disabled:opacity-60 disabled:cursor-default"
                >
                  {inBuild ? 'In your build' : slotPart ? 'Swap into build' : 'Add to build'}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </Link>
  );
};

const HomePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [resetCount, setResetCount] = useState(0);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);

  const buildParts = useBuilderStore((state) => state.parts);

  const form = readFilterForm(searchParams);
  const buildSlot = form.category ? toComponentType(form.category) : null;
  const partsToFit = buildSlot ? otherPartIds(buildParts, buildSlot) : [];
  const fitsBuild = form.fits === 'true' && partsToFit.length > 0;
  const requestedPageSize = Number(searchParams.get('pageSize'));
  const filters: ProductFilters = {
    ...toProductFilters(form),
    compatibleWith: fitsBuild ? partsToFit : undefined,
    page: Math.max(1, Math.floor(Number(searchParams.get('page'))) || 1),
    pageSize: PAGE_SIZE_OPTIONS.includes(requestedPageSize) ? requestedPageSize : PAGE_SIZE_OPTIONS[0],
    sort: SORT_OPTIONS.find((option) => option.value === searchParams.get('sort'))?.value ?? 'InStockFirst',
  };

  const activeFilters = [
    ...getActiveFilters(form),
    ...(fitsBuild ? [{ key: 'fits' as const, label: 'Fits my build' }] : []),
  ];
  const panelFilterCount = activeFilters.filter(({ key }) => key !== 'category' && key !== 'name').length;

  const { data, isLoading, isError, error, isPlaceholderData } = useQuery({
    queryKey: ['products', filters],
    queryFn: () => getProducts({ ...filters, collapseVariants: true }),
    placeholderData: keepPreviousData,
  });

  const { data: manufacturers } = useQuery({
    queryKey: ['manufacturers', form.category],
    queryFn: () => getManufacturers(form.category || undefined),
  });

  const updateParams = (changes: Record<string, string>, replace = true) =>
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete('page');
      for (const [key, value] of Object.entries(changes)) {
        if (value) next.set(key, value);
        else next.delete(key);
      }
      return next;
    }, { replace });

  const setFilter = (name: keyof CatalogFilterForm, value: string) => updateParams({ [name]: value });

  const setCategory = (category: string) => {
    const { name, minPrice, maxPrice, inStock, fits } = form;
    updateParams({ ...EMPTY_FILTERS, name, minPrice, maxPrice, inStock, fits, category });
  };

  const removeFilter = (key: keyof CatalogFilterForm) => (key === 'category' ? setCategory('') : setFilter(key, ''));

  const onPageChange = (page: number) => {
    updateParams({ page: String(page) }, false);
    resultsRef.current?.scrollIntoView();
  };

  const onReset = () => {
    updateParams({ ...EMPTY_FILTERS });
    setResetCount((count) => count + 1);
  };

  return (
    <div className="page-enter max-w-400 mx-auto px-4 sm:px-6 lg:px-8 py-8 overflow-x-clip">
      {/* Hero */}
      <div className="mb-6 relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute -top-10 left-1/4 w-72 h-72 rounded-full bg-cyan-500/5 blur-3xl" />
          <div className="absolute -top-10 right-1/4 w-72 h-72 rounded-full bg-violet-500/5 blur-3xl" />
        </div>
        <div className="relative">
          <h1 className="text-2xl sm:text-3xl font-bold font-orbitron text-white mb-2">
            Build your <span className="text-cyan-400 glow-text">FPV quad</span>
          </h1>
          <p className="text-slate-400 text-sm max-w-2xl">
            Browse real parts with full specs, then put them together in the builder. Fit, weight and thrust to weight
            are checked as you go.
          </p>
        </div>
        <Link
          to="/builder"
          id="hero-open-builder"
          className="relative self-start sm:self-center flex-shrink-0 text-sm px-5 py-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/20 transition-all"
        >
          Open the builder →
        </Link>
      </div>

      <CategoryChips value={form.category} onChange={setCategory} />

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Filters sidebar */}
        <aside className="w-full lg:w-64 flex-shrink-0">
          <div className="glass-card p-5 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
            <h2 className="text-sm font-semibold text-white mb-4 hidden lg:flex items-center gap-2">
              <svg className="w-4 h-4 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2a1 1 0 01-.293.707L13 13.414V19a1 1 0 01-.553.894l-4 2A1 1 0 017 21v-7.586L3.293 6.707A1 1 0 013 6V4z" />
              </svg>
              Filters
            </h2>
            <div key={resetCount} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="filter-name" className="text-sm font-medium text-slate-300">Search</label>
                <DebouncedInput
                  id="filter-name"
                  placeholder="Part name..."
                  value={form.name}
                  onCommit={(value) => setFilter('name', value)}
                  className={fieldClass}
                />
              </div>
              <button
                type="button"
                id="filters-toggle"
                aria-expanded={filtersOpen}
                onClick={() => setFiltersOpen((open) => !open)}
                className="lg:hidden w-full text-sm px-4 py-2 rounded-xl border border-cyan-500/30 text-cyan-400 cursor-pointer"
              >
                {filtersOpen ? 'Hide filters' : 'Filters'}{panelFilterCount > 0 && ` (${panelFilterCount})`}
              </button>
              <div className={`space-y-4 ${filtersOpen ? '' : 'hidden lg:block'}`}>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-300">Price Range</label>
                  <div className="flex gap-2">
                    <DebouncedInput
                      type="number"
                      placeholder="Min"
                      id="filter-min-price"
                      value={form.minPrice}
                      onCommit={(value) => setFilter('minPrice', value)}
                      className={fieldClass}
                    />
                    <DebouncedInput
                      type="number"
                      placeholder="Max"
                      id="filter-max-price"
                      value={form.maxPrice}
                      onCommit={(value) => setFilter('maxPrice', value)}
                      className={fieldClass}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-slate-300">Brand</label>
                  <select
                    id="filter-manufacturer"
                    value={form.manufacturer}
                    onChange={(e) => setFilter('manufacturer', e.target.value)}
                    className="w-full bg-[#111827] border border-[rgba(0,212,255,0.12)] rounded-xl px-3 py-2.5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500/50 transition-all appearance-none cursor-pointer"
                  >
                    <option value="">All brands</option>
                    {manufacturers?.map((manufacturer) => (
                      <option key={manufacturer} value={manufacturer}>{manufacturer}</option>
                    ))}
                  </select>
                </div>
                <SpecFilters form={form} onChange={setFilter} />
                <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    id="filter-in-stock"
                    checked={form.inStock === 'true'}
                    onChange={(e) => setFilter('inStock', e.target.checked ? 'true' : '')}
                    className="accent-cyan-400"
                  />
                  In stock only
                </label>
                {Object.keys(buildParts).length > 0 && (
                  <div>
                    <label className={`flex items-center gap-2 text-sm text-slate-300 ${partsToFit.length > 0 ? 'cursor-pointer' : 'opacity-50'}`}>
                      <input
                        type="checkbox"
                        id="filter-fits-build"
                        checked={fitsBuild}
                        disabled={partsToFit.length === 0}
                        onChange={(e) => setFilter('fits', e.target.checked ? 'true' : '')}
                        className="accent-cyan-400"
                      />
                      Fits my build
                    </label>
                    {(!buildSlot || partsToFit.length === 0 || fitsBuild) && (
                      <p className="text-xs text-slate-500 mt-1">
                        {!buildSlot
                          ? 'Choose a drone component category to use this.'
                          : partsToFit.length === 0
                            ? 'Add another part to your build to use this.'
                            : 'Parts without specs are hidden.'}
                      </p>
                    )}
                  </div>
                )}
                <button
                  type="button"
                  onClick={onReset}
                  id="filter-reset"
                  className="w-full text-xs text-slate-500 hover:text-slate-300 transition-colors cursor-pointer py-1"
                >
                  Reset filters
                </button>
              </div>
            </div>
          </div>
        </aside>

        {/* Products grid */}
        <div className="flex-1 scroll-mt-20" ref={resultsRef}>
          {/* Count */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <p className="text-sm text-slate-500">
              {data && (
                <>Found <span className="text-white font-medium">{data.totalCount}</span> product{data.totalCount !== 1 ? 's' : ''}</>
              )}
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-2 text-sm text-slate-400">
                Show
                <select
                  id="catalog-page-size"
                  value={filters.pageSize}
                  onChange={(e) => updateParams({ pageSize: e.target.value })}
                  className="bg-[#111827] border border-[rgba(0,212,255,0.12)] rounded-xl px-3 py-1.5 text-sm text-slate-100 cursor-pointer"
                >
                  {PAGE_SIZE_OPTIONS.map((size) => (
                    <option key={size} value={size}>{size}</option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-400">
                Sort by
                <select
                  id="catalog-sort"
                  value={filters.sort}
                  onChange={(e) => updateParams({ sort: e.target.value })}
                  className="bg-[#111827] border border-[rgba(0,212,255,0.12)] rounded-xl px-3 py-1.5 text-sm text-slate-100 cursor-pointer"
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {activeFilters.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 mb-4" id="active-filters">
              {activeFilters.map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  id={`remove-filter-${key}`}
                  aria-label={`Remove filter ${label}`}
                  onClick={() => removeFilter(key)}
                  className="text-xs px-2.5 py-1 rounded-lg border border-cyan-500/25 bg-cyan-500/10 text-cyan-300 hover:border-cyan-400 transition-colors cursor-pointer"
                >
                  {label} <span aria-hidden="true">×</span>
                </button>
              ))}
              <button
                type="button"
                id="clear-filters"
                onClick={onReset}
                className="text-xs text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
              >
                Clear all
              </button>
            </div>
          )}

          {isError && (
            <div className="glass-card p-6 text-center text-red-400">
              Failed to load products. {getErrorMessage(error, 'Make sure the API is running.')}
            </div>
          )}

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5">
              {Array.from({ length: 12 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : data?.items.length === 0 ? (
            <EmptyState
              title={fitsBuild ? 'No parts fit your build' : 'No parts found'}
              description={fitsBuild
                ? 'Untick “Fits my build” to see every part, or change the other filters.'
                : 'Try adjusting your search filters or browse all products.'}
              action={
                <Button onClick={onReset} variant="outline" id="empty-reset-btn">Clear Filters</Button>
              }
            />
          ) : (
            <div className={`grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5 transition-opacity ${isPlaceholderData ? 'opacity-60' : ''}`}>
              {data?.items.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          {data && data.totalCount > 0 && (
            <Pagination
              page={filters.page || 1}
              totalCount={data.totalCount}
              pageSize={filters.pageSize || 12}
              onPageChange={onPageChange}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default HomePage;
