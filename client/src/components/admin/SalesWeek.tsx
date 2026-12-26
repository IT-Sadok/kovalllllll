import React from 'react';
import type { DailySales } from '../../types';
import OverviewCard from './OverviewCard';

const BAR_HEIGHT_PX = 92;

const formatDollars = (value: number) => `$${Math.round(value).toLocaleString('en-US')}`;

const formatWeekday = (dayStart: string) => new Date(dayStart).toLocaleDateString('en-US', { weekday: 'short' });

const SalesWeek: React.FC<{ sales: DailySales[] }> = ({ sales }) => {
  const total = sales.reduce((sum, day) => sum + day.total, 0);
  const orderCount = sales.reduce((sum, day) => sum + day.orderCount, 0);
  const best = Math.max(...sales.map((day) => day.total));

  const barHeight = (value: number) => {
    if (value === 0) return 2;
    return Math.max(4, Math.round((value / best) * BAR_HEIGHT_PX));
  };

  return (
    <OverviewCard title="Sales, last 7 days">
      <p className="flex flex-wrap items-baseline gap-x-3">
        <span className="label-number text-[34px] text-brand">{formatDollars(total)}</span>
        <span className="text-ink-soft">{orderCount} paid {orderCount === 1 ? 'order' : 'orders'}</span>
      </p>
      <ol className="mt-4 h-39 grid grid-cols-7 items-end gap-1.5 sm:gap-3 text-[13px] text-ink-soft">
        {sales.map((day, index) => {
          const today = index === sales.length - 1;

          return (
            <li key={day.dayStart} className="flex flex-col items-center gap-1">
              <span className="max-sm:text-xs tabular-nums">{formatDollars(day.total)}</span>
              <span
                className={`w-full rounded-t-[3px] ${today ? 'bg-fit' : 'bg-brand'}`}
                style={{ height: barHeight(day.total) }}
              />
              <span>{today ? 'Today' : formatWeekday(day.dayStart)}</span>
            </li>
          );
        })}
      </ol>
    </OverviewCard>
  );
};

export default SalesWeek;
