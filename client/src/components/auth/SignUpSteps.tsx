import React from 'react';

const STEPS = [
  { name: 'Create account', shortName: 'Account', detail: 'Email and a password.' },
  { name: 'Confirm your email', shortName: 'Confirm email', detail: 'We send you a link.' },
  { name: 'Sign in', shortName: 'Sign in', detail: 'Then check out and save builds.' },
];

const StepNumber: React.FC<{ index: number }> = ({ index }) => {
  const tone = index === 0 ? 'bg-fit border-fit text-ink' : 'bg-white border-brand text-brand';
  return (
    <span className={`relative w-6.5 h-6.5 shrink-0 flex items-center justify-center rounded-full border-2 text-sm font-bold ${tone}`}>
      {index + 1}
    </span>
  );
};

export const SignUpSteps: React.FC = () => (
  <>
    <h2 className="label-heading text-xl mb-6">Three stops to your account</h2>
    <ol>
      {STEPS.map(({ name, detail }, index) => (
        <li key={name} aria-current={index === 0 ? 'step' : undefined} className="group relative flex gap-4 pb-6 last:pb-0">
          <span className="absolute left-2.5 top-3 -bottom-3 w-1.5 bg-brand/30 group-last:hidden" />
          <StepNumber index={index} />
          <div>
            <p className="font-bold leading-6.5">{name}</p>
            <p className="text-sm text-ink-soft">{detail}</p>
          </div>
        </li>
      ))}
    </ol>
  </>
);

export const SignUpStepsRow: React.FC = () => (
  <ol className="lg:hidden flex mb-7">
    {STEPS.map(({ name, shortName }, index) => (
      <li key={name} aria-current={index === 0 ? 'step' : undefined} className="group relative flex-1 flex flex-col items-center gap-1.5 text-[13px]">
        <span className="absolute left-1/2 top-2.5 w-full h-1.5 bg-[#bbc5e9] group-last:hidden" />
        <StepNumber index={index} />
        {shortName}
      </li>
    ))}
  </ol>
);
