import type { ImportRun } from '../types';

export const isImportActive = (run?: ImportRun | null) => run?.status === 'Queued' || run?.status === 'Running';
