import React from 'react';
import type { ComponentSpec } from '../../types';
import { specLabel } from '../../utils/specLabel';

interface SpecLabelProps {
  spec?: ComponentSpec | null;
  caption?: string;
  inline?: boolean;
  className?: string;
}

const numberSize = (text: string, inline: boolean) => {
  if (inline) {
    if (text.length <= 4) return 'text-2xl';
    return text.length <= 6 ? 'text-lg' : 'text-[13px]';
  }
  if (text.length <= 4) return 'text-xl sm:text-2xl';
  if (text.length <= 6) return 'text-sm sm:text-2xl';
  return text.length <= 8 ? 'text-xs sm:text-lg' : 'text-[11px] sm:text-base';
};

const SpecLabel: React.FC<SpecLabelProps> = ({ spec, caption, inline = false, className = '' }) => {
  if (!spec) {
    return (
      <p className={`flex items-center justify-center rounded-md bg-pale text-sm text-ink-soft ${inline ? 'h-16 sm:h-12' : 'h-16'} ${className}`}>
        No specs yet
      </p>
    );
  }

  const label = specLabel(spec);
  const details = label.details.slice(0, 2);
  const mainWidth = label.main.text.length > 9 ? 'w-[66%] sm:w-[54%]' : 'w-[58%] sm:w-[54%]';
  const inlineWidth = details.length === 1 ? 'w-[54%]' : 'w-2/5';

  return (
    <div className={`flex overflow-hidden rounded-md bg-pale ${inline ? 'h-16 sm:h-12' : 'h-16'} ${className}`}>
      <div
        className={`flex flex-col justify-center min-w-0 ${inline ? 'px-2' : 'px-1.5 sm:px-3'} ${details.length > 0 ? (inline ? inlineWidth : mainWidth) : 'w-full'} bg-brand text-white`}
      >
        <span className={`label-number truncate ${numberSize(label.main.text, inline)}`}>
          {label.main.text}
        </span>
        <span className={`font-semibold ${inline ? 'text-xs truncate' : 'text-[11px] leading-tight sm:text-xs sm:truncate'}`}>{caption ?? label.caption}</span>
      </div>
      {details.length > 0 && (
        <div className={`flex-1 min-w-0 flex flex-col ${inline ? 'sm:flex-row' : ''}`}>
          {details.map((value) => (
            <span
              key={value.text}
              title={value.title}
              className={`flex-1 min-w-0 flex items-center justify-center px-1 text-center font-semibold ${inline ? 'text-[13px] whitespace-nowrap' : 'text-xs leading-tight sm:text-[13px] sm:whitespace-nowrap'}`}
            >
              {value.text}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

export default SpecLabel;
