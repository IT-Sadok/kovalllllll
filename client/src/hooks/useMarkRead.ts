import { useEffect, useSyncExternalStore } from 'react';
import { useQueryClient } from '@tanstack/react-query';

const subscribe = (onChange: () => void) => {
  document.addEventListener('visibilitychange', onChange);
  return () => document.removeEventListener('visibilitychange', onChange);
};

export const useMarkRead = (unreadCount: number, markRead: () => Promise<unknown>) => {
  const visible = useSyncExternalStore(subscribe, () => !document.hidden);
  const queryClient = useQueryClient();
  const shouldMark = visible && unreadCount > 0;

  useEffect(() => {
    if (!shouldMark) return;
    markRead()
      .then(() => queryClient.invalidateQueries({ queryKey: ['support'] }))
      .catch(() => {});
  }, [shouldMark, unreadCount, markRead, queryClient]);
};
