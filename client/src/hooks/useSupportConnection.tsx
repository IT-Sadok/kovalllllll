import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import type { HubConnection } from '@microsoft/signalr';
import { apiBaseUrl } from '../api/axiosInstance';
import { ChatIcon } from '../components/ui/icons';
import ToastIcon from '../components/ui/ToastIcon';
import ToastMessage from '../components/ui/ToastMessage';
import { useAuthStore } from '../store/authStore';
import { SUPPORT_REPLY_TOAST, useSupportStore } from '../store/supportStore';
import type { SupportMessageSent } from '../types';

const RETRY_DELAY_MS = 5000;

export const useSupportConnection = () => {
  const userId = useAuthStore((s) => s.user?.id);
  const isAdmin = useAuthStore((s) => s.user?.role === 'Admin');
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  useEffect(() => {
    if (!userId) return;

    let stopped = false;
    let retryTimer: number | undefined;
    let connection: HubConnection | undefined;

    const refresh = () => queryClient.invalidateQueries({ queryKey: ['support'] });

    const showToast = (id: string, title: string, text: string, onOpen: () => void) =>
      toast(
        (t) => (
          <button
            type="button"
            className="w-full text-left cursor-pointer"
            onClick={() => {
              toast.dismiss(t.id);
              onOpen();
            }}
          >
            <ToastMessage title={title} detail={text} action={<span>Open</span>} />
          </button>
        ),
        { id, icon: <ToastIcon tone="message"><ChatIcon /></ToastIcon>, duration: 8000 },
      );

    const onMessage = (message: SupportMessageSent) => {
      void refresh();
      if (message.fromAdmin === isAdmin) return;

      if (isAdmin) {
        const path = `/admin/support?conversation=${message.conversationId}`;
        if (document.hidden || window.location.pathname + window.location.search !== path) {
          showToast(message.conversationId, message.customerEmail, message.text, () => navigate(path));
        }
      } else if (document.hidden || !useSupportStore.getState().open) {
        showToast(SUPPORT_REPLY_TOAST, 'Support replied', message.text, () => useSupportStore.getState().setOpen(true));
      }
    };

    const start = async () => {
      try {
        if (!connection) {
          const { HubConnectionBuilder, LogLevel } = await import('@microsoft/signalr');
          if (stopped) return;
          connection = new HubConnectionBuilder()
            .withUrl(`${apiBaseUrl}/support/hub`)
            .withAutomaticReconnect({
              nextRetryDelayInMilliseconds: ({ retryReason }) =>
                retryReason?.message.includes('401') ? null : RETRY_DELAY_MS,
            })
            .configureLogging(LogLevel.None)
            .build();
          connection.on('MessageSent', onMessage);
          connection.on('ConversationChanged', refresh);
          connection.onreconnected(refresh);
        }
        await connection.start();
        void refresh();
      } catch {
        if (!stopped) retryTimer = window.setTimeout(start, RETRY_DELAY_MS);
      }
    };

    void start();

    return () => {
      stopped = true;
      window.clearTimeout(retryTimer);
      void connection?.stop();
    };
  }, [userId, isAdmin, queryClient, navigate]);
};
