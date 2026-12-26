import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getStockCounts, getWarehouseItems } from '../../api/admin';
import BulkStockBar from '../../components/admin/BulkStockBar';
import StockItemView from '../../components/admin/StockItemView';
import StockRow, { STOCK_GRID } from '../../components/admin/StockRow';
import DebouncedInput from '../../components/catalog/DebouncedInput';
import { SearchIcon } from '../../components/ui/icons';
import Pagination from '../../components/ui/Pagination';
import Skeleton from '../../components/ui/Skeleton';
import type { StockCounts, StockLevel } from '../../types';

const PAGE_SIZE = 50;
const REFRESH_MS = 60_000;

interface Tab {
  /** Value of the "level" URL parameter. */
  value: string;
  label: string;
  empty: string;
  level?: StockLevel;
  count?: keyof StockCounts;
}

const OUT_TAB: Tab = { value: 'out', label: 'Out of stock', empty: 'Every product is in stock.', level: 'Out', count: 'out' };
const ALL_TAB: Tab = { value: 'all', label: 'All', empty: 'No products yet.' };
const TABS: Tab[] = [
  OUT_TAB,
  { value: 'low', label: 'Low', empty: 'No products are running low.', level: 'Low', count: 'low' },
  ALL_TAB,
];

const AdminStockPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [checkedIds, setCheckedIds] = useState<string[]>([]);

  const search = searchParams.get('search') ?? '';
  const openedId = searchParams.get('item');
  const page = Math.max(1, Math.floor(Number(searchParams.get('page'))) || 1);
  const defaultTab = search ? ALL_TAB : OUT_TAB;
  const tab = TABS.find((option) => option.value === searchParams.get('level')) ?? defaultTab;

  const { data: counts } = useQuery({
    queryKey: ['admin', 'stock', 'counts'],
    queryFn: getStockCounts,
    refetchInterval: REFRESH_MS,
  });
  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin', 'stock', 'list', tab.value, search, page],
    queryFn: () => getWarehouseItems(page, PAGE_SIZE, tab.level, search || undefined),
    refetchInterval: REFRESH_MS,
  });

  const items = data?.items ?? [];
  const opened = items.find((item) => item.id === openedId);
  // Wide screens always show a product. Smaller ones show the list until one is opened.
  const shown = opened ?? items[0];
  const selectedIds = items.filter((item) => checkedIds.includes(item.id)).map((item) => item.id);

  const changeParams = (changes: Record<string, string | undefined>, replace = false) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(changes).forEach(([name, value]) => {
      if (value) next.set(name, value);
      else next.delete(name);
    });
    setSearchParams(next, { replace });
  };

  const showList = (changes: Record<string, string | undefined>, replace = false) => {
    setCheckedIds([]);
    changeParams({ page: undefined, item: undefined, ...changes }, replace);
  };

  const lastPage = Math.max(1, Math.ceil((data?.totalCount ?? 0) / PAGE_SIZE));
  const pastLastPage = data !== undefined && page > lastPage;

  // Restocking the last products of a page leaves that page empty.
  useEffect(() => {
    if (!pastLastPage) return;
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.set('page', String(lastPage));
      return next;
    }, { replace: true });
  }, [pastLastPage, lastPage, setSearchParams]);

  const renderTab = (option: Tab) => {
    const active = option === tab;
    const count = option.count && counts ? counts[option.count] : 0;

    return (
      <button
        key={option.value}
        type="button"
        id={`stock-tab-${option.value}`}
        aria-pressed={active}
        onClick={() => showList({ level: option.value })}
        className={`h-9.5 px-3 flex items-center gap-1.75 rounded-md text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer focus-visible:-outline-offset-3! ${
          active ? 'bg-pale text-brand' : 'text-ink-soft hover:text-ink'
        }`}
      >
        {option.label}
        {count > 0 && (
          <span
            className={option === OUT_TAB
              ? 'min-w-4.5 h-4.5 px-1 flex items-center justify-center rounded-full bg-fit text-ink text-[11px] font-bold'
              : 'font-medium tabular-nums'}
          >
            {count}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="page-enter lg:max-w-350 mx-auto lg:px-7 lg:pt-6 lg:pb-7">
      <h1 className="max-lg:sr-only label-heading text-[32px] mb-4">Stock</h1>

      <div className="flex flex-col h-[calc(100dvh-7.25rem)] lg:h-[calc(100dvh-10.5rem)] min-h-110 lg:rounded-lg max-lg:border-b lg:border border-line bg-white overflow-hidden">
        <div className={`${opened ? 'max-xl:hidden' : ''} p-3 flex flex-col xl:flex-row-reverse xl:items-center gap-2.5 border-b border-line`}>
          <label className="relative block xl:w-75">
            <span className="sr-only">Search products</span>
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-soft" />
            <DebouncedInput
              type="search"
              id="stock-search"
              value={search}
              maxLength={100}
              placeholder="Product name"
              onCommit={(value) => showList({ search: value.trim(), level: undefined }, true)}
              className="w-full h-10 pl-9 pr-3 rounded-md border border-field bg-white text-sm text-ink placeholder:text-ink-soft"
            />
          </label>
          <div className="flex-1 flex gap-1 overflow-x-auto [scrollbar-width:none]">{TABS.map(renderTab)}</div>
        </div>

        <div className="flex-1 min-h-0 grid xl:grid-cols-[minmax(0,1fr)_318px]">
          <div className={`${opened ? 'hidden xl:flex' : 'flex'} flex-col min-h-0 min-w-0 xl:border-r border-line`}>
            {items.length > 0 && (
              <div className={`${STOCK_GRID} px-4 xl:px-4.5 py-2 border-b border-line text-[13px] text-ink-soft`}>
                <input
                  type="checkbox"
                  id="stock-check-all"
                  aria-label="Select all products on this page"
                  checked={selectedIds.length === items.length}
                  onChange={(event) => setCheckedIds(event.target.checked ? items.map((item) => item.id) : [])}
                  className="max-xl:hidden w-4.5 h-4.5 accent-brand cursor-pointer"
                />
                <span />
                <span>Product</span>
                <span className="max-xl:hidden text-center">On the shelf</span>
                <span className="max-xl:hidden text-center">In orders</span>
                <span className="text-center">Free<span className="max-xl:hidden"> to sell</span></span>
              </div>
            )}
            <div className="flex-1 min-h-0 overflow-y-auto">
              {isLoading && <div className="p-4 space-y-3"><Skeleton className="h-12 w-full" count={6} /></div>}
              {isError && !data && <p className="p-4 text-sm text-alert-ink">Failed to load the stock.</p>}
              {data?.totalCount === 0 && (
                <p className="p-4 text-sm text-ink-soft">{search ? 'No products match.' : tab.empty}</p>
              )}
              <ul id="stock-items" className="divide-y divide-line">
                {items.map((item) => (
                  <StockRow
                    key={item.id}
                    item={item}
                    shown={item === shown}
                    checked={checkedIds.includes(item.id)}
                    onCheck={(checked) => setCheckedIds(checked ? [...checkedIds, item.id] : checkedIds.filter((id) => id !== item.id))}
                    onOpen={() => changeParams({ item: item.id })}
                  />
                ))}
              </ul>
            </div>
            {selectedIds.length > 0 && <BulkStockBar itemIds={selectedIds} onClear={() => setCheckedIds([])} />}
            {lastPage > 1 && (
              <div className={`${selectedIds.length > 0 ? 'xl:hidden' : ''} px-4 py-2.5 border-t border-line`}>
                <Pagination
                  compact
                  page={page}
                  totalCount={data?.totalCount ?? 0}
                  pageSize={PAGE_SIZE}
                  onPageChange={(next) => showList({ page: String(next) })}
                />
              </div>
            )}
          </div>

          <div className={`${opened ? 'flex' : 'hidden xl:flex'} flex-col min-h-0 min-w-0`}>
            {shown && <StockItemView key={shown.id} item={shown} onBack={() => changeParams({ item: undefined })} />}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminStockPage;
