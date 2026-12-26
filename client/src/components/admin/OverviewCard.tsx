import React from 'react';
import { Link } from 'react-router-dom';

interface OverviewCardProps {
  title: string;
  link?: { to: string; label: string };
  className?: string;
  children: React.ReactNode;
}

const OverviewCard: React.FC<OverviewCardProps> = ({ title, link, className = '', children }) => (
  <section className={`p-4 sm:px-5.5 sm:py-5 rounded-lg border border-line bg-white ${className}`}>
    <div className="flex items-baseline justify-between gap-4 mb-3">
      <h2 className="label-heading text-[19px]">{title}</h2>
      {link && <Link to={link.to} className="text-sm font-semibold text-brand hover:underline whitespace-nowrap">{link.label}</Link>}
    </div>
    {children}
  </section>
);

export default OverviewCard;
