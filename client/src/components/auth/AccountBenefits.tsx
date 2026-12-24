import React from 'react';

const BENEFITS = [
  { name: 'Cart', detail: 'Parts you add are reserved for a limited time.' },
  { name: 'Saved builds', detail: 'Open them again on any device.' },
  { name: 'Orders', detail: 'See the status of every order.' },
  { name: 'Support chat', detail: 'Answers wait for you there.' },
];

const AccountBenefits: React.FC = () => (
  <>
    <h2 className="label-heading text-xl mb-6">Your account keeps</h2>
    <ul>
      {BENEFITS.map(({ name, detail }) => (
        <li key={name} className="group relative flex gap-4 pb-6 last:pb-0">
          <span className="absolute left-2.5 top-3 -bottom-3 w-1.5 bg-brand group-last:hidden" />
          <span className="relative w-6.5 h-6.5 shrink-0 rounded-full border-4 border-brand bg-white" />
          <div>
            <p className="font-bold leading-6.5">{name}</p>
            <p className="text-sm text-ink-soft">{detail}</p>
          </div>
        </li>
      ))}
    </ul>
  </>
);

export default AccountBenefits;
