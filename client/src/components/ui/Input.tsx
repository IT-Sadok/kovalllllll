import React, { forwardRef } from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  icon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, icon, rightIcon, className = '', id, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={inputId} className="text-sm font-medium text-slate-300 label:text-ink">
            {label}
          </label>
        )}
        <div className="relative">
          {icon && (
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
              {icon}
            </div>
          )}
          <input
            ref={ref}
            id={inputId}
            {...props}
            className={`
              w-full bg-[#111827] border rounded-xl px-4 py-2.5 text-sm text-slate-100
              placeholder:text-slate-500
              label:bg-white label:text-ink label:rounded-md label:placeholder:text-ink-soft
              focus:outline-none focus:ring-2 transition-all duration-200
              ${icon ? 'pl-10' : ''}
              ${rightIcon ? 'pr-10' : ''}
              ${
                error
                  ? 'border-red-500/50 focus:ring-red-500/30 focus:border-red-500 label:border-alert label:focus:border-alert label:focus:ring-alert/25'
                  : 'border-[rgba(0,212,255,0.12)] focus:ring-cyan-500/20 focus:border-cyan-500/50 label:border-field label:focus:border-brand label:focus:ring-brand/25'
              }
              ${className}
            `}
          />
          {rightIcon && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
              {rightIcon}
            </div>
          )}
        </div>
        {error && <p className="text-xs text-red-400 label:text-[13px] label:font-medium label:text-alert-ink">{error}</p>}
        {hint && !error && <p className="text-xs text-slate-500 label:text-[13px] label:text-ink-soft">{hint}</p>}
      </div>
    );
  }
);

Input.displayName = 'Input';
export default Input;
