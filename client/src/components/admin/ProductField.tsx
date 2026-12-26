import React from 'react';

export interface ImportedHint {
  text: string;
  /** Absent when the form already has the imported value or the shop does not list one. */
  onUse?: () => void;
}

interface ProductFieldProps {
  id: string;
  label: string;
  error?: string;
  missing?: boolean;
  imported?: ImportedHint;
  /** A set of buttons instead of one input. */
  group?: boolean;
  className?: string;
  children: React.ReactNode;
}

const ProductField: React.FC<ProductFieldProps> = ({ id, label, error, missing, imported, group, className = '', children }) => (
  <div className={`min-w-0 ${className}`} role={group ? 'group' : undefined} aria-labelledby={group ? `${id}-label` : undefined}>
    <div className="mb-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] font-semibold">
      {group ? <span id={`${id}-label`}>{label}</span> : <label htmlFor={id}>{label}</label>}
      {missing && <span className="px-1.5 rounded-sm bg-fit text-xs font-bold">Missing</span>}
    </div>
    {children}
    {error && <p className="mt-1 text-[13px] font-medium text-alert-ink">{error}</p>}
    {imported && (
      <p className="mt-1 text-[13px] text-ink-soft wrap-anywhere">
        <span title="The import does not change this value" className="px-1.5 rounded-sm bg-pale text-brand text-xs font-bold whitespace-nowrap">
          Your value
        </span>{' '}
        RaceDayQuads: {imported.text}{' '}
        {imported.onUse && (
          <button type="button" id={`${id}-use-imported`} onClick={imported.onUse} className="font-semibold text-brand hover:underline cursor-pointer">
            Use this
          </button>
        )}
      </p>
    )}
  </div>
);

export default ProductField;
