import React from 'react';

interface AuthCardProps {
  title: string;
  subtitle?: string;
  top?: React.ReactNode;
  aside?: React.ReactNode;
  children: React.ReactNode;
}

const AuthCard: React.FC<AuthCardProps> = ({ title, subtitle, top, aside, children }) => (
  <div className="min-h-[calc(100vh-4rem)] flex items-start sm:items-center justify-center p-4 sm:py-16">
    <div className={`w-full flex rounded-[10px] border border-line bg-white overflow-hidden ${aside ? 'max-w-120 lg:max-w-220' : 'max-w-120'}`}>
      <div className="flex-1 min-w-0 px-5 py-6 sm:px-11 sm:py-10">
        {top}
        <h1 className="label-heading text-[26px] sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1.5 text-[15px] text-ink-soft">{subtitle}</p>}
        <div className="mt-6">{children}</div>
      </div>
      {aside && <aside className="hidden lg:block w-90 shrink-0 bg-pale px-9 py-10">{aside}</aside>}
    </div>
  </div>
);

export default AuthCard;
