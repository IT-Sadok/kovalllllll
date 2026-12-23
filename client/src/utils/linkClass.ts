import type { LinkState } from '../hooks/useBuild';

export const BROKEN_ROW_CLASS = 'bg-[radial-gradient(circle,var(--color-alert)_3.5px,transparent_4px)] bg-[length:13px_7px]';

export const LINK_CLASS: Record<LinkState, string> = {
  open: 'bg-line',
  solid: 'bg-brand',
  broken: 'bg-[radial-gradient(circle,var(--color-alert)_3.5px,transparent_4px)] bg-[length:7px_13px]',
};
