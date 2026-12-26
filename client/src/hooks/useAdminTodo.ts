import { useQuery } from '@tanstack/react-query';
import { getAdminOrders } from '../api/orders';
import { getSupportUnreadCount } from '../api/support';
import { useAuthStore } from '../store/authStore';

const PAID = 1;
const REFRESH_MS = 60_000;

/** Work that waits for an admin: paid orders to send and unread support conversations. */
export const useAdminTodo = () => {
  const isAdmin = useAuthStore((state) => state.user?.role === 'Admin');

  const { data: paidOrders } = useQuery({
    queryKey: ['admin', 'orders', 'to-send'],
    queryFn: () => getAdminOrders(1, 1, PAID),
    enabled: isAdmin,
    refetchInterval: REFRESH_MS,
  });
  const { data: unreadSupport = 0 } = useQuery({
    queryKey: ['support', 'unread'],
    queryFn: getSupportUnreadCount,
    enabled: isAdmin,
  });

  return { ordersToSend: paidOrders?.totalCount ?? 0, unreadSupport };
};
