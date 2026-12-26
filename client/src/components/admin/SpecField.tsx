import React from 'react';
import { optionLabel, type SpecField as SpecFieldInfo } from '../../utils/componentSpecs';
import { controlClass } from '../../utils/controlClass';

interface SpecFieldProps {
  id: string;
  field: SpecFieldInfo;
  value: unknown;
  error?: string;
  missing?: boolean;
  onChange: (value: unknown) => void;
}

/** The input of one spec value. */
const SpecField: React.FC<SpecFieldProps> = ({ id, field, value, error, missing, onChange }) => {
  if (field.kind === 'enumList' || field.kind === 'numberList') {
    const options: readonly (string | number)[] = field.options;
    const selected = (value as (string | number)[]) ?? [];
    // Keeps the order of the options, so choosing one again does not count as a change.
    const toggle = (option: string | number) =>
      onChange(options.filter((other) => (other === option ? !selected.includes(other) : selected.includes(other))));

    return (
      <div className="flex flex-wrap gap-1.5">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            id={`${id}-${option}`}
            aria-pressed={selected.includes(option)}
            onClick={() => toggle(option)}
            className={`h-9 px-2.5 rounded-md border text-sm font-semibold transition-colors cursor-pointer ${
              selected.includes(option) ? 'border-brand bg-brand text-white' : 'border-field text-ink-soft hover:border-brand hover:text-brand'
            }`}
          >
            {typeof option === 'number' ? `${option} mm` : optionLabel(option)}
          </button>
        ))}
      </div>
    );
  }

  if (field.kind === 'enum') {
    return (
      <select
        id={id}
        value={(value as string | null) ?? ''}
        onChange={(event) => onChange(event.target.value || null)}
        className={`${controlClass(error, missing)} cursor-pointer`}
      >
        {field.optional ? <option value="">Unknown</option> : <option value="" disabled>Select</option>}
        {field.options.map((option) => <option key={option} value={option}>{optionLabel(option)}</option>)}
      </select>
    );
  }

  if (field.kind === 'included') {
    let selected = '';
    if (value === true) selected = 'yes';
    if (value === false) selected = 'no';
    return (
      <select id={id} value={selected} onChange={(event) => onChange(event.target.value === 'yes')} className={`${controlClass(error)} cursor-pointer`}>
        <option value="" disabled>Select</option>
        <option value="no">Not included</option>
        <option value="yes">Included</option>
      </select>
    );
  }

  if (field.kind === 'text') {
    return (
      <input
        id={id}
        value={(value as string) ?? ''}
        placeholder={field.placeholder}
        onChange={(event) => onChange(event.target.value)}
        className={controlClass(error)}
      />
    );
  }

  return (
    <div className="relative">
      <input
        id={id}
        type="number"
        min={0}
        step={field.step ?? 1}
        value={(value as number | null) ?? ''}
        onChange={(event) => onChange(event.target.value === '' ? null : Number(event.target.value))}
        className={`${controlClass(error, missing)} ${field.unit ? 'pr-11' : ''} [appearance:textfield]`}
      />
      {field.unit && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-ink-soft pointer-events-none">{field.unit}</span>}
    </div>
  );
};

export default SpecField;
