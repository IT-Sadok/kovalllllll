import React from 'react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { startRaceDayQuadsImport } from '../../api/admin';
import { getErrorMessage } from '../../api/errors';
import type { ImportRun } from '../../types';
import { formatChatTime } from '../../utils/chatTime';
import { isImportActive } from '../../utils/importStatus';
import Button from '../ui/Button';
import OverviewCard from './OverviewCard';

const describe = (run: ImportRun) => {
  if (isImportActive(run)) return 'Running now';

  const finished = formatChatTime(run.finishedAt ?? run.createdAt);
  return run.status === 'Failed' ? `Failed ${finished}` : `Finished ${finished}`;
};

const LastImport: React.FC<{ run?: ImportRun | null }> = ({ run }) => {
  const active = isImportActive(run);
  const startMutation = useMutation({
    mutationFn: startRaceDayQuadsImport,
    onSuccess: () => toast.success('Import started'),
    onError: (error: unknown) => toast.error(getErrorMessage(error, 'Failed to start import')),
  });

  return (
    <OverviewCard title="Last import" link={{ to: '/admin/import', label: 'History' }}>
      {!run && <p className="mb-4 text-ink-soft">No imports yet.</p>}
      {run && (
        <>
          <p className={`font-semibold ${run.status === 'Failed' ? 'text-alert-ink' : ''}`}>{describe(run)}</p>
          {run.error && <p className="mt-1 text-sm text-ink-soft wrap-anywhere">{run.error}</p>}
          <dl className="my-4.5 grid grid-cols-3 gap-3">
            {[['Added', run.added], ['Updated', run.updated], ['Failed', run.failed]].map(([label, value]) => (
              <div key={label} className="px-3.5 py-3 rounded-md bg-pale">
                <dt className="text-sm text-ink-soft">{label}</dt>
                <dd className="label-number text-2xl text-brand">{value}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
      <Button
        variant="outline"
        id="overview-import"
        loading={startMutation.isPending}
        disabled={active}
        onClick={() => startMutation.mutate()}
      >
        {active ? 'Import running…' : 'Start import'}
      </Button>
    </OverviewCard>
  );
};

export default LastImport;
