import React from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import DebouncedInput from '../catalog/DebouncedInput';
import { SearchIcon } from '../ui/icons';

interface NavSearchProps {
  id: string;
  className?: string;
}

const inputClass =
  'w-full h-10 rounded-md border border-field bg-white pl-9 pr-3 text-sm text-ink placeholder:text-ink-soft font-archivo';

const NavSearch: React.FC<NavSearchProps> = ({ id, className = '' }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const onCatalog = useLocation().pathname === '/';

  const search = (name: string) =>
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete('page');
      if (name) next.set('name', name);
      else next.delete('name');
      return next;
    }, { replace: true });

  return (
    <div role="search" className={`relative ${className}`}>
      <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-soft pointer-events-none" />
      {onCatalog ? (
        <DebouncedInput
          id={id}
          type="search"
          aria-label="Search parts"
          placeholder="Search parts"
          value={searchParams.get('name') ?? ''}
          onCommit={search}
          className={inputClass}
        />
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const name = String(new FormData(e.currentTarget).get('name')).trim();
            navigate(name ? `/?name=${encodeURIComponent(name)}` : '/');
          }}
        >
          <input id={id} type="search" name="name" aria-label="Search parts" placeholder="Search parts" className={inputClass} />
        </form>
      )}
    </div>
  );
};

export default NavSearch;
