import React from 'react';

interface PaginationProps {
  page: number;
  totalCount: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  /** Small buttons and the shown range, for a narrow list. */
  compact?: boolean;
}

const Pagination: React.FC<PaginationProps> = ({ page, totalCount, pageSize, onPageChange, compact = false }) => {
  const totalPages = Math.ceil(totalCount / pageSize);
  if (totalPages <= 1) return null;

  const buttonSize = compact ? 'w-8 h-8' : 'w-9 h-9';
  const pages: (number | '...')[] = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    pages.push(1);
    if (page > 3) pages.push('...');
    for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) {
      pages.push(i);
    }
    if (page < totalPages - 2) pages.push('...');
    pages.push(totalPages);
  }

  return (
    <div className={`flex items-center ${compact ? 'flex-wrap justify-between gap-2' : 'justify-center gap-2 mt-8'}`}>
      {compact && (
        <p className="text-[13px] text-ink-soft tabular-nums">
          {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, totalCount)} of {totalCount}
        </p>
      )}
      <div className={`flex items-center ${compact ? 'gap-1' : 'gap-2'}`}>
        {/* Prev */}
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page === 1}
          id="pagination-prev"
          aria-label="Previous page"
          className={`${buttonSize} flex items-center justify-center rounded-lg border border-[rgba(0,212,255,0.15)] text-slate-400 hover:text-cyan-400 hover:border-cyan-400/40 label:border-line label:bg-white label:text-ink label:rounded-md label:enabled:hover:border-brand label:enabled:hover:text-brand disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-200 cursor-pointer`}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        {pages.map((p, idx) =>
          p === '...' ? (
            <span key={`ellipsis-${idx}`} className={`${compact ? 'w-4' : buttonSize} flex items-center justify-center text-slate-500 label:text-ink-soft`}>
              {compact ? '…' : '···'}
            </span>
          ) : (
            <button
              key={p}
              onClick={() => onPageChange(p as number)}
              id={`pagination-page-${p}`}
              className={`${buttonSize} flex items-center justify-center rounded-lg border text-sm font-medium transition-all duration-200 cursor-pointer
                ${
                  p === page
                    ? 'border-cyan-500/50 bg-cyan-500/10 text-cyan-400 label:border-brand label:bg-brand label:text-white'
                    : 'border-[rgba(0,212,255,0.1)] text-slate-400 hover:border-cyan-400/40 hover:text-cyan-400 label:border-line label:bg-white label:text-ink label:hover:border-brand label:hover:text-brand'
                }
              `}
            >
              {p}
            </button>
          )
        )}

        {/* Next */}
        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page === totalPages}
          id="pagination-next"
          aria-label="Next page"
          className={`${buttonSize} flex items-center justify-center rounded-lg border border-[rgba(0,212,255,0.15)] text-slate-400 hover:text-cyan-400 hover:border-cyan-400/40 label:border-line label:bg-white label:text-ink label:rounded-md label:enabled:hover:border-brand label:enabled:hover:text-brand disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-200 cursor-pointer`}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </div>
  );
};

export default Pagination;
