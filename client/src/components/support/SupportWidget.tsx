import React, { useEffect, useState } from 'react';
import { Link, useLocation, useMatch, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { getProduct } from '../../api/products';
import { getMySupportChat, markMySupportChatRead, sendSupportMessage } from '../../api/support';
import { useMarkRead } from '../../hooks/useMarkRead';
import { useSupportUnread } from '../../hooks/useSupportUnread';
import { useAuthStore } from '../../store/authStore';
import { SUPPORT_REPLY_TOAST, useSupportStore } from '../../store/supportStore';
import type { ChatAttachment } from '../../types';
import Skeleton from '../ui/Skeleton';
import { ChatIcon, CrossIcon } from '../ui/icons';
import AttachmentChip from './AttachmentChip';
import AttachMenu from './AttachMenu';
import ChatThread from './ChatThread';
import logoSymbol from '../../assets/logo-symbol-on-navy.svg';

const CustomerChat: React.FC = () => {
  const queryClient = useQueryClient();
  const viewedId = useMatch('/products/:id')?.params.id;
  const [detachedId, setDetachedId] = useState<string>();
  const [chosen, setChosen] = useState<ChatAttachment>();

  const { data: chat, isError } = useQuery({ queryKey: ['support', 'chat'], queryFn: getMySupportChat });
  const { data: product } = useQuery({
    queryKey: ['product', viewedId],
    queryFn: () => getProduct(viewedId!),
    enabled: !!viewedId,
  });

  useMarkRead(chat?.unreadCount ?? 0, markMySupportChatRead);

  useEffect(() => toast.dismiss(SUPPORT_REPLY_TOAST), []);

  if (isError && !chat) return <p className="p-4 text-sm text-alert-ink">Failed to load the chat.</p>;
  if (!chat) return <div className="p-4"><Skeleton className="h-16 w-full" /></div>;

  const lastProductId = chat.messages.findLast((m) => m.product)?.product?.id;
  const askAboutProduct = product && product.id !== lastProductId && product.id !== detachedId;
  const viewed: ChatAttachment | undefined = askAboutProduct ? { kind: 'product', product } : undefined;
  const attached = chosen ?? viewed;

  const attach = (attachment?: ChatAttachment) => {
    setChosen(attachment);
    setDetachedId(viewedId);
  };

  return (
    <ChatThread
      messages={chat.messages}
      emptyText="Ask about parts, compatibility or your order. We reply here."
      notice={chat.isClosed ? 'This conversation is closed. Write again to reopen it.' : undefined}
      ordersPath="/orders"
      attachMenu={<AttachMenu product={product} onAttach={attach} />}
      attachment={attached && <AttachmentChip attachment={attached} onRemove={() => attach(undefined)} />}
      onSend={async (text) => {
        await sendSupportMessage(text, attached);
        attach(undefined);
        await queryClient.invalidateQueries({ queryKey: ['support'] });
      }}
    />
  );
};

const SupportWidget: React.FC = () => {
  const { user } = useAuthStore();
  const { open, setOpen } = useSupportStore();
  const { available, unread } = useSupportUnread();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const openRequested = searchParams.get('support') === 'open';
  const signedIn = !!user;

  // The link in a support email. The parameter stays until sign-in, so that the chat opens after it too.
  useEffect(() => {
    if (!openRequested) return;
    setOpen(true);
    if (signedIn) {
      setSearchParams((params) => {
        params.delete('support');
        return params;
      }, { replace: true });
    }
  }, [openRequested, signedIn, setOpen, setSearchParams]);

  if (!available) return null;

  return (
    <>
      {open && (
        <section
          id="support-panel"
          aria-label="Support chat"
          className="theme-label fixed max-xl:top-18 xl:bottom-22 right-5 w-96 max-w-[calc(100vw-2.5rem)] h-128 max-h-[calc(100dvh-7.5rem)] flex flex-col rounded-[10px] border border-line shadow-2xl shadow-ink/25 overflow-hidden"
        >
          <header className="px-4 py-3 flex items-center gap-3 bg-navy text-white">
            <img src={logoSymbol} alt="" className="w-9 h-9 shrink-0" />
            <div>
              <h2 className="label-heading text-[17px]">Support</h2>
              <p className="text-[13px] text-line">A person will answer here and by email.</p>
            </div>
          </header>
          <div className="flex-1 min-h-0 flex flex-col bg-white">
            {user ? (
              <CustomerChat />
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center gap-4 p-6 text-center">
                <p className="text-[15px]">Sign in to ask a question. The answer will wait for you here.</p>
                <Link
                  to="/login"
                  state={{ from: location }}
                  id="support-login"
                  onClick={() => setOpen(false)}
                  className="h-11 px-6 flex items-center rounded-md bg-fit hover:bg-fit-dark text-sm font-bold transition-colors"
                >
                  Sign in
                </Link>
              </div>
            )}
          </div>
        </section>
      )}

      <button
        type="button"
        id="support-toggle"
        aria-label={open ? 'Close support chat' : 'Open support chat'}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="relative w-14 h-14 max-xl:hidden flex items-center justify-center rounded-full bg-cyan-400 text-black shadow-lg shadow-black/50 hover:bg-cyan-300 label:bg-brand label:text-white label:shadow-ink/25 label:hover:bg-brand-dark transition-colors cursor-pointer"
      >
        {open ? <CrossIcon className="w-6 h-6" /> : <ChatIcon className="w-7 h-7" />}
        {!open && unread > 0 && (
          <span
            id="support-unread"
            className="absolute -top-1 -right-1 min-w-5 h-5 px-1 flex items-center justify-center rounded-full bg-alert text-white text-xs font-bold"
          >
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
    </>
  );
};

export default SupportWidget;
