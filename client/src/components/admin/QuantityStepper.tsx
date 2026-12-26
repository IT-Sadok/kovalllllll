import React from 'react';
import { MinusIcon, PlusIcon } from '../ui/icons';

interface QuantityStepperProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onEnter?: () => void;
  onEscape?: () => void;
  min?: number;
  /** The number differs from the saved one. */
  changed?: boolean;
  large?: boolean;
}

const QuantityStepper: React.FC<QuantityStepperProps> = ({
  id, label, value, onChange, onEnter, onEscape, min = 0, changed = false, large = false,
}) => {
  const quantity = Number(value);

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter') onEnter?.();
    if (event.key === 'Escape') onEscape?.();
  };

  const stepClass = 'h-full flex items-center justify-center text-brand enabled:hover:bg-pale disabled:opacity-35 cursor-pointer disabled:cursor-default';

  return (
    <div
      className={`grid items-center rounded-md border bg-white overflow-hidden focus-within:border-brand ${
        changed ? 'border-brand ring-1 ring-brand' : 'border-line'
      } ${large ? 'w-37 h-11.5 grid-cols-[44px_minmax(0,1fr)_44px]' : 'w-28 h-9 grid-cols-[32px_minmax(0,1fr)_32px]'}`}
    >
      <button
        type="button"
        id={`${id}-less`}
        aria-label={`${label}: one less`}
        disabled={quantity <= min}
        onClick={() => onChange(String(quantity - 1))}
        className={stepClass}
      >
        <MinusIcon className="w-3.5 h-3.5" />
      </button>
      <input
        id={id}
        aria-label={label}
        inputMode="numeric"
        autoComplete="off"
        maxLength={6}
        value={value}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, ''))}
        onFocus={(event) => event.target.select()}
        onKeyDown={handleKeyDown}
        className={`w-full h-full text-center font-semibold tabular-nums bg-transparent focus-visible:outline-none! ${large ? 'text-lg' : 'text-[15px]'}`}
      />
      <button
        type="button"
        id={`${id}-more`}
        aria-label={`${label}: one more`}
        onClick={() => onChange(String(quantity + 1))}
        className={stepClass}
      >
        <PlusIcon className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

export default QuantityStepper;
