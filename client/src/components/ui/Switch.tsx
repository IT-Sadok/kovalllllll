import React from 'react';

interface SwitchProps {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: React.ReactNode;
}

const Switch: React.FC<SwitchProps> = ({ id, checked, onChange, children }) => (
  <button
    type="button"
    role="switch"
    id={id}
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className="inline-flex items-center gap-2 text-sm font-semibold text-ink cursor-pointer rounded-md"
  >
    <span className={`w-9 h-5 rounded-full p-0.5 transition-colors ${checked ? 'bg-brand' : 'bg-field'}`}>
      <span className={`block w-4 h-4 rounded-full bg-white transition-transform ${checked ? 'translate-x-4' : ''}`} />
    </span>
    {children}
  </button>
);

export default Switch;
