import React from 'react';
import { Link } from 'react-router-dom';
import { CONTROL_SLOTS, VIDEO_SLOTS, type BuildIssue, type StationState, type useBuild } from '../../hooks/useBuild';
import type { ComponentType } from '../../types';
import { comparedValues, issueHeadline } from '../../utils/buildIssues';
import { buildTotal } from '../../utils/buildStatus';
import { CATEGORY_PLURALS, SLOT_NAMES, inSentence } from '../../utils/specLabel';
import StationMark from '../builder/StationMark';
import { PlusIcon } from '../ui/icons';

type Build = ReturnType<typeof useBuild>;

interface BuildPanelProps {
  build: Build;
  onShowCategory: (slot: ComponentType) => void;
  onShowFitting: (slot: ComponentType) => void;
}

interface Station {
  slots: ComponentType[];
  name: string;
  x: number;
  y: number;
  width: number;
}

const LINKS = [
  { from: 0, to: 1, path: 'M152 24V40L134 58H36L18 76V126', pill: { x: 74, y: 58 } },
  { from: 0, to: 2, path: 'M152 24V40L170 58V126', pill: { x: 190, y: 88 } },
  { from: 1, to: 3, path: 'M18 126V204', pill: { x: 62, y: 166 } },
  { from: 2, to: 4, path: 'M170 126V204', pill: { x: 190, y: 166 } },
];

const LINK_STYLE = {
  open: { stroke: 'var(--color-line)' },
  solid: { stroke: 'var(--color-brand)' },
  broken: { stroke: 'var(--color-alert)', strokeDasharray: '1 12' },
};

const BuildPanel: React.FC<BuildPanelProps> = ({ build, onShowCategory, onShowFitting }) => {
  const { parts, products, check, isFetching, isError, problems, warnings, missingSlots, coreSlots, stateOf } = build;
  const boards = coreSlots.filter((slot) => slot === 'Stack' || slot === 'FlightController' || slot === 'Esc');
  const separate = !boards.includes('Stack');

  const stations: Station[] = [
    { slots: ['Frame'], name: 'Frame', x: 152, y: 24, width: 150 },
    { slots: ['Motor'], name: 'Motors', x: 18, y: 126, width: 132 },
    { slots: boards, name: separate ? 'FC and ESC' : 'Stack', x: 170, y: 126, width: 132 },
    { slots: ['Propeller'], name: 'Props', x: 18, y: 204, width: 132 },
    { slots: ['Battery'], name: 'Battery', x: 170, y: 204, width: 132 },
  ];

  const stationState = ({ slots }: Station): StationState => {
    const states = slots.map(stateOf);
    return (['error', 'empty', 'unknown', 'warning'] as const).find((state) => states.includes(state)) ?? 'ok';
  };

  const stationDetail = (station: Station) => {
    const missing = station.slots.find((slot) => !parts[slot]);
    if (missing) return separate && station.slots.length > 1 ? `Add ${SLOT_NAMES[missing]}` : 'Choose';
    const product = products[station.slots[0]];
    return product?.group?.name ?? product?.name ?? '';
  };

  const links = LINKS.map((link) => {
    const [from, to] = [stations[link.from], stations[link.to]];
    const issue = problems.find(({ slot, otherSlot }) =>
      otherSlot && ((from.slots.includes(slot) && to.slots.includes(otherSlot)) || (to.slots.includes(slot) && from.slots.includes(otherSlot))));
    const open = [from, to].some((station) => ['empty', 'unknown'].includes(stationState(station)));
    return { ...link, issue, style: issue ? 'broken' as const : open ? 'open' as const : 'solid' as const };
  });

  const compared = (issue: BuildIssue) =>
    comparedValues(issue, products[issue.slot]?.spec, issue.otherSlot && products[issue.otherSlot]?.spec);

  const extraSlots = [...CONTROL_SLOTS, ...VIDEO_SLOTS];
  const extraCount = extraSlots.filter((slot) => parts[slot]).length;
  const totalSlots = coreSlots.length + extraSlots.length;
  const problem = problems[0];
  const next = missingSlots[0];
  const checkFailed = isError && !check;

  const verdict = () => {
    if (isFetching) return 'Checking your build…';
    if (coreSlots.some((slot) => stateOf(slot) === 'unknown')) return 'Some core parts couldn’t be checked';
    if (warnings.length > 0) return `Compatible, ${warnings.length} ${warnings.length === 1 ? 'thing' : 'things'} to check`;
    return 'The core parts fit together';
  };

  return (
    <section id="build-panel" aria-labelledby="build-panel-title" className="rounded-lg border border-line bg-white p-4">
      <div className="flex items-baseline justify-between mb-3">
        <h2 id="build-panel-title" className="label-heading text-xl">Your build</h2>
        <span className="text-sm text-ink-soft">{totalSlots - missingSlots.length - (extraSlots.length - extraCount)} of {totalSlots} parts</span>
      </div>

      <div className="relative w-[302px] h-[232px]">
        <svg className="absolute inset-0" width="302" height="232" viewBox="0 0 302 232" fill="none" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {(['open', 'solid', 'broken'] as const).flatMap((style) =>
            links.filter((link) => link.style === style).map((link) => <path key={link.path} d={link.path} {...LINK_STYLE[style]} />))}
        </svg>
        {links.map(({ issue, pill, path }) => {
          const values = issue && compared(issue);
          return values && (
            <span
              key={path}
              className="absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded bg-alert text-white text-[13px] font-bold leading-none px-1.5 py-1.5 ring-3 ring-white whitespace-nowrap"
              style={{ left: pill.x, top: pill.y }}
            >
              {values[0]} ≠ {values[1]}
            </span>
          );
        })}
        {stations.map((station) => {
          const state = stationState(station);
          const target = station.slots.find((slot) => !parts[slot]) ?? station.slots[0];
          return (
            <button
              key={station.name}
              type="button"
              id={`station-${target}`}
              title={products[station.slots[0]]?.name}
              onClick={() => onShowCategory(target)}
              className="group absolute flex items-start gap-2 text-left cursor-pointer rounded-md"
              style={{ left: station.x - 13, top: station.y - 13, width: station.width }}
            >
              <StationMark state={state} className="ring-3 ring-white" />
              <span className="min-w-0 -mt-0.5">
                <span className={`block text-[15px] font-bold leading-5 group-hover:text-brand ${state === 'error' ? 'text-alert-ink' : ''}`}>{station.name}</span>
                <span className="block text-[13px] leading-4 text-ink-soft truncate">{stationDetail(station)}</span>
              </span>
            </button>
          );
        })}
      </div>

      {checkFailed ? (
        <p role="alert" className="mt-2 text-[15px] font-semibold text-alert-ink">Your build couldn’t be checked</p>
      ) : problem ? (
        <div className="mt-2" id="build-panel-problem">
          <p className="text-[15px] font-semibold text-alert-ink">{issueHeadline(problem, problem.slot, problem.otherSlot)}</p>
          <button type="button" onClick={() => onShowFitting(problem.slot)} className="mt-1 text-sm font-semibold text-brand hover:underline cursor-pointer">
            Show {inSentence(CATEGORY_PLURALS[problem.slot])} that fit
          </button>
          {problems.length > 1 && <p className="mt-1 text-sm text-ink-soft">{problems.length - 1} more to fix in the builder</p>}
        </div>
      ) : next ? (
        <button type="button" onClick={() => onShowCategory(next)} className="mt-2 text-sm font-semibold text-brand hover:underline cursor-pointer">
          Next: choose {inSentence(CATEGORY_PLURALS[next])}
        </button>
      ) : (
        <p role="status" className="mt-2 text-[15px] font-semibold">{verdict()}</p>
      )}

      <Link to="/builder" className="mt-4 pt-4 flex items-center gap-2.5 border-t border-line text-sm font-semibold hover:text-brand">
        <span className="w-6.5 h-6.5 flex items-center justify-center rounded-full border-2 border-brand text-brand"><PlusIcon /></span>
        {extraCount === 0 ? 'Add radio and video gear' : `Radio and video gear: ${extraCount} of ${extraSlots.length}`}
      </Link>

      <div className="mt-4 flex items-baseline justify-between">
        <span className="text-2xl font-extrabold tabular-nums" id="build-panel-total">{buildTotal(build)}</span>
        {check?.weight.allUpGrams != null && <span className="text-sm text-ink-soft">{check.weight.allUpGrams} g take-off</span>}
      </div>
      <Link
        to="/builder"
        id="build-panel-open"
        className="mt-3 h-11 flex items-center justify-center rounded-md bg-fit hover:bg-fit-dark text-sm font-bold transition-colors"
      >
        Open builder
      </Link>
    </section>
  );
};

export default BuildPanel;
