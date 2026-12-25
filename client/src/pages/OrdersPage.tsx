import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { getOrders } from '../api/orders';
import OrderCard from '../components/orders/OrderCard';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import { BoxIcon } from '../components/ui/icons';
import Pagination from '../components/ui/Pagination';
import Skeleton from '../components/ui/Skeleton';

const PAGE_SIZE = 10;
const PAYMENT_CONFIRMATION_WINDOW_MS = 30_000;
const UNPAID_REFRESH_MS = 30_000;

const OrdersPage: React.FC = () => {
  const [page, setPage] = useState(1);
  const [searchParams, setSearchParams] = useSearchParams();
  const [paymentReturn] = useState(() => searchParams.get('payment'));
  const [awaitingPaymentUntil] = useState(() =>
    paymentReturn === 'success' ? Date.now() + PAYMENT_CONFIRMATION_WINDOW_MS : 0);

  useEffect(() => {
    if (!paymentReturn) return;

    if (paymentReturn === 'success') {
      toast.success('Payment received. Your order will be marked as paid in a moment.', { id: 'payment-return' });
    } else if (paymentReturn === 'cancelled') {
      toast('Payment cancelled. You can still pay from this page until the deadline.', { id: 'payment-return' });
    }

    setSearchParams({}, { replace: true });
  }, [paymentReturn, setSearchParams]);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['orders', page],
    queryFn: () => getOrders(page, PAGE_SIZE),
    refetchInterval: (query) => {
      const hasUnpaid = query.state.data?.items.some((order) => order.status === 0) ?? false;
      if (!hasUnpaid) return false;
      return Date.now() < awaitingPaymentUntil ? 3000 : UNPAID_REFRESH_MS;
    },
  });

  const renderOrders = () => {
    if (isLoading) {
      return (
        <div className="space-y-3">
          <Skeleton className="h-28 w-full" count={3} />
        </div>
      );
    }

    if (isError && !data) {
      return <EmptyState title="Your orders could not be loaded" description="Refresh the page to try again." />;
    }

    if (!data || data.items.length === 0) {
      return (
        <EmptyState
          icon={<BoxIcon className="w-8 h-8" />}
          title="No orders yet"
          description="Parts you order will show up here."
          action={
            <Link to="/" id="orders-browse-btn">
              <Button>Browse catalog</Button>
            </Link>
          }
        />
      );
    }

    return (
      <>
        <ul className="space-y-3">
          {data.items.map((order) => <OrderCard key={order.id} order={order} />)}
        </ul>
        <Pagination page={page} totalCount={data.totalCount} pageSize={PAGE_SIZE} onPageChange={setPage} />
      </>
    );
  };

  const totalCount = data?.totalCount ?? 0;

  return (
    <div className="page-enter max-w-250 mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-baseline gap-3.5 mb-4">
        <h1 className="label-heading text-[30px]">My orders</h1>
        {totalCount > 0 && (
          <span className="text-sm text-ink-soft">{totalCount} {totalCount === 1 ? 'order' : 'orders'}</span>
        )}
      </div>
      {renderOrders()}
    </div>
  );
};

export default OrdersPage;
