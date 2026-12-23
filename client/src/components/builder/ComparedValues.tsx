import React from 'react';
import { CrossIcon } from '../ui/icons';

interface ComparedValuesProps {
  values: [string, string];
  captions: [string, string];
}

const numberSize = (text: string) => (text.length > 6 ? 'text-sm sm:text-2xl' : 'text-2xl');

const ComparedValues: React.FC<ComparedValuesProps> = ({ values, captions }) => (
  <div className="flex items-center gap-2.5 text-center">
    <span className="min-w-25 rounded-md bg-alert px-2 py-1.5 text-white">
      <span className={`block label-number ${numberSize(values[0])}`}>{values[0]}</span>
      <span className="block text-xs">{captions[0]}</span>
    </span>
    <CrossIcon className="w-4 h-4 flex-shrink-0" />
    <span className="min-w-25 rounded-md bg-white px-2 py-1.5 ring-[1.5px] ring-inset ring-ink">
      <span className={`block label-number ${numberSize(values[1])}`}>{values[1]}</span>
      <span className="block text-xs">{captions[1]}</span>
    </span>
  </div>
);

export default ComparedValues;
