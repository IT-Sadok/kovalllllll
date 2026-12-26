import { useQuery } from '@tanstack/react-query';
import { getAdminOrders } from '../api/orders';
import { getSupportWaitingCount } from '../api/support';
import { useAuthStore } from '../store/authStore';

const PAID = 1;
const REFRESH_MS = 60_000;

/** Work that waits for an admin: paid orders to send and support conversations without an answer. */
export const useAdminTodo = () => {
  const isAdmin = useAuthStore((state) => state.user?.role === 'Admin');

  const { data: paidOrders } = useQuery({
    queryKey: ['admin', 'orders', 'to-send'],
    queryFn: () => getAdminOrders(1, 1, PAID),
    enabled: isAdmin,
    refetchInterval: REFRESH_MS,
  });
  const { data: waitingSupport = 0 } = useQuery({
    queryKey: ['support', 'waiting'],
    queryFn: getSupportWaitingCount,
    enabled: isAdmin,
  });

  return { ordersToSend: paidOrders?.totalCount ?? 0, waitingSupport };
};
