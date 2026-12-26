import { useQuery } from '@tanstack/react-query';
import { getOrderCounts } from '../api/orders';
import { getSupportWaitingCount } from '../api/support';
import { useAuthStore } from '../store/authStore';

const REFRESH_MS = 60_000;

/** Work that waits for an admin: paid orders to send and support conversations without an answer. */
export const useAdminTodo = () => {
  const isAdmin = useAuthStore((state) => state.user?.role === 'Admin');

  const { data: orderCounts } = useQuery({
    queryKey: ['admin', 'orders', 'counts'],
    queryFn: getOrderCounts,
    enabled: isAdmin,
    refetchInterval: REFRESH_MS,
  });
  const { data: waitingSupport = 0 } = useQuery({
    queryKey: ['support', 'waiting'],
    queryFn: getSupportWaitingCount,
    enabled: isAdmin,
  });

  return { orderCounts, ordersToSend: orderCounts?.paid ?? 0, waitingSupport };
};
