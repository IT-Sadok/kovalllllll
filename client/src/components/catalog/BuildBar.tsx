import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CONTROL_SLOTS, VIDEO_SLOTS, type StationState, type useBuild } from '../../hooks/useBuild';
import type { ComponentType } from '../../types';
import { comparedValues, issueHeadline } from '../../utils/buildIssues';
import { buildStatus, buildTotal } from '../../utils/buildStatus';
import { LINK_CLASS } from '../../utils/linkClass';
import { CATEGORY_PLURALS, SLOT_NAMES, inSentence } from '../../utils/specLabel';
import StationMark from '../builder/StationMark';
import Button from '../ui/Button';
import { PlusIcon } from '../ui/icons';
import Modal from '../ui/Modal';

interface BuildBarProps {
  build: ReturnType<typeof useBuild>;
  onShowCategory: (slot: ComponentType) => void;
  onShowFitting: (slot: ComponentType) => void;
}

const DOT_CLASS: Record<StationState, string> = {
  empty: 'bg-white border-2 border-brand',
  ok: 'bg-fit',
  warning: 'bg-white border-2 border-fit-dark',
  unknown: 'bg-white border-2 border-field',
  error: 'bg-alert',
};

const EXTRA_SLOTS = [...CONTROL_SLOTS, ...VIDEO_SLOTS];

const BuildBar: React.FC<BuildBarProps> = ({ build, onShowCategory, onShowFitting }) => {
  const [open, setOpen] = useState(false);
  const { parts, products, check, problems, missingSlots, coreSlots, stateOf, linkBetween } = build;

  const status = buildStatus(build);
  const total = buildTotal(build);
  const problem = problems[0];
  const next = missingSlots[0];
  const chosenExtras = EXTRA_SLOTS.filter((slot) => parts[slot]).length;
  const chosenCore = coreSlots.length - missingSlots.length;

  const go = (show: (slot: ComponentType) => void, slot: ComponentType) => {
    setOpen(false);
    show(slot);
  };

  const partName = (slot: ComponentType) => {
    if (!parts[slot]) return 'Choose';
    if (build.unavailable.includes(slot)) return 'No longer available';
    return products[slot]?.group?.name ?? products[slot]?.name ?? 'Loading…';
  };

  const conflictOf = (slot: ComponentType) => {
    const issue = problems.find((candidate) => candidate.slot === slot);
    if (!issue?.otherSlot) return null;
    return comparedValues(issue, products[slot]?.spec, products[issue.otherSlot]?.spec);
  };

  return (
    <>
      <button
        type="button"
        id="build-bar"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="xl:hidden fixed inset-x-0 bottom-0 z-30 flex items-center gap-3.5 border-t border-line bg-white px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] text-left shadow-[0_-6px_18px_rgba(16,24,58,0.12)] cursor-pointer"
      >
        <span className="sr-only">Your build:</span>
        <span className="flex-1 min-w-0">
          <span aria-hidden="true" className="flex items-center h-3.5">
            {coreSlots.map((slot, index) => (
              <React.Fragment key={slot}>
                {index > 0 && <span className={`w-2.5 h-1 ${linkBetween(coreSlots[index - 1], slot) === 'solid' ? 'bg-brand' : 'bg-line'}`} />}
                <span className={`w-3.5 h-3.5 rounded-full ${DOT_CLASS[stateOf(slot)]}`} />
              </React.Fragment>
            ))}
          </span>
          <span className={`mt-1 block text-[13px] font-semibold leading-4 ${problem ? 'text-alert-ink' : ''}`}>{status}</span>
        </span>
        <span className="text-xl font-extrabold tabular-nums">{total}</span>
        <span className="w-11 h-11 flex flex-none items-center justify-center rounded-md bg-fit">
          <svg className="w-5 h-5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m3.5 10 4.5-4.5 4.5 4.5" />
          </svg>
        </span>
      </button>

      <Modal isOpen={open} onClose={() => setOpen(false)} title="Your build" size="xl" light bottom>
        <p className="mb-3 text-sm text-ink-soft">{chosenCore + chosenExtras} of {coreSlots.length + EXTRA_SLOTS.length} parts</p>

        <ol>
          {coreSlots.map((slot, index) => {
            const following = coreSlots[index + 1];
            const state = stateOf(slot);
            const conflict = conflictOf(slot);
            return (
              <li key={slot} className="relative">
                {following && <span aria-hidden="true" className={`absolute left-[9.5px] top-3 -bottom-3 w-[7px] ${LINK_CLASS[linkBetween(slot, following)]}`} />}
                <button
                  type="button"
                  id={`sheet-station-${slot}`}
                  onClick={() => go(onShowCategory, slot)}
                  className="group w-full min-h-13 flex items-start gap-3 text-left cursor-pointer"
                >
                  <StationMark state={state} className="relative z-10 ring-3 ring-white" />
                  <span className="flex-1 min-w-0">
                    <span className={`block text-[15px] font-bold leading-5 group-hover:text-brand ${state === 'error' ? 'text-alert-ink' : ''}`}>{SLOT_NAMES[slot]}</span>
                    <span className="block truncate text-[13px] leading-4 text-ink-soft">{partName(slot)}</span>
                  </span>
                  {conflict && (
                    <span className="flex-none rounded bg-alert px-2 py-1.5 text-[13px] font-bold leading-none text-white whitespace-nowrap">
                      {conflict[0]} ≠ {conflict[1]}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ol>

        <p className={`mt-1 text-[15px] font-semibold ${problem ? 'text-alert-ink' : ''}`}>
          {problem ? issueHeadline(problem, problem.slot, problem.otherSlot) : status}
        </p>
        {problem && (
          <Button size="sm" fullWidth className="mt-2.5 h-11" onClick={() => go(onShowFitting, problem.slot)} id="sheet-show-fitting">
            Show {inSentence(CATEGORY_PLURALS[problem.slot])} that fit
          </Button>
        )}
        {!problem && next && (
          <Button size="sm" fullWidth className="mt-2.5 h-11" onClick={() => go(onShowCategory, next)} id="sheet-next">
            Choose {inSentence(CATEGORY_PLURALS[next])}
          </Button>
        )}

        <Link to="/builder" className="mt-4 pt-3.5 flex items-center gap-2.5 border-t border-line text-sm font-semibold hover:text-brand">
          <span className="w-6.5 h-6.5 flex items-center justify-center rounded-full border-2 border-brand text-brand"><PlusIcon /></span>
          {chosenExtras === 0 ? 'Add radio and video gear' : `Radio and video gear: ${chosenExtras} of ${EXTRA_SLOTS.length}`}
        </Link>

        <div className="mt-3.5 flex items-baseline justify-between">
          <span className="text-2xl font-extrabold tabular-nums">{total}</span>
          {check?.weight.allUpGrams != null && <span className="text-sm text-ink-soft">{check.weight.allUpGrams} g take-off</span>}
        </div>
        <Link to="/builder" id="sheet-open-builder" className="mt-2.5 h-11 flex items-center justify-center rounded-md bg-fit hover:bg-fit-dark text-sm font-bold transition-colors">
          Open builder
        </Link>
      </Modal>
    </>
  );
};

export default BuildBar;
