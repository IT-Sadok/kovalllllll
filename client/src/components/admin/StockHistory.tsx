import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getStockChanges } from '../../api/admin';
import type { StockChange } from '../../types';
import { formatDay, formatTime } from '../../utils/chatTime';
import { orderNumber } from '../../utils/orderNumber';
import { formatChange, STOCK_REASON_LABELS } from '../../utils/stock';
import Pagination from '../ui/Pagination';
import Skeleton from '../ui/Skeleton';

const PAGE_SIZE = 10;

const StockHistory: React.FC<{ itemId: string }> = ({ itemId }) => {
  const [page, setPage] = useState(1);
  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin', 'stock', 'changes', itemId, page],
    queryFn: () => getStockChanges(itemId, page, PAGE_SIZE),
  });

  const renderTitle = (change: StockChange) => {
    if (!change.orderId) return STOCK_REASON_LABELS[change.reason];

    const number = orderNumber(change.orderId);
    return (
      <>
        Order{' '}
        <Link to={`/admin/orders?search=${number}`} className="font-semibold text-brand hover:underline">{number}</Link>
        {change.reason === 'OrderCancelled' && ' cancelled'}
      </>
    );
  };

  return (
    <section aria-label="Stock history" className="px-4 xl:px-4.5 py-4">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="label-heading text-[17px]">History</h3>
        {data && data.totalCount > 0 && <span className="text-[13px] text-ink-soft">Free after</span>}
      </div>
      {isLoading && <div className="mt-3 space-y-3"><Skeleton className="h-11 w-full" count={3} /></div>}
      {isError && !data && <p className="mt-2 text-sm text-alert-ink">Failed to load the history.</p>}
      {data?.totalCount === 0 && <p className="mt-2 text-sm text-ink-soft">No changes recorded yet.</p>}
      <ul id="stock-history" className="divide-y divide-line">
        {data?.items.map((change) => (
          <li key={change.id} className="py-2.75 grid grid-cols-[40px_minmax(0,1fr)_auto] items-baseline gap-2.5 text-[15px]">
            <span className={`font-extrabold tabular-nums ${change.change > 0 ? 'text-brand' : ''}`}>{formatChange(change.change)}</span>
            <div className="min-w-0">
              <p>{renderTitle(change)}</p>
              <p className="text-[13px] text-ink-soft wrap-anywhere">
                {change.person && `${change.person}, `}{formatDay(change.createdAt)}, {formatTime(change.createdAt)}
              </p>
            </div>
            <span className="font-semibold text-ink-soft tabular-nums">{change.quantityAfter}</span>
          </li>
        ))}
      </ul>
      {data && <Pagination compact page={page} totalCount={data.totalCount} pageSize={PAGE_SIZE} onPageChange={setPage} />}
    </section>
  );
};

export default StockHistory;
