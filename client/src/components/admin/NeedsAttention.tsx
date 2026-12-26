import React from 'react';
import { Link } from 'react-router-dom';
import type { Overview } from '../../types';
import { formatDuration } from '../../utils/timeAgo';
import OverviewCard from './OverviewCard';

const NeedsAttention: React.FC<{ overview: Overview }> = ({ overview }) => {
  const { waitingConversations, longestWaitingSince, productsWithoutSpec, outOfStockProducts } = overview;
  const tasks = [
    {
      id: 'support',
      count: waitingConversations,
      title: waitingConversations === 1 ? 'Conversation without an answer' : 'Conversations without an answer',
      hint: longestWaitingSince ? `Longest wait: ${formatDuration(longestWaitingSince)}` : '',
      to: '/admin/support',
      action: 'Reply',
    },
    {
      id: 'spec',
      count: productsWithoutSpec,
      title: productsWithoutSpec === 1 ? 'Product without a spec' : 'Products without a spec',
      hint: 'Compatibility cannot be checked',
      to: '/admin/products?review=1',
      action: 'Fill in',
    },
    {
      id: 'stock',
      count: outOfStockProducts,
      title: outOfStockProducts === 1 ? 'Product out of stock' : 'Products out of stock',
      hint: 'Customers cannot order',
      to: '/admin/warehouse',
      action: 'Restock',
    },
  ].filter((task) => task.count > 0);

  return (
    <OverviewCard title="Needs attention">
      {tasks.length === 0 && <p className="text-ink-soft">Nothing is waiting for you.</p>}
      <ul className="divide-y divide-line">
        {tasks.map((task) => (
          <li key={task.id} className="py-3 flex items-center gap-3 sm:gap-4">
            <span className="label-number shrink-0 min-w-14.5 h-12.5 px-2 flex items-center justify-center rounded-md bg-pale text-brand text-2xl">
              {task.count}
            </span>
            <p className="flex-1 min-w-0 font-semibold leading-tight">
              {task.title}
              <span className="block mt-0.5 text-sm font-normal text-ink-soft">{task.hint}</span>
            </p>
            <Link
              to={task.to}
              id={`overview-${task.id}`}
              className="px-3.5 py-2 rounded-md border border-field text-sm font-semibold text-brand hover:border-brand hover:bg-pale whitespace-nowrap transition-colors"
            >
              {task.action}
            </Link>
          </li>
        ))}
      </ul>
    </OverviewCard>
  );
};

export default NeedsAttention;
