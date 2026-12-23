import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { getProducts } from '../../api/products';
import type { BuildIssue } from '../../hooks/useBuild';
import type { ComponentSpec, ComponentType } from '../../types';
import { comparedValues, issueHeadline } from '../../utils/buildIssues';
import { CATEGORY_PLURALS, SLOT_NAMES, inSentence } from '../../utils/specLabel';
import Button from '../ui/Button';
import ComparedValues from './ComparedValues';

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
        <ComparedValues values={compared} captions={[inSentence(SLOT_NAMES[slot]), inSentence(SLOT_NAMES[otherSlot])]} />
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
