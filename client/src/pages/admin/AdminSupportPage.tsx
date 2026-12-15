import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../api/errors';
import {
  assignSupportConversation,
  closeSupportConversation,
  getSupportConversation,
  getSupportConversations,
  markSupportConversationRead,
  replyToSupportConversation,
} from '../../api/support';
import ChatThread from '../../components/support/ChatThread';
import Button from '../../components/ui/Button';
import Pagination from '../../components/ui/Pagination';
import Skeleton from '../../components/ui/Skeleton';
import { useMarkRead } from '../../hooks/useMarkRead';
import { useAuthStore } from '../../store/authStore';
import { formatChatTime } from '../../utils/chatTime';

const PAGE_SIZE = 20;

const Assignee: React.FC<{ email?: string | null }> = ({ email }) => {
  const myEmail = useAuthStore((s) => s.user?.email);

  if (!email) return <span className="block truncate text-[11px] text-amber-400">Not taken</span>;
  if (email === myEmail) return <span className="block truncate text-[11px] text-cyan-400">Handled by you</span>;
  return <span className="block truncate text-[11px] text-violet-400">Handled by {email}</span>;
};

const Conversation: React.FC<{ id: string; onBack: () => void }> = ({ id, onBack }) => {
  const queryClient = useQueryClient();
  const myEmail = useAuthStore((s) => s.user?.email);
  const { data: chat, isError } = useQuery({
    queryKey: ['support', 'conversation', id],
    queryFn: () => getSupportConversation(id),
  });

  const markRead = useCallback(() => markSupportConversationRead(id), [id]);
  useMarkRead(chat?.unreadCount ?? 0, markRead);

  useEffect(() => toast.dismiss(id), [id]);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['support'] });

  const assign = async () => {
    try {
      await assignSupportConversation(id);
      await refresh();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to take the conversation'));
    }
  };

  const close = async () => {
    try {
      await closeSupportConversation(id);
      await refresh();
      toast.success('Conversation closed');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to close the conversation'));
    }
  };

  if (isError && !chat) return <p className="p-5 text-sm text-red-400">Failed to load the conversation.</p>;
  if (!chat) return <div className="p-5"><Skeleton className="h-20 w-full" /></div>;

  const closedBy = chat.closedByEmail === myEmail ? 'you' : chat.closedByEmail;

  return (
    <>
      <header className="flex items-center gap-3 px-4 py-3 border-b border-white/10">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to conversations"
          className="lg:hidden text-slate-400 hover:text-white transition-colors cursor-pointer"
        >
          ←
        </button>
        <div className="flex-1 min-w-0" id="support-assignee">
          <h2 className="truncate text-sm font-semibold text-white">{chat.customerEmail}</h2>
          <Assignee email={chat.assignedToEmail} />
        </div>
        {chat.isClosed ? (
          <span className="text-xs text-slate-500">Closed</span>
        ) : (
          <>
            {chat.assignedToEmail !== myEmail && (
              <Button variant="outline" size="sm" onClick={assign} id="support-assign" className="whitespace-nowrap">
                {chat.assignedToEmail ? 'Take over' : 'Take'}
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={close} id="support-close" title="Close conversation">Close</Button>
          </>
        )}
      </header>
      <ChatThread
        asAdmin
        messages={chat.messages}
        emptyText="No messages yet."
        notice={chat.isClosed ? `Closed${closedBy ? ` by ${closedBy}` : ''}. A new message reopens it.` : undefined}
        onSend={async (text) => {
          await replyToSupportConversation(id, text);
          await refresh();
        }}
      />
    </>
  );
};

const AdminSupportPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [closed, setClosed] = useState(false);
  const [page, setPage] = useState(1);
  const selectedId = searchParams.get('conversation');

  const { data, isLoading, isError } = useQuery({
    queryKey: ['support', 'conversations', closed, page],
    queryFn: () => getSupportConversations(closed, page, PAGE_SIZE),
    placeholderData: (previous) => previous,
  });

  const showTab = (value: boolean) => {
    setClosed(value);
    setPage(1);
  };

  return (
    <div className="page-enter max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold text-white font-orbitron mb-6">Support</h1>

      <div className="grid lg:grid-cols-[22rem_1fr] h-[calc(100dvh-13rem)] min-h-96 rounded-2xl border border-[rgba(0,212,255,0.12)] bg-[#0d1220] overflow-hidden">
        <div className={`${selectedId ? 'hidden lg:flex' : 'flex'} flex-col min-h-0 border-r border-white/10`}>
          <div className="flex gap-1 p-3 border-b border-white/10">
            {[false, true].map((value) => (
              <button
                key={String(value)}
                type="button"
                id={value ? 'support-tab-closed' : 'support-tab-open'}
                aria-pressed={closed === value}
                onClick={() => showTab(value)}
                className={`flex-1 py-1.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  closed === value ? 'bg-cyan-500/10 text-cyan-400' : 'text-slate-400 hover:text-white'
                }`}
              >
                {value ? 'Closed' : 'Open'}
              </button>
            ))}
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto">
            {isLoading && <div className="p-4"><Skeleton className="h-16 w-full" /></div>}
            {isError && <p className="p-4 text-sm text-red-400">Failed to load conversations.</p>}
            {data?.totalCount === 0 && (
              <p className="p-4 text-sm text-slate-400">{closed ? 'No closed conversations.' : 'No open conversations.'}</p>
            )}
            <ul className="divide-y divide-white/5" id="support-conversations">
              {data?.items.map((conversation) => (
                <li key={conversation.id}>
                  <button
                    type="button"
                    id={`support-conversation-${conversation.id}`}
                    onClick={() => setSearchParams({ conversation: conversation.id })}
                    className={`w-full px-4 py-3 text-left transition-colors cursor-pointer ${
                      conversation.id === selectedId ? 'bg-cyan-500/10' : 'hover:bg-white/5'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span className="flex-1 truncate text-sm font-medium text-white">{conversation.customerEmail}</span>
                      <span className="text-[11px] text-slate-500">{formatChatTime(conversation.lastMessageAt)}</span>
                    </span>
                    <span className="mt-1 flex items-center gap-2">
                      <span
                        className={`flex-1 truncate text-xs ${conversation.unreadCount > 0 ? 'text-slate-200' : 'text-slate-500'}`}
                      >
                        {conversation.lastMessageFromAdmin && 'Support: '}
                        {conversation.lastMessage}
                      </span>
                      {conversation.unreadCount > 0 && (
                        <span className="min-w-5 h-5 px-1 flex items-center justify-center rounded-full bg-red-500 text-white text-xs font-bold">
                          {conversation.unreadCount}
                        </span>
                      )}
                    </span>
                    <Assignee email={conversation.assignedToEmail} />
                  </button>
                </li>
              ))}
            </ul>
            <Pagination page={page} totalCount={data?.totalCount ?? 0} pageSize={PAGE_SIZE} onPageChange={setPage} />
          </div>
        </div>

        <div className={`${selectedId ? 'flex' : 'hidden lg:flex'} flex-col min-h-0 min-w-0`}>
          {selectedId ? (
            <Conversation key={selectedId} id={selectedId} onBack={() => setSearchParams({})} />
          ) : (
            <p className="m-auto text-sm text-slate-500">Choose a conversation to read and reply.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminSupportPage;
