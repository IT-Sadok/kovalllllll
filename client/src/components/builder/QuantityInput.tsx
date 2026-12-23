import React, { useState } from 'react';

const MIN = 1;
const MAX = 20;

interface QuantityInputProps {
  id: string;
  label: string;
  value: number;
  onChange: (quantity: number) => void;
}

const QuantityInput: React.FC<QuantityInputProps> = ({ id, label, value, onChange }) => {
  const [draft, setDraft] = useState<string | null>(null);

  const edit = (text: string) => {
    setDraft(text);
    const quantity = Math.floor(Number(text));
    if (quantity >= MIN) onChange(Math.min(MAX, quantity));
  };

  return (
    <input
      type="number"
      min={MIN}
      max={MAX}
      aria-label={label}
      id={id}
      value={draft ?? value}
      onChange={(e) => edit(e.target.value)}
      onBlur={() => setDraft(null)}
      className="w-12 h-6 rounded border border-field bg-white px-1.5 text-ink tabular-nums"
    />
  );
};

export default QuantityInput;
