import React, { useEffect, useState } from 'react';
import { Link, useLocation, useMatch } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { getProduct } from '../../api/products';
import { getMySupportChat, markMySupportChatRead, sendSupportMessage } from '../../api/support';
import { useMarkRead } from '../../hooks/useMarkRead';
import { useAuthStore } from '../../store/authStore';
import { SUPPORT_REPLY_TOAST, useSupportStore } from '../../store/supportStore';
import Skeleton from '../ui/Skeleton';
import ChatThread from './ChatThread';

const CustomerChat: React.FC = () => {
  const queryClient = useQueryClient();
  const viewedId = useMatch('/products/:id')?.params.id;
  const [detachedId, setDetachedId] = useState<string>();

  const { data: chat, isError } = useQuery({ queryKey: ['support', 'chat'], queryFn: getMySupportChat });
  const { data: product } = useQuery({
    queryKey: ['product', viewedId],
    queryFn: () => getProduct(viewedId!),
    enabled: !!viewedId,
  });

  useMarkRead(chat?.unreadCount ?? 0, markMySupportChatRead);

  useEffect(() => toast.dismiss(SUPPORT_REPLY_TOAST), []);

  if (isError && !chat) return <p className="p-4 text-sm text-red-400">Failed to load the chat.</p>;
  if (!chat) return <div className="p-4"><Skeleton className="h-16 w-full" /></div>;

  const lastProductId = chat.messages.findLast((m) => m.productId)?.productId;
  const attached = product && product.id !== lastProductId && product.id !== detachedId ? product : undefined;

  return (
    <ChatThread
      messages={chat.messages}
      emptyText="Ask about parts, compatibility or your order. We reply here."
      notice={chat.isClosed ? 'This conversation is closed. Write again to reopen it.' : undefined}
      attachment={
        attached && (
          <div id="chat-attachment" className="flex items-center gap-2 rounded-lg bg-white/5 px-3 py-1.5 text-xs text-slate-300">
            <span className="flex-1 truncate">About: {attached.name}</span>
            <button
              type="button"
              aria-label="Don't attach this product"
              onClick={() => setDetachedId(attached.id)}
              className="text-slate-500 hover:text-white transition-colors cursor-pointer"
            >
              ✕
            </button>
          </div>
        )
      }
      onSend={async (text) => {
        await sendSupportMessage(text, attached?.id);
        await queryClient.invalidateQueries({ queryKey: ['support'] });
      }}
    />
  );
};

const SupportWidget: React.FC = () => {
  const { user, status } = useAuthStore();
  const { open, setOpen } = useSupportStore();
  const location = useLocation();

  const { data: chat } = useQuery({
    queryKey: ['support', 'chat'],
    queryFn: getMySupportChat,
    enabled: user?.role === 'User',
  });

  if (status === 'loading' || user?.role === 'Admin') return null;

  const unread = user ? (chat?.unreadCount ?? 0) : 0;

  return (
    <>
      {open && (
        <section
          id="support-panel"
          aria-label="Support chat"
          className="fixed bottom-22 right-5 w-96 max-w-[calc(100vw-2.5rem)] h-128 max-h-[calc(100dvh-7.5rem)] flex flex-col rounded-2xl border border-[rgba(0,212,255,0.2)] bg-[#0d1220] shadow-2xl shadow-black/60 overflow-hidden"
        >
          <header className="px-4 py-3 border-b border-white/10">
            <h2 className="text-sm font-semibold text-white">Support</h2>
            <p className="text-xs text-slate-400">A person will answer, usually not instantly.</p>
          </header>
          {user ? (
            <CustomerChat />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center gap-4 p-6 text-center">
              <p className="text-sm text-slate-300">Sign in to ask a question. The answer will wait for you here.</p>
              <Link
                to="/login"
                state={{ from: location }}
                id="support-login"
                onClick={() => setOpen(false)}
                className="btn-primary rounded-xl px-5 py-2.5 text-sm font-semibold"
              >
                Sign in
              </Link>
            </div>
          )}
        </section>
      )}

      <button
        type="button"
        id="support-toggle"
        aria-label={open ? 'Close support chat' : 'Open support chat'}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="relative w-14 h-14 flex items-center justify-center rounded-full bg-cyan-400 text-black shadow-lg shadow-black/50 hover:bg-cyan-300 transition-colors cursor-pointer"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          {open ? (
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          ) : (
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8 10h8M8 14h5M21 12a8 8 0 01-8 8H4l2.2-2.9A8 8 0 1121 12z"
            />
          )}
        </svg>
        {!open && unread > 0 && (
          <span
            id="support-unread"
            className="absolute -top-1 -right-1 min-w-5 h-5 px-1 flex items-center justify-center rounded-full bg-red-500 text-white text-xs font-bold"
          >
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
    </>
  );
};

export default SupportWidget;
