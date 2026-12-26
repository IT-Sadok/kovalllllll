import React from 'react';
import { Link } from 'react-router-dom';
import type { Overview } from '../../types';
import OverviewCard from './OverviewCard';

const OrdersInProgress: React.FC<{ overview: Overview }> = ({ overview }) => {
  const { newOrders, paidOrders, sentOrders } = overview;
  const stops = [
    { status: 0, label: 'New', hint: 'Not paid yet', count: newOrders },
    { status: 1, label: 'Paid', hint: 'Ready to send', count: paidOrders },
    { status: 2, label: 'Sent', hint: 'On the way', count: sentOrders },
  ];

  return (
    <OverviewCard title="Orders in progress" link={{ to: '/admin/orders?status=all', label: 'All orders' }}>
      <div className="flex flex-col md:flex-row md:items-center gap-4 md:gap-9">
        <ol className="flex-1 flex">
          {stops.map((stop, index) => (
            <li key={stop.label} className="relative flex-1">
              {index > 0 && <span className="absolute right-1/2 top-5.25 w-full h-1.5 bg-brand" />}
              <Link
                to={`/admin/orders?status=${stop.status}`}
                className="group relative z-1 w-fit mx-auto flex flex-col items-center rounded-md text-center"
              >
                <span
                  className={`min-w-12 h-12 px-2 mb-1.5 flex items-center justify-center rounded-full border-4 border-brand text-xl font-extrabold ${
                    stop.status === 1 && stop.count > 0 ? 'bg-fit text-ink' : 'bg-white text-brand'
                  }`}
                >
                  {stop.count}
                </span>
                <span className="font-bold group-hover:underline">{stop.label}</span>
                <span className="text-[13px] sm:text-sm text-ink-soft">{stop.hint}</span>
              </Link>
            </li>
          ))}
        </ol>
        {paidOrders > 0 && (
          <Link
            to="/admin/orders?status=1"
            id="overview-send-orders"
            className="px-5.5 py-3 rounded-md bg-fit hover:bg-fit-dark text-center font-bold transition-colors"
          >
            Open {paidOrders} {paidOrders === 1 ? 'order' : 'orders'} to send
          </Link>
        )}
      </div>
    </OverviewCard>
  );
};

export default OrdersInProgress;
