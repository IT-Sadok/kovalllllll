import React from 'react';
import type { LinkState, useBuild } from '../../hooks/useBuild';
import type { ComponentType } from '../../types';
import { issueHeadline } from '../../utils/buildIssues';
import { BROKEN_ROW_CLASS } from '../../utils/linkClass';
import { formatMoney } from '../../utils/money';
import { SLOT_NAMES, inSentence } from '../../utils/specLabel';
import StationMark from './StationMark';

interface ExtraLineProps {
  title: string;
  slots: { slot: ComponentType; hint: string }[];
  build: ReturnType<typeof useBuild>;
  onChoose: (slot: ComponentType) => void;
  onRemove: (slot: ComponentType) => void;
}

const LINE_CLASS: Record<LinkState, string> = {
  open: 'top-[10.5px] h-[5px] bg-[#aab8e6]',
  solid: 'top-[10.5px] h-[5px] bg-brand',
  broken: `top-[9.5px] h-[7px] ${BROKEN_ROW_CLASS}`,
};

const linkButton = 'text-sm font-semibold text-brand hover:underline cursor-pointer';

const ExtraLine: React.FC<ExtraLineProps> = ({ title, slots, build, onChoose, onRemove }) => (
  <section aria-label={title}>
    <h2 className="text-[17px] font-bold mb-3">{title}</h2>
    <ul className="flex flex-col sm:flex-row gap-y-4">
      {slots.map(({ slot, hint }, index) => {
        const part = build.parts[slot];
        const product = build.products[slot];
        const name = SLOT_NAMES[slot];
        const next = slots[index + 1];
        const isIncluded = slot === 'Camera' && build.cameraIncluded;
        return (
          <li key={slot} id={`slot-${slot}`} className="relative sm:w-49 sm:pr-5 max-sm:pl-10">
            {next && (
              <span aria-hidden="true" className={`max-sm:hidden absolute left-6 right-0 ${LINE_CLASS[build.linkBetween(slot, next.slot)]}`} />
            )}
            <StationMark state={build.stateOf(slot)} className="relative z-10 max-sm:absolute max-sm:left-0 ring-3 ring-page" />
            <div className="sm:mt-2">
              <h3 className="text-[15px] font-semibold">{name}</h3>
              {!part && isIncluded ? (
                <p className="text-sm text-ink-soft">Included with your video transmitter</p>
              ) : !part ? (
                <>
                  <p className="text-sm text-ink-soft">{hint}</p>
                  <button type="button" onClick={() => onChoose(slot)} id={`slot-choose-${slot}`} className={linkButton}>Choose {inSentence(name)}</button>
                </>
              ) : (
                <>
                  {build.unavailable.includes(slot) ? (
                    <p className="text-sm font-semibold text-alert-ink">No longer available. Choose another one.</p>
                  ) : (
                    <p className="text-sm text-ink-soft line-clamp-2" title={product?.name}>{product?.group?.name ?? product?.name ?? 'Loading…'}</p>
                  )}
                  {product && <p className="text-sm font-bold tabular-nums">{formatMoney(product.price * part.quantity)}</p>}
                  {build.problems.filter((issue) => issue.slot === slot).map((issue) => (
                    <p key={issue.code} className="text-sm font-semibold text-alert-ink">{issueHeadline(issue, slot, issue.otherSlot)}</p>
                  ))}
                  {build.warnings.filter((issue) => issue.slot === slot).map((issue) => (
                    <p key={issue.code} className="text-sm">{issue.message}</p>
                  ))}
                  <div className="flex gap-3">
                    <button type="button" onClick={() => onChoose(slot)} id={`slot-choose-${slot}`} aria-label={`Change ${inSentence(name)}`} className={linkButton}>Change</button>
                    <button type="button" onClick={() => onRemove(slot)} id={`slot-remove-${slot}`} aria-label={`Remove ${inSentence(name)}`} className="text-sm text-ink-soft hover:text-alert-ink hover:underline cursor-pointer">Remove</button>
                  </div>
                </>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  </section>
);

export default ExtraLine;
