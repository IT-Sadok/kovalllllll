import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { adminGetDelistedProducts } from '../../api/admin';
import { getProducts } from '../../api/products';
import CategoryOptions from '../../components/CategoryOptions';
import DelistedProductPanel from '../../components/admin/DelistedProductPanel';
import NewProductPanel from '../../components/admin/NewProductPanel';
import ProductPanel from '../../components/admin/ProductPanel';
import ProductRow from '../../components/admin/ProductRow';
import DebouncedInput from '../../components/catalog/DebouncedInput';
import Button from '../../components/ui/Button';
import { PlusIcon, SearchIcon } from '../../components/ui/icons';
import Modal from '../../components/ui/Modal';
import Pagination from '../../components/ui/Pagination';
import Skeleton from '../../components/ui/Skeleton';
import { PRODUCT_CATEGORIES, type ProductDataFilter } from '../../types';
import type { ProductForm } from '../../utils/productForm';

const PAGE_SIZE = 50;
const NEW_PRODUCT = 'new';
const SELECT_CLASS = 'h-10 pl-3 pr-2 rounded-md border border-field bg-white text-sm text-ink cursor-pointer min-w-0';

type Tab = 'all' | 'no-spec' | 'delisted';

const TABS: { value: Tab; label: string; empty: string }[] = [
  { value: 'all', label: 'All', empty: 'No products yet.' },
  { value: 'no-spec', label: 'No spec', empty: 'Every part has a spec.' },
  { value: 'delisted', label: 'Delisted', empty: 'No delisted products.' },
];

const DATA_FILTERS: { value: ProductDataFilter; label: string }[] = [
  { value: 'NoWeight', label: 'No weight' },
  { value: 'NoThrust', label: 'No thrust' },
  { value: 'Edited', label: 'Edited by you' },
];

/** Unsaved values and the product they belong to. */
interface Draft {
  productId: string;
  form: ProductForm;
}

const AdminProductsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [draft, setDraft] = useState<Draft>();
  /** What the admin wanted to do when unsaved changes stopped them. */
  const [blockedAction, setBlockedAction] = useState<() => void>();

  const search = searchParams.get('search') ?? '';
  const category = PRODUCT_CATEGORIES.find((option) => option === searchParams.get('category'));
  const dataFilter = DATA_FILTERS.find((option) => option.value === searchParams.get('data'))?.value;
  const page = Math.max(1, Math.floor(Number(searchParams.get('page'))) || 1);
  const openedId = searchParams.get('item');
  const creating = searchParams.get('new') === '1';

  let tab: Tab = 'all';
  if (searchParams.get('review') === '1') tab = 'no-spec';
  if (searchParams.get('delisted') === '1') tab = 'delisted';

  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin', 'products', 'list', tab, search, category, dataFilter, page],
    queryFn: () => {
      if (tab === 'delisted') return adminGetDelistedProducts(page, PAGE_SIZE, search || undefined);
      return getProducts({
        page, pageSize: PAGE_SIZE, name: search || undefined, category, data: dataFilter, needsReview: tab === 'no-spec',
      });
    },
  });
  const { data: noSpec } = useQuery({
    queryKey: ['admin', 'products', 'no-spec-count'],
    queryFn: () => getProducts({ page: 1, pageSize: 1, needsReview: true }),
  });

  const products = data?.items ?? [];
  // Wide screens always show a product. Smaller ones show the list until one is opened.
  const shownId = openedId ?? products[0]?.id;
  const panelOpen = creating || openedId !== null;
  const isFiltered = search !== '' || category !== undefined || dataFilter !== undefined;

  const draftKey = creating ? NEW_PRODUCT : shownId;
  const shownDraft = draft?.productId === draftKey ? draft?.form : undefined;
  const hasUnsaved = shownDraft !== undefined;

  const changeParams = (changes: Record<string, string | undefined>, replace = false) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(changes).forEach(([name, value]) => {
      if (value) next.set(name, value);
      else next.delete(name);
    });
    setSearchParams(next, { replace });
  };

  const showList = (changes: Record<string, string | undefined>, replace = false) =>
    changeParams({ page: undefined, item: undefined, new: undefined, ...changes }, replace);

  /** Runs the action at once, or after the admin agrees to lose the unsaved changes. */
  const leaveProduct = (action: () => void) => {
    if (hasUnsaved) setBlockedAction(() => action);
    else action();
  };

  const discardChanges = () => {
    setDraft(undefined);
    setBlockedAction(undefined);
    blockedAction?.();
  };

  const openTab = (value: Tab) =>
    leaveProduct(() => {
      const delisted = value === 'delisted';
      showList({
        review: value === 'no-spec' ? '1' : undefined,
        delisted: delisted ? '1' : undefined,
        category: delisted ? undefined : category,
        data: delisted ? undefined : dataFilter,
      });
    });

  const openProduct = (id: string) => {
    if (id === openedId && !creating) return;
    leaveProduct(() => changeParams({ item: id, new: undefined }));
  };

  const handleDraftChange = (productId: string, form?: ProductForm) => {
    setDraft(form && { productId, form });
    // Keeps the product open when saving or a new list moves it from the first place.
    if (productId !== NEW_PRODUCT && productId !== openedId) changeParams({ item: productId }, true);
  };

  const lastPage = Math.max(1, Math.ceil((data?.totalCount ?? 0) / PAGE_SIZE));
  const pastLastPage = data !== undefined && page > lastPage;

  // Filling in the last specs of a page leaves that page empty.
  useEffect(() => {
    if (!pastLastPage) return;
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.set('page', String(lastPage));
      return next;
    }, { replace: true });
  }, [pastLastPage, lastPage, setSearchParams]);

  useEffect(() => {
    if (!hasUnsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [hasUnsaved]);

  const renderPanel = () => {
    const closePanel = () => leaveProduct(() => changeParams({ item: undefined, new: undefined }));

    if (creating) {
      return (
        <NewProductPanel
          draft={shownDraft}
          onDraftChange={(form) => handleDraftChange(NEW_PRODUCT, form)}
          onCreated={(id) => {
            setDraft(undefined);
            changeParams({ item: id, new: undefined }, true);
          }}
          onClose={closePanel}
        />
      );
    }

    if (tab === 'delisted') {
      const product = products.find((item) => item.id === shownId);
      return product && (
        <DelistedProductPanel
          key={product.id}
          product={product}
          onBack={closePanel}
          onRestored={() => showList({ delisted: undefined, item: product.id })}
        />
      );
    }

    return shownId && (
      <ProductPanel
        key={shownId}
        productId={shownId}
        draft={shownDraft}
        onDraftChange={(form) => handleDraftChange(shownId, form)}
        onBack={closePanel}
        onDelisted={() => {
          setDraft(undefined);
          changeParams({ item: undefined }, true);
        }}
      />
    );
  };

  return (
    <div className="page-enter lg:max-w-350 mx-auto lg:px-7 lg:pt-6 lg:pb-7">
      <div className={`${panelOpen ? 'max-xl:hidden' : ''} flex items-center justify-between gap-4 lg:mb-4 max-lg:px-3 max-lg:pt-3 max-lg:bg-white`}>
        <h1 className="max-lg:sr-only label-heading text-[32px]">Products</h1>
        <Button
          id="product-add"
          className="max-lg:w-full"
          icon={<PlusIcon className="w-4 h-4" />}
          onClick={() => leaveProduct(() => changeParams({ new: '1', item: undefined }))}
        >
          Add product
        </Button>
      </div>

      <div className={`${panelOpen ? 'h-[calc(100dvh-7.25rem)]' : 'h-[calc(100dvh-10.75rem)]'} flex flex-col lg:h-[calc(100dvh-10.5rem)] min-h-110 lg:rounded-lg max-lg:border-b lg:border border-line bg-white overflow-hidden`}>
        <div className={`${panelOpen ? 'max-xl:hidden' : ''} p-3 flex flex-col xl:flex-row-reverse xl:items-center gap-2.5 border-b border-line`}>
          <label className="relative block xl:w-56">
            <span className="sr-only">Search products</span>
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-soft" />
            <DebouncedInput
              type="search"
              id="product-search"
              value={search}
              maxLength={100}
              placeholder="Product name"
              onCommit={(value) => {
                if (value.trim() !== search) leaveProduct(() => showList({ search: value.trim() }, true));
              }}
              className="w-full h-10 pl-9 pr-3 rounded-md border border-field bg-white text-sm text-ink placeholder:text-ink-soft"
            />
          </label>
          {tab !== 'delisted' && (
            <div className="grid grid-cols-2 xl:flex gap-2.5">
              <select
                id="product-filter-category"
                aria-label="Category"
                value={category ?? ''}
                onChange={(event) => leaveProduct(() => showList({ category: event.target.value }))}
                className={`${SELECT_CLASS} xl:w-40`}
              >
                <option value="">All categories</option>
                <CategoryOptions />
              </select>
              <select
                id="product-filter-data"
                aria-label="Data"
                value={dataFilter ?? ''}
                onChange={(event) => leaveProduct(() => showList({ data: event.target.value }))}
                className={`${SELECT_CLASS} xl:w-36`}
              >
                <option value="">All data</option>
                {DATA_FILTERS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </div>
          )}
          <div className="flex-1 flex gap-1 overflow-x-auto [scrollbar-width:none]">
            {TABS.map((option) => (
              <button
                key={option.value}
                type="button"
                id={`product-tab-${option.value}`}
                aria-pressed={option.value === tab}
                onClick={() => openTab(option.value)}
                className={`h-9.5 px-3 flex items-center gap-1.75 rounded-md text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer focus-visible:-outline-offset-3! ${
                  option.value === tab ? 'bg-pale text-brand' : 'text-ink-soft hover:text-ink'
                }`}
              >
                {option.label}
                {option.value === 'no-spec' && noSpec !== undefined && noSpec.totalCount > 0 && (
                  <span className="min-w-4.5 h-4.5 px-1 flex items-center justify-center rounded-full bg-fit text-ink text-[11px] font-bold">
                    {noSpec.totalCount}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 min-h-0 grid xl:grid-cols-[minmax(0,1fr)_560px]">
          <div className={`${panelOpen ? 'hidden xl:flex' : 'flex'} flex-col min-h-0 min-w-0 xl:border-r border-line`}>
            <div className="flex-1 min-h-0 overflow-y-auto">
              {isLoading && <div className="p-4 space-y-3"><Skeleton className="h-12 w-full" count={6} /></div>}
              {isError && !data && <p className="p-4 text-sm text-alert-ink">Failed to load the products.</p>}
              {data?.totalCount === 0 && (
                <p className="p-4 text-sm text-ink-soft">
                  {isFiltered ? 'No products match.' : TABS.find((option) => option.value === tab)?.empty}
                </p>
              )}
              <ul id="product-items" className="divide-y divide-line">
                {products.map((product) => (
                  <ProductRow
                    key={product.id}
                    product={product}
                    shown={!creating && product.id === shownId}
                    tagNoSpec={tab === 'all'}
                    showStock={tab !== 'delisted'}
                    onOpen={() => openProduct(product.id)}
                  />
                ))}
              </ul>
            </div>
            {lastPage > 1 && (
              <div className="px-4 py-2.5 border-t border-line">
                <Pagination
                  compact
                  page={page}
                  totalCount={data?.totalCount ?? 0}
                  pageSize={PAGE_SIZE}
                  onPageChange={(next) => leaveProduct(() => showList({ page: String(next) }))}
                />
              </div>
            )}
          </div>

          <div className={`${panelOpen ? 'flex' : 'hidden xl:flex'} flex-col min-h-0 min-w-0`}>{renderPanel()}</div>
        </div>
      </div>

      <Modal isOpen={blockedAction !== undefined} onClose={() => setBlockedAction(undefined)} title="Discard unsaved changes?" light>
        <p className="mb-5 text-[15px] text-ink-soft">You changed this product but did not save it.</p>
        <div className="flex flex-wrap gap-3">
          <Button variant="danger" id="product-discard" onClick={discardChanges}>Discard</Button>
          <Button variant="outline" id="product-keep-editing" onClick={() => setBlockedAction(undefined)}>Keep editing</Button>
        </div>
      </Modal>
    </div>
  );
};

export default AdminProductsPage;
