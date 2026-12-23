import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { getProducts } from '../../api/products';
import type { BuildIssue } from '../../hooks/useBuild';
import type { ComponentSpec, ComponentType } from '../../types';
import { comparedValues, issueHeadline } from '../../utils/buildIssues';
import { CATEGORY_PLURALS, SLOT_NAMES, inSentence } from '../../utils/specLabel';
import Button from '../ui/Button';
import { CrossIcon } from '../ui/icons';

const numberSize = (text: string) => (text.length > 6 ? 'text-sm sm:text-2xl' : 'text-2xl');

interface IssueBlockProps {
  issue: BuildIssue;
  spec?: ComponentSpec | null;
  otherSpec?: ComponentSpec | null;
  partsToFit: string[];
  onChoose: (slot: ComponentType) => void;
}

const IssueBlock: React.FC<IssueBlockProps> = ({ issue, spec, otherSpec, partsToFit, onChoose }) => {
  const { slot, otherSlot } = issue;
  const { data: fitting } = useQuery({
    queryKey: ['builder-parts', slot, 'count', partsToFit],
    queryFn: () => getProducts({ category: slot, page: 1, pageSize: 1, collapseVariants: true, compatibleWith: partsToFit }),
    enabled: !!otherSlot,
  });
  const count = fitting?.totalCount;
  const compared = comparedValues(issue, spec, otherSpec);

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3 bg-alert-pale px-4.5 py-3">
      {compared && otherSlot && (
        <div className="flex items-center gap-2.5 text-center">
          <span className="min-w-25 rounded-md bg-alert px-2 py-1.5 text-white">
            <span className={`block label-number ${numberSize(compared[0])}`}>{compared[0]}</span>
            <span className="block text-xs">{inSentence(SLOT_NAMES[slot])}</span>
          </span>
          <CrossIcon className="w-4 h-4 flex-shrink-0" />
          <span className="min-w-25 rounded-md bg-white px-2 py-1.5 ring-[1.5px] ring-inset ring-ink">
            <span className={`block label-number ${numberSize(compared[1])}`}>{compared[1]}</span>
            <span className="block text-xs">{inSentence(SLOT_NAMES[otherSlot])}</span>
          </span>
        </div>
      )}
      <div className="flex-1 min-w-50">
        <p className="text-[15px] font-semibold">{issueHeadline(issue, slot, otherSlot)}</p>
        {count === 0 && (
          <p className="text-sm">No {inSentence(CATEGORY_PLURALS[slot])} in the catalog fit the rest of the build.</p>
        )}
      </div>
      {otherSlot && (count === 0 ? (
        <Button size="sm" onClick={() => onChoose(otherSlot)}>Change {inSentence(SLOT_NAMES[otherSlot])}</Button>
      ) : (
        <Button size="sm" onClick={() => onChoose(slot)} id={`fix-${slot}`}>
          Show {count ?? ''} {inSentence(CATEGORY_PLURALS[slot])} that fit
        </Button>
      ))}
    </div>
  );
};

export default IssueBlock;
