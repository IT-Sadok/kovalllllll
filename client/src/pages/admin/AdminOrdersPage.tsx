import React, { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getAdminOrders } from '../../api/orders';
import AdminOrderView from '../../components/admin/AdminOrderView';
import OrderStatusBadge from '../../components/admin/OrderStatusBadge';
import DebouncedInput from '../../components/catalog/DebouncedInput';
import Pagination from '../../components/ui/Pagination';
import Skeleton from '../../components/ui/Skeleton';
import { SearchIcon } from '../../components/ui/icons';
import { useAdminTodo } from '../../hooks/useAdminTodo';
import { useEveryMinute } from '../../hooks/useEveryMinute';
import type { Order, OrderCounts, OrderStatus } from '../../types';
import { formatMoney } from '../../utils/money';
import { orderNumber } from '../../utils/orderNumber';
import { countParts } from '../../utils/orderParts';
import { recipientName } from '../../utils/shippingDetails';
import { formatDuration, formatTimeAgo, isOlderThanDay } from '../../utils/timeAgo';

const PAGE_SIZE = 10;
const REFRESH_MS = 60_000;

interface Tab {
  /** Value of the "status" URL parameter. */
  value: string;
  label: string;
  empty: string;
  status?: OrderStatus;
  count?: keyof OrderCounts;
}

const PAID_TAB: Tab = { value: '1', label: 'Paid', empty: 'No orders to send.', status: 1, count: 'paid' };
const ALL_TAB: Tab = { value: 'all', label: 'All', empty: 'No orders yet.' };
const TABS: Tab[] = [
  PAID_TAB,
  { value: '0', label: 'New', empty: 'No orders wait for payment.', status: 0, count: 'new' },
  { value: '2', label: 'Sent', empty: 'No orders on the way.', status: 2, count: 'sent' },
  { value: '3', label: 'Completed', empty: 'No completed orders.', status: 3 },
  { value: '4', label: 'Cancelled', empty: 'No cancelled orders.', status: 4 },
  ALL_TAB,
];

const AdminOrdersPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { orderCounts } = useAdminTodo();
  useEveryMinute();

  const search = searchParams.get('search') ?? '';
  const customerId = searchParams.get('customer') ?? undefined;
  const selectedId = searchParams.get('order');
  const page = Math.max(1, Math.floor(Number(searchParams.get('page'))) || 1);
  const narrowed = search !== '' || customerId !== undefined;
  const defaultTab = narrowed ? ALL_TAB : PAID_TAB;
  const tab = TABS.find((option) => option.value === searchParams.get('status')) ?? defaultTab;

  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin', 'orders', 'list', tab.value, customerId, search, page],
    queryFn: () => getAdminOrders(page, PAGE_SIZE, tab.status, customerId, search || undefined),
    refetchInterval: REFRESH_MS,
  });

  const orders = data?.items ?? [];
  const opened = orders.find((order) => order.id === selectedId);
  // Wide screens always show an order. Phones show the list until one is opened.
  const shown = opened ?? orders[0];

  const changeParams = (changes: Record<string, string | undefined>, replace = false) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(changes).forEach(([name, value]) => {
      if (value) next.set(name, value);
      else next.delete(name);
    });
    setSearchParams(next, { replace });
  };

  const lastPage = Math.max(1, Math.ceil((data?.totalCount ?? 0) / PAGE_SIZE));
  const pastLastPage = data !== undefined && page > lastPage;

  // Sending the last order of a page leaves that page empty.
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
    const count = option.count && orderCounts ? orderCounts[option.count] : 0;

    return (
      <button
        key={option.value}
        type="button"
        id={`orders-tab-${option.label.toLowerCase()}`}
        aria-pressed={active}
        onClick={() => changeParams({ status: option.value, page: undefined, order: undefined })}
        className={`h-9.5 px-3 flex items-center gap-1.75 rounded-md text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer focus-visible:-outline-offset-3! ${
          active ? 'bg-pale text-brand' : 'text-ink-soft hover:text-ink'
        }`}
      >
        {option.label}
        {count > 0 && (
          <span
            className={option === PAID_TAB
              ? 'min-w-4.5 h-4.5 px-1 flex items-center justify-center rounded-full bg-fit text-ink text-[11px] font-bold'
              : 'font-medium tabular-nums'}
          >
            {count}
          </span>
        )}
      </button>
    );
  };

  const renderRowMark = (order: Order) => {
    if (tab === ALL_TAB) return <OrderStatusBadge status={order.status} />;
    if (tab !== PAID_TAB) return <span className="text-[13px] text-ink-soft">{formatTimeAgo(order.createdAt)}</span>;

    const waitingSince = order.paidAt ?? order.createdAt;
    const longWait = isOlderThanDay(waitingSince);
    return (
      <span className={`text-[13px] ${longWait ? 'px-1.75 rounded bg-fit font-bold' : 'text-ink-soft'}`}>
        {formatDuration(waitingSince)}
      </span>
    );
  };

  const renderOrder = (order: Order) => (
    <li key={order.id}>
      <button
        type="button"
        id={`admin-order-${order.id}`}
        aria-current={order === shown}
        onClick={() => changeParams({ order: order.id })}
        className={`w-full px-4 py-2.75 grid gap-1 text-left transition-colors cursor-pointer focus-visible:-outline-offset-3! ${
          order === shown ? 'lg:bg-pale' : 'hover:bg-page'
        }`}
      >
        <span className="flex items-center justify-between gap-2.5 whitespace-nowrap">
          <span className="text-[15px] font-semibold">{orderNumber(order.id)}</span>
          {renderRowMark(order)}
        </span>
        <span className="flex items-center justify-between gap-2.5">
          <span className="truncate text-sm text-ink-soft">
            {recipientName(order)}, {tab === ALL_TAB ? formatTimeAgo(order.createdAt) : countParts(order)}
          </span>
          <span className="text-[15px] font-bold tabular-nums">{formatMoney(order.totalPrice)}</span>
        </span>
      </button>
    </li>
  );

  return (
    <div className="page-enter lg:max-w-350 mx-auto lg:px-7 lg:pt-6 lg:pb-7">
      <h1 className="max-lg:sr-only label-heading text-[32px] mb-4">Orders</h1>

      <div className="flex flex-col h-[calc(100dvh-7.25rem)] lg:h-[calc(100dvh-10.5rem)] min-h-110 lg:rounded-lg max-lg:border-b lg:border border-line bg-white overflow-hidden">
        <div className={`${opened ? 'max-lg:hidden' : ''} p-3 flex flex-col xl:flex-row-reverse xl:items-center gap-2.5 border-b border-line`}>
          <label className="relative block xl:w-75">
            <span className="sr-only">Search orders</span>
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-soft" />
            <DebouncedInput
              type="search"
              id="orders-search"
              value={search}
              maxLength={100}
              placeholder="Order number, name or email"
              onCommit={(value) => changeParams({ search: value.trim(), status: undefined, page: undefined, order: undefined }, true)}
              className="w-full h-10 pl-9 pr-3 rounded-md border border-field bg-white text-sm text-ink placeholder:text-ink-soft"
            />
          </label>
          <div className="flex-1 flex gap-1 overflow-x-auto [scrollbar-width:none]">{TABS.map(renderTab)}</div>
        </div>

        {customerId && (
          <p className={`${opened ? 'max-lg:hidden' : ''} px-4 py-2.5 bg-page border-b border-line text-sm text-ink-soft`}>
            Only orders of <span className="font-semibold text-ink wrap-anywhere">{orders[0]?.userEmail ?? 'this customer'}</span>.{' '}
            <button
              type="button"
              id="admin-orders-show-all"
              onClick={() => setSearchParams({ status: ALL_TAB.value })}
              className="font-semibold text-brand hover:underline cursor-pointer"
            >
              Show all orders
            </button>
          </p>
        )}

        <div className="flex-1 min-h-0 grid lg:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[372px_minmax(0,1fr)]">
          <div className={`${opened ? 'hidden lg:flex' : 'flex'} flex-col min-h-0 min-w-0 lg:border-r border-line`}>
            <div className="flex-1 min-h-0 overflow-y-auto">
              {isLoading && <div className="p-4 space-y-3"><Skeleton className="h-14 w-full" count={4} /></div>}
              {isError && !data && <p className="p-4 text-sm text-alert-ink">Failed to load orders.</p>}
              {data?.totalCount === 0 && (
                <p className="p-4 text-sm text-ink-soft">{narrowed ? 'No orders match.' : tab.empty}</p>
              )}
              <ul id="admin-orders" className="divide-y divide-line">{orders.map(renderOrder)}</ul>
            </div>
            {lastPage > 1 && (
              <div className="px-3.5 py-2.5 border-t border-line">
                <Pagination
                  compact
                  page={page}
                  totalCount={data?.totalCount ?? 0}
                  pageSize={PAGE_SIZE}
                  onPageChange={(next) => changeParams({ page: String(next), order: undefined })}
                />
              </div>
            )}
          </div>

          <div className={`${opened ? 'flex' : 'hidden lg:flex'} flex-col min-h-0 min-w-0`}>
            {shown && (
              <AdminOrderView
                key={shown.id}
                order={shown}
                customerShown={customerId !== undefined}
                onBack={() => changeParams({ order: undefined })}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminOrdersPage;
