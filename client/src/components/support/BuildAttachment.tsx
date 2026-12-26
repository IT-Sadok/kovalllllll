import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { checkBuild } from '../../api/builds';
import type { BuildCheck, SupportBuild } from '../../types';
import { thumbnailUrl } from '../../utils/images';
import { formatMoney } from '../../utils/money';
import { CheckIcon, WarningIcon } from '../ui/icons';

const MAX_THUMBNAILS = 4;

const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`;

const summarize = (check: BuildCheck): string => {
  const errors = check.issues.filter((issue) => issue.severity === 'Error');
  // Only a missing part has no product to point at.
  const missing = errors.filter((issue) => issue.productIds.length === 0).length;
  const problems = errors.length - missing;
  const warnings = check.issues.filter((issue) => issue.severity === 'Warning').length;

  const facts: string[] = [];
  if (problems > 0) facts.push(plural(problems, 'problem'));
  if (warnings > 0) facts.push(plural(warnings, 'warning'));
  if (missing > 0) facts.push(`${plural(missing, 'part')} missing`);
  return facts.length > 0 ? facts.join(', ') : 'No problems found';
};

const BuildAttachment: React.FC<{ build: SupportBuild }> = ({ build }) => {
  const [open, setOpen] = useState(false);
  const available = build.items.filter((item) => item.isAvailable);
  const items = available.map(({ productId, quantity }) => ({ productId, quantity }));
  const { data: check, isError, isLoading } = useQuery({
    queryKey: ['build-check', items],
    queryFn: () => checkBuild(items),
    enabled: items.length > 0,
  });

  const unavailableCount = build.items.length - available.length;
  const issues = check?.issues.filter((issue) => issue.severity !== 'Info') ?? [];
  const pictures = build.items.filter((item) => item.imageUrl).slice(0, MAX_THUMBNAILS);

  return (
    <div className="rounded-md border border-line bg-white px-3 py-2.5 text-ink">
      <p className="text-[13px] text-ink-soft">Build</p>
      <p className="font-bold wrap-anywhere">{build.name ?? plural(build.items.length, 'part')}</p>
      <div className="mt-1.5 flex gap-2">
        {pictures.map((item) => (
          <img
            key={item.productId}
            src={thumbnailUrl(item.imageUrl!, 120)}
            alt=""
            loading="lazy"
            className="w-11 h-11 object-contain"
          />
        ))}
      </div>
      {check && (
        <p className="mt-1.5 flex items-center gap-2 text-[13px]">
          <span className={`shrink-0 w-4.5 h-4.5 flex items-center justify-center rounded-full ${issues.length > 0 ? 'bg-fit' : 'bg-pale text-brand'}`}>
            {issues.length > 0 ? <WarningIcon className="w-3 h-3" /> : <CheckIcon className="w-3 h-3" />}
          </span>
          {summarize(check)}
        </p>
      )}
      {isLoading && <p className="mt-1.5 text-[13px] text-ink-soft">Checking…</p>}
      {isError && !check && <p className="mt-1.5 text-[13px] text-alert-ink">The build couldn’t be checked.</p>}
      {unavailableCount > 0 && (
        <p className="mt-1.5 text-[13px] text-alert-ink">{plural(unavailableCount, 'part')} no longer sold.</p>
      )}

      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="mt-1.5 text-[13px] font-semibold text-brand hover:underline cursor-pointer"
      >
        {open ? 'Hide parts' : 'Show parts'}
      </button>
      {open && (
        <>
          <ul className="mt-1.5 border-t border-line divide-y divide-line">
            {build.items.map((item) => (
              <li key={item.productId} className="flex justify-between gap-3 py-1.5 text-[13px]">
                <span className="min-w-0 wrap-anywhere">
                  {item.quantity > 1 && `${item.quantity} × `}
                  {item.isAvailable ? (
                    <Link to={`/products/${item.productId}`} className="text-brand hover:underline">{item.productName}</Link>
                  ) : (
                    `${item.productName} (no longer sold)`
                  )}
                </span>
                <span className="tabular-nums">{formatMoney(item.price * item.quantity)}</span>
              </li>
            ))}
          </ul>
          {issues.length > 0 && (
            <ul className="mt-1 border-t border-line pt-2 pl-4 list-disc space-y-1 text-[13px]">
              {issues.map((issue) => <li key={`${issue.code}-${issue.productIds.join('-')}`}>{issue.message}</li>)}
            </ul>
          )}
        </>
      )}
    </div>
  );
};

export default BuildAttachment;
