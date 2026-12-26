import React from 'react';
import { CheckIcon } from './icons';

interface StepLineProps {
  label: string;
  steps: string[];
  doneCount: number;
  /** The step that needs the user now. */
  currentIndex?: number;
  /** Small text under each step. */
  details?: string[];
  className?: string;
}

const StepLine: React.FC<StepLineProps> = ({ label, steps, doneCount, currentIndex, details, className = '' }) => {
  const circleClass = (index: number) => {
    if (index < doneCount) return 'bg-brand border-brand text-white';
    if (index === currentIndex) return 'bg-fit border-fit text-ink';
    return 'bg-white border-brand text-brand';
  };

  return (
    <ol aria-label={label} className={`flex text-[13px] sm:text-sm text-ink-soft ${className}`}>
      {steps.map((step, index) => {
        const done = index < doneCount;
        const current = index === currentIndex;

        return (
          <li
            key={step}
            aria-current={current ? 'step' : undefined}
            className={`relative flex-1 flex flex-col items-center gap-1 ${current ? 'font-bold text-ink' : ''}`}
          >
            {index > 0 && (
              <span className={`absolute right-1/2 top-2.5 w-full h-1.5 ${done || current ? 'bg-brand' : 'bg-[#bbc5e9]'}`} />
            )}
            <span className={`relative z-1 w-6.5 h-6.5 flex items-center justify-center rounded-full border-2 text-sm font-bold ${circleClass(index)}`}>
              {done ? <CheckIcon className="w-3.5 h-3.5" /> : index + 1}
            </span>
            {step}
            {done && <span className="sr-only">, done</span>}
            {details?.[index] && <span className="text-xs text-center tabular-nums">{details[index]}</span>}
          </li>
        );
      })}
    </ol>
  );
};

export default StepLine;
