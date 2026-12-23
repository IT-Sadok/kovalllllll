import React from 'react';
import type { StationState } from '../../hooks/useBuild';
import { CheckIcon, CrossIcon, PlusIcon, QuestionIcon, WarningIcon } from '../ui/icons';

const STATES: Record<StationState, { icon: React.FC<{ className?: string }>; label: string; className: string }> = {
  empty: { icon: PlusIcon, label: 'Not chosen', className: 'bg-white text-brand border-2 border-brand' },
  ok: { icon: CheckIcon, label: 'No problems found', className: 'bg-fit text-ink' },
  warning: { icon: WarningIcon, label: 'Worth a second look', className: 'bg-white text-ink border-2 border-fit-dark' },
  unknown: { icon: QuestionIcon, label: 'Not checked', className: 'bg-white text-ink border-2 border-field' },
  error: { icon: CrossIcon, label: 'Does not fit', className: 'bg-alert text-white' },
};

const StationMark: React.FC<{ state: StationState; className?: string }> = ({ state, className = '' }) => {
  const { icon: Icon, label, className: tone } = STATES[state];
  return (
    <span role="img" aria-label={label} className={`w-6.5 h-6.5 flex flex-shrink-0 items-center justify-center rounded-full ${tone} ${className}`}>
      <Icon className="w-4 h-4" />
    </span>
  );
};

export default StationMark;
