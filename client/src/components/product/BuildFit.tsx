import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useBuild, type BuildIssue, type LinkState, type StationState } from '../../hooks/useBuild';
import { BUILD_SLOTS, DEFAULT_QUANTITY, useBuilderStore } from '../../store/builderStore';
import type { ComponentType, Product } from '../../types';
import { comparedValues, issueHeadline } from '../../utils/buildIssues';
import { BROKEN_ROW_CLASS } from '../../utils/linkClass';
import { CATEGORY_PLURALS, SLOT_NAMES, inSentence, thisPart } from '../../utils/specLabel';
import { WORKS_WITH, sharedSpec } from '../../utils/worksWith';
import ComparedValues from '../builder/ComparedValues';
import StationMark from '../builder/StationMark';
import Button from '../ui/Button';
import { CheckIcon } from '../ui/icons';
import Skeleton from '../ui/Skeleton';

const UNCHECKED_CODES = [
  'missing_spec', 'motor_mount_unknown', 'prop_hub_unknown', 'radio_protocol_unknown', 'radio_band_unknown',
  'antenna_purpose_unknown', 'antenna_connector_unknown',
];
const DOUBTFUL_CODES = ['prop_undersized', 'antenna_connector'];

const LINE_CLASS: Record<LinkState, string> = {
  open: 'bg-line',
  solid: 'bg-brand',
  broken: BROKEN_ROW_CLASS,
};

const BuildFit: React.FC<{ product: Product; slot: ComponentType }> = ({ product, slot }) => {
  const navigate = useNavigate();
  const saved = useBuilderStore((state) => state.parts);
  const inBuild = saved[slot]?.productId === product.id;
  const quantity = saved[slot]?.quantity ?? DEFAULT_QUANTITY[slot] ?? 1;
  const build = useBuild({ ...saved, [slot]: { productId: product.id, quantity } });

  const involves = (issue: BuildIssue) => issue.slot === slot || issue.otherSlot === slot;
  const otherOf = (issue: BuildIssue) => (issue.slot === slot ? issue.otherSlot : issue.slot);
  const issues = build.issues.filter(involves);
  const problems = issues.filter((issue) => issue.severity === 'Error');
  const warnings = issues.filter((issue) => issue.severity === 'Warning');
  const unchecked = issues.filter((issue) => UNCHECKED_CODES.includes(issue.code));

  const related = BUILD_SLOTS.filter((other) =>
    other !== slot && saved[other] && (WORKS_WITH[slot].includes(other) || problems.some((issue) => otherOf(issue) === other)));
  if (related.length === 0) return null;

  if (build.isError) {
    return <p role="alert" className="border-t border-line pt-4.5 font-semibold text-alert-ink">Your build couldn’t be checked.</p>;
  }
  if (!build.check || build.isPlaceholderData) return <Skeleton className="h-32 w-full" />;

  const missingSpecs = build.issues.filter((issue) => issue.code === 'missing_spec' && related.includes(issue.slot));

  const linkTo = (other: ComponentType): LinkState => {
    if (problems.some((issue) => otherOf(issue) === other)) return 'broken';
    const isOpen = unchecked.some((issue) => issue.code === 'missing_spec' || otherOf(issue) === other);
    return isOpen || !build.products[other]?.spec ? 'open' : 'solid';
  };

  const isUnchecked = related.every((other) => linkTo(other) === 'open') || unchecked.length > 0;
  const isDoubtful = warnings.some((issue) => DOUBTFUL_CODES.includes(issue.code));

  const ownState = (): StationState => {
    if (problems.length > 0) return 'error';
    if (isUnchecked) return 'unknown';
    return inBuild ? 'ok' : 'empty';
  };

  const otherState = (other: ComponentType): StationState => (linkTo(other) === 'open' ? 'unknown' : 'ok');

  const heading = () => {
    if (problems.length > 0) return <span className="label-heading text-xl text-alert-ink">Doesn’t fit your build</span>;
    if (isUnchecked) return <span className="label-heading text-xl">Fit not confirmed</span>;
    if (isDoubtful) return <span className="label-heading text-xl">Worth a second look</span>;
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md bg-fit px-2.5 py-1 text-[15px] font-bold">
        <CheckIcon className="w-3.5 h-3.5" />
        Fits your build
      </span>
    );
  };

  const detailOf = (other: ComponentType) => {
    const part = build.products[other];
    const shared = part?.spec && linkTo(other) === 'solid' ? sharedSpec(part.spec, slot) : null;
    return shared ?? part?.group?.name ?? part?.name ?? 'No longer available';
  };

  const [first, ...rest] = related;
  const stations = [first, slot, ...rest];

  return (
    <section id="product-fit" aria-labelledby="product-fit-title" className="border-t border-line pt-4.5">
      <h2 id="product-fit-title">{heading()}</h2>
      <ol className="mt-3.5 grid grid-flow-col auto-cols-fr max-w-140">
        {stations.map((station, index) => {
          const next = stations[index + 1];
          const isOwn = station === slot;
          return (
            <li key={station} className="relative min-w-0 pr-3">
              {next && (
                <span aria-hidden="true" className={`absolute left-6.5 right-0 top-[9.5px] h-[7px] ${LINE_CLASS[linkTo(next === slot ? station : next)]}`} />
              )}
              <StationMark state={isOwn ? ownState() : otherState(station)} className="relative z-10 ring-3 ring-page" />
              <p className="mt-1.5 text-[15px] font-bold leading-5">{SLOT_NAMES[station]}</p>
              <p className="text-[13px] leading-4 text-ink-soft line-clamp-2 wrap-break-word">{isOwn ? 'This part' : detailOf(station)}</p>
            </li>
          );
        })}
      </ol>

      {problems.map((issue) => {
        const other = otherOf(issue);
        const values = comparedValues(issue, build.products[issue.slot]?.spec, issue.otherSlot && build.products[issue.otherSlot]?.spec);
        const ownFirst = values && (issue.slot === slot ? values : [values[1], values[0]] as [string, string]);
        return (
          <div key={`${issue.code}-${other}`} className="mt-4 space-y-2.5">
            {ownFirst && other && (
              <ComparedValues values={ownFirst} captions={[thisPart(slot), `your ${inSentence(SLOT_NAMES[other])}`]} />
            )}
            <p className="text-[15px] font-semibold">{issueHeadline(issue, issue.slot, issue.otherSlot)}</p>
          </div>
        );
      })}
      {problems.length === 0 && [...unchecked, ...missingSpecs, ...warnings].map((issue) => (
        <p key={`${issue.code}-${issue.slot}`} className="mt-3 text-sm">{issue.message}</p>
      ))}
      {problems.length > 0 && (
        <Button
          variant="outline"
          id="product-show-fitting"
          onClick={() => navigate(`/?category=${slot}&fits=true`)}
          className="mt-3.5 max-sm:w-full"
        >
          Show {inSentence(CATEGORY_PLURALS[slot])} that fit
        </Button>
      )}
    </section>
  );
};

export default BuildFit;
