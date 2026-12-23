import { useQuery } from '@tanstack/react-query';
import { getMySupportChat } from '../api/support';
import { useAuthStore } from '../store/authStore';

export const useSupportUnread = () => {
  const { user, status } = useAuthStore();
  const { data: chat } = useQuery({
    queryKey: ['support', 'chat'],
    queryFn: getMySupportChat,
    enabled: user?.role === 'User',
  });

  return {
    available: status !== 'loading' && user?.role !== 'Admin',
    unread: user ? (chat?.unreadCount ?? 0) : 0,
  };
};
