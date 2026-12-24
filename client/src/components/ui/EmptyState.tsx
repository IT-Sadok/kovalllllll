import React from 'react';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

const EmptyState: React.FC<EmptyStateProps> = ({ icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center py-20 text-center">
    <div className="text-6xl mb-4 opacity-40 label:w-16 label:h-16 label:flex label:items-center label:justify-center label:rounded-full label:bg-pale label:text-brand label:opacity-100">
      {icon || (
        <svg className="w-16 h-16 text-slate-600 label:w-8 label:h-8 label:text-brand" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0H4" />
        </svg>
      )}
    </div>
    <h3 className="text-xl font-semibold text-slate-300 label:text-ink mb-2">{title}</h3>
    {description && <p className="text-slate-500 label:text-ink-soft text-sm max-w-sm mb-6">{description}</p>}
    {action}
  </div>
);

export default EmptyState;
