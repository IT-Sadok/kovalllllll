import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getOverview } from '../../api/overview';
import LastImport from '../../components/admin/LastImport';
import LatestOrders from '../../components/admin/LatestOrders';
import NeedsAttention from '../../components/admin/NeedsAttention';
import OrdersInProgress from '../../components/admin/OrdersInProgress';
import SalesWeek from '../../components/admin/SalesWeek';
import EmptyState from '../../components/ui/EmptyState';
import Skeleton from '../../components/ui/Skeleton';
import { isImportActive } from '../../utils/importStatus';

const REFRESH_MS = 60_000;
const IMPORT_REFRESH_MS = 3000;

const AdminOverviewPage: React.FC = () => {
  const { data: overview, isError } = useQuery({
    queryKey: ['admin', 'overview'],
    queryFn: getOverview,
    refetchOnMount: 'always',
    refetchInterval: (query) => (isImportActive(query.state.data?.lastImport) ? IMPORT_REFRESH_MS : REFRESH_MS),
  });

  const renderCards = () => {
    if (isError && !overview) {
      return <EmptyState title="The overview could not be loaded" description="Refresh the page to try again." />;
    }

    if (!overview) {
      return (
        <div className="space-y-5">
          <Skeleton className="h-44 w-full" />
          <Skeleton className="h-76 w-full" count={2} />
        </div>
      );
    }

    return (
      <div className="space-y-3.5 sm:space-y-5">
        <OrdersInProgress overview={overview} />
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3.5 sm:gap-5">
          <NeedsAttention overview={overview} />
          <SalesWeek sales={overview.sales} />
          <LatestOrders orders={overview.latestOrders} />
          <LastImport run={overview.lastImport} />
        </div>
      </div>
    );
  };

  return (
    <div className="page-enter max-w-300 mx-auto px-3.5 sm:px-8 pt-5 sm:pt-7 pb-10">
      <div className="flex items-center justify-between gap-4 mb-5">
        <div className="sm:flex items-baseline gap-3.5">
          <h1 className="label-heading text-[27px] sm:text-[32px]">Overview</h1>
          <p className="text-ink-soft">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
        </div>
        <Link
          to="/admin/products?new=1"
          id="overview-add-product"
          className="px-5 py-2.75 rounded-md bg-brand hover:bg-brand-dark text-white font-bold whitespace-nowrap transition-colors"
        >
          Add product
        </Link>
      </div>
      {renderCards()}
    </div>
  );
};

export default AdminOverviewPage;
