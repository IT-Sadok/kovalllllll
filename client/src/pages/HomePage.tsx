import React, { useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getErrorMessage } from '../api/errors';
import { getManufacturers, getProduct, getProducts } from '../api/products';
import { useBuild } from '../hooks/useBuild';
import { useAuthStore } from '../store/authStore';
import { otherPartIds } from '../store/builderStore';
import type { ProductFilters, ProductSort } from '../types';
import BuildBar from '../components/catalog/BuildBar';
import BuildPanel from '../components/catalog/BuildPanel';
import CategoryTabs from '../components/catalog/CategoryTabs';
import DebouncedInput from '../components/catalog/DebouncedInput';
import ProductCard from '../components/catalog/ProductCard';
import ProductTable from '../components/catalog/ProductTable';
import SpecFilters, { fieldClass } from '../components/catalog/SpecFilters';
import NavSearch from '../components/layout/NavSearch';
import {
  EMPTY_FILTERS,
  getActiveFilters,
  readFilterForm,
  toProductFilters,
  type CatalogFilterForm,
} from '../utils/catalogFilters';
import Skeleton from '../components/ui/Skeleton';
import Pagination from '../components/ui/Pagination';
import EmptyState from '../components/ui/EmptyState';
import Button from '../components/ui/Button';
import Switch from '../components/ui/Switch';
import { CrossIcon } from '../components/ui/icons';
import { toComponentType } from '../utils/componentSpecs';
import { CATEGORY_PLURALS } from '../utils/specLabel';

const SORT_OPTIONS: { value: ProductSort; label: string }[] = [
  { value: 'Popular', label: 'Popular' },
  { value: 'TopRated', label: 'Top rated' },
  { value: 'Name', label: 'Name' },
  { value: 'PriceAsc', label: 'Price: low to high' },
  { value: 'PriceDesc', label: 'Price: high to low' },
];

const PAGE_SIZE_OPTIONS = [12, 24, 48];

const selectClass = 'h-9 rounded-md border border-field bg-white px-2.5 text-sm font-semibold text-ink cursor-pointer';

const GRID = 'grid grid-cols-2 gap-2.5 sm:grid-cols-[repeat(auto-fill,minmax(min(100%,max(250px,(100%-55px)/4)),1fr))] sm:gap-4.5';

const HomePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [resetCount, setResetCount] = useState(0);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);

  const isAdmin = useAuthStore((state) => state.user?.role === 'Admin');
  const build = useBuild();
  const building = build.items.length > 0;
  const buildGroupIds = Object.values(build.products).flatMap((product) => product?.groupId ?? []);

  const form = readFilterForm(searchParams);
  const buildSlot = form.category ? toComponentType(form.category) : null;
  const partsToFit = buildSlot ? otherPartIds(build.parts, buildSlot) : [];
  const fitsBuild = form.fits === 'true' && partsToFit.length > 0;
  const tableView = searchParams.get('view') === 'table';
  const requestedPageSize = Number(searchParams.get('pageSize'));
  const filters: ProductFilters = {
    ...toProductFilters(form),
    compatibleWith: fitsBuild ? partsToFit : undefined,
    matchWith: building && !fitsBuild ? build.items.map((item) => item.productId) : undefined,
    page: Math.max(1, Math.floor(Number(searchParams.get('page'))) || 1),
    pageSize: PAGE_SIZE_OPTIONS.includes(requestedPageSize) ? requestedPageSize : PAGE_SIZE_OPTIONS[0],
    sort: SORT_OPTIONS.find((option) => option.value === searchParams.get('sort'))?.value ?? 'Popular',
  };

  const { data: worksWithPart } = useQuery({
    queryKey: ['product', filters.worksWith],
    queryFn: () => getProduct(filters.worksWith!),
    enabled: !!filters.worksWith,
  });
  const worksWithName = worksWithPart?.group?.name ?? worksWithPart?.name;

  const activeFilters = [
    ...getActiveFilters(form)
      .filter(({ key }) => key !== 'category')
      .map((filter) => (filter.key === 'worksWith' && worksWithName ? { ...filter, label: `Works with ${worksWithName}` } : filter)),
    ...(fitsBuild ? [{ key: 'fits' as const, label: 'Only parts that fit' }] : []),
  ];
  const panelFilterCount = activeFilters.filter(({ key }) => key !== 'name').length;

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

  const showFitting = (category: string) => updateParams({ ...EMPTY_FILTERS, category, fits: 'true' });

  const showInResults = (show: (category: string) => void) => (category: string) => {
    show(category);
    resultsRef.current?.scrollIntoView();
  };

  const onPageChange = (page: number) => {
    updateParams({ page: String(page) }, false);
    resultsRef.current?.scrollIntoView();
  };

  const onReset = () => {
    updateParams({ ...EMPTY_FILTERS, category: form.category });
    setResetCount((count) => count + 1);
  };

  const viewButton = (table: boolean, label: string) => (
    <button
      type="button"
      id={`view-${label.toLowerCase()}`}
      aria-pressed={tableView === table}
      onClick={() => setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        if (table) next.set('view', 'table');
        else next.delete('view');
        return next;
      }, { replace: true })}
      className={`h-full px-3 text-sm font-semibold transition-colors cursor-pointer ${
        tableView === table ? 'bg-pale text-brand' : 'hover:text-brand'
      }`}
    >
      {label}
    </button>
  );

  return (
    <>
      <CategoryTabs value={form.category} onChange={setCategory} />

      <div className={`page-enter max-w-400 mx-auto px-4 sm:px-6 py-5.5 grid gap-x-7 gap-y-5 items-start lg:grid-cols-[184px_minmax(0,1fr)] ${
        building ? 'xl:grid-cols-[184px_minmax(0,1fr)_336px]' : ''
      }`}>
        <aside aria-label="Filters" className="lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:pb-1">
          <div key={resetCount}>
            <div className="flex gap-2.5 lg:block">
              <NavSearch id="filter-name" className={`flex-1 lg:mb-3 ${isAdmin ? '2xl:hidden' : 'lg:hidden'}`} />
              <button
                type="button"
                id="filters-toggle"
                aria-expanded={filtersOpen}
                onClick={() => setFiltersOpen((open) => !open)}
                className="lg:hidden h-10 px-4 text-sm font-semibold rounded-md border border-field bg-white text-brand cursor-pointer"
              >
                {filtersOpen ? 'Hide filters' : 'Filters'}{panelFilterCount > 0 && ` (${panelFilterCount})`}
              </button>
            </div>
            <div className={`space-y-4.5 mt-4 lg:mt-0 ${filtersOpen ? '' : 'hidden lg:block'}`}>
              <div className="space-y-1.5">
                <label htmlFor="filter-manufacturer" className="block text-sm font-semibold">Brand</label>
                <select
                  id="filter-manufacturer"
                  value={form.manufacturer}
                  onChange={(e) => setFilter('manufacturer', e.target.value)}
                  className={`${fieldClass} cursor-pointer`}
                >
                  <option value="">All brands</option>
                  {manufacturers?.map((manufacturer) => (
                    <option key={manufacturer} value={manufacturer}>{manufacturer}</option>
                  ))}
                </select>
              </div>
              <SpecFilters form={form} onChange={setFilter} />
              <fieldset className="space-y-1.5">
                <legend className="text-sm font-semibold">Price, $</legend>
                <div className="flex gap-2">
                  <DebouncedInput
                    type="number"
                    placeholder="Min"
                    aria-label="Lowest price"
                    id="filter-min-price"
                    value={form.minPrice}
                    onCommit={(value) => setFilter('minPrice', value)}
                    className={fieldClass}
                  />
                  <DebouncedInput
                    type="number"
                    placeholder="Max"
                    aria-label="Highest price"
                    id="filter-max-price"
                    value={form.maxPrice}
                    onCommit={(value) => setFilter('maxPrice', value)}
                    className={fieldClass}
                  />
                </div>
              </fieldset>
              <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  id="filter-in-stock"
                  checked={form.inStock === 'true'}
                  onChange={(e) => setFilter('inStock', e.target.checked ? 'true' : '')}
                  className="w-4.5 h-4.5 accent-brand"
                />
                In stock only
              </label>
              {activeFilters.length > 0 && (
                <button type="button" onClick={onReset} id="filter-reset" className="text-sm font-semibold text-brand hover:underline cursor-pointer">
                  Reset filters
                </button>
              )}
            </div>
          </div>
        </aside>

        <div className="min-w-0 scroll-mt-20" ref={resultsRef}>
          <div className="flex flex-wrap items-center gap-x-4.5 gap-y-3 mb-4">
            <h1 className="label-heading text-[30px]">{form.category ? CATEGORY_PLURALS[form.category] : 'All parts'}</h1>
            {data && <span className="text-sm text-ink-soft tabular-nums" role="status">{data.totalCount} found</span>}
            {partsToFit.length > 0 && (
              <Switch id="filter-fits-build" checked={fitsBuild} onChange={(checked) => updateParams({ fits: checked ? 'true' : '', worksWith: '' })}>
                Only parts that fit
              </Switch>
            )}
            <div className="flex items-center gap-3 sm:ml-auto">
              <div role="group" aria-label="View" className="h-9 flex rounded-md border border-field bg-white overflow-hidden divide-x divide-field">
                {viewButton(false, 'Cards')}
                {viewButton(true, 'Table')}
              </div>
              <select
                id="catalog-sort"
                aria-label="Sort by"
                value={filters.sort}
                onChange={(e) => updateParams({ sort: e.target.value })}
                className={selectClass}
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>
          </div>

          {!building && (
            <p className="mb-4 text-[15px] text-ink-soft">
              Building your own quad? Start with a frame, and every part you add is checked against it.{' '}
              <Link to="/builder" id="hero-open-builder" className="font-semibold text-brand hover:underline">Open builder</Link>
            </p>
          )}
          {fitsBuild && <p className="mb-4 text-sm text-ink-soft">Parts without specs are hidden, because their fit can’t be checked.</p>}

          {activeFilters.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 mb-4" id="active-filters">
              {activeFilters.map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  id={`remove-filter-${key}`}
                  aria-label={`Remove filter ${label}`}
                  onClick={() => setFilter(key, '')}
                  className="max-w-full h-8 inline-flex items-center gap-1.5 rounded-md bg-pale px-2.5 text-sm font-medium text-ink hover:text-brand transition-colors cursor-pointer"
                >
                  <span className="truncate">{label}</span> <CrossIcon className="w-3 h-3 flex-shrink-0" />
                </button>
              ))}
            </div>
          )}

          {isError && (
            <p role="alert" className="rounded-lg bg-alert-pale p-5 text-[15px] font-semibold text-alert-ink">
              Failed to load products. {getErrorMessage(error, 'Make sure the API is running.')}
            </p>
          )}

          {isLoading ? (
            <div className={GRID}>
              {Array.from({ length: 12 }).map((_, i) => (
                <Skeleton key={i} className="h-72 sm:h-77" />
              ))}
            </div>
          ) : data?.items.length === 0 ? (
            <EmptyState
              title={fitsBuild ? 'No parts fit your build' : 'No parts found'}
              description={fitsBuild
                ? 'Turn off “Only parts that fit” to see every part, or change the other filters.'
                : 'Try adjusting your search filters or browse all products.'}
              action={activeFilters.length > 0 && <Button onClick={onReset} variant="outline" id="empty-reset-btn">Reset filters</Button>}
            />
          ) : data && (
            <div className={`transition-opacity ${isPlaceholderData ? 'opacity-60' : ''}`}>
              {tableView ? (
                <ProductTable products={data.items} building={building} buildGroupIds={buildGroupIds} />
              ) : (
                <div className={GRID}>
                  {data.items.map((product) => (
                    <ProductCard key={product.id} product={product} building={building} buildGroupIds={buildGroupIds} />
                  ))}
                </div>
              )}
            </div>
          )}

          {data && data.totalCount > 0 && (
            <div className="sm:flex sm:items-center sm:gap-6">
              <Pagination
                page={filters.page || 1}
                totalCount={data.totalCount}
                pageSize={filters.pageSize || 12}
                onPageChange={onPageChange}
              />
              {data.totalCount > PAGE_SIZE_OPTIONS[0] && (
                <label className="w-fit mx-auto mt-4 sm:mt-8 sm:mx-0 flex items-center gap-2 text-sm text-ink-soft">
                  Parts per page
                  <select
                    id="catalog-page-size"
                    value={filters.pageSize}
                    onChange={(e) => updateParams({ pageSize: e.target.value })}
                    className={selectClass}
                  >
                    {PAGE_SIZE_OPTIONS.map((size) => (
                      <option key={size} value={size}>{size}</option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          )}
        </div>

        {building && (
          <aside aria-label="Your build" className="max-xl:hidden xl:col-start-3 xl:row-start-1 w-full max-w-84 xl:sticky xl:top-20">
            <BuildPanel build={build} onShowCategory={setCategory} onShowFitting={showFitting} />
          </aside>
        )}
      </div>
      {building && <BuildBar build={build} onShowCategory={showInResults(setCategory)} onShowFitting={showInResults(showFitting)} />}
    </>
  );
};

export default HomePage;
