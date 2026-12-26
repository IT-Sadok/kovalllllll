import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getSupportConversations } from '../../api/support';
import SupportConversationView from '../../components/admin/SupportConversationView';
import Pagination from '../../components/ui/Pagination';
import Skeleton from '../../components/ui/Skeleton';
import { useAdminTodo } from '../../hooks/useAdminTodo';
import { useEveryMinute } from '../../hooks/useEveryMinute';
import { useAuthStore } from '../../store/authStore';
import type { SupportConversation, SupportConversationState } from '../../types';
import { formatTimeAgo } from '../../utils/timeAgo';

const PAGE_SIZE = 20;

const TABS: { state: SupportConversationState; empty: string }[] = [
  { state: 'Waiting', empty: 'Nobody is waiting for an answer.' },
  { state: 'Answered', empty: 'No answered conversations.' },
  { state: 'Closed', empty: 'No closed conversations.' },
];

const AdminSupportPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const myEmail = useAuthStore((s) => s.user?.email);
  const { waitingSupport } = useAdminTodo();
  const [tab, setTab] = useState(TABS[0]);
  const [page, setPage] = useState(1);
  const selectedId = searchParams.get('conversation');
  useEveryMinute();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['support', 'conversations', tab.state, page],
    queryFn: () => getSupportConversations(tab.state, page, PAGE_SIZE),
  });

  const assigneeText = (email?: string | null) => {
    if (!email) return 'Not taken';
    return email === myEmail ? 'Handled by you' : `Handled by ${email}`;
  };

  const renderConversation = (conversation: SupportConversation, index: number) => {
    const longestWait = tab.state === 'Waiting' && page === 1 && index === 0;

    return (
      <li key={conversation.id}>
        <button
          type="button"
          id={`support-conversation-${conversation.id}`}
          aria-current={conversation.id === selectedId}
          onClick={() => setSearchParams({ conversation: conversation.id })}
          className={`w-full px-4 py-3 text-left transition-colors cursor-pointer focus-visible:-outline-offset-3! ${
            conversation.id === selectedId ? 'bg-pale' : 'hover:bg-page'
          }`}
        >
          <span className="flex items-center gap-2.5">
            <span className="flex-1 truncate text-[15px] font-semibold">{conversation.customerEmail}</span>
            <span
              className={`text-[13px] whitespace-nowrap ${
                longestWait ? 'px-1.75 rounded bg-fit font-bold' : 'text-ink-soft'
              }`}
            >
              {formatTimeAgo(conversation.lastMessageAt)}
            </span>
          </span>
          <span className={`block my-0.5 truncate text-sm ${conversation.unreadCount > 0 ? 'font-semibold' : 'text-ink-soft'}`}>
            {conversation.lastMessage}
          </span>
          <span className="block truncate text-[13px] text-ink-soft">{assigneeText(conversation.assignedToEmail)}</span>
        </button>
      </li>
    );
  };

  return (
    <div className="page-enter lg:max-w-350 mx-auto lg:px-7 lg:pt-6 lg:pb-7">
      <h1 className="max-lg:sr-only label-heading text-[32px] mb-4">Support</h1>

      <div className="grid lg:grid-cols-[290px_minmax(0,1fr)] h-[calc(100dvh-7.25rem)] lg:h-[calc(100dvh-10.5rem)] min-h-110 lg:rounded-lg max-lg:border-b lg:border border-line bg-white overflow-hidden">
        <div className={`${selectedId ? 'hidden lg:flex' : 'flex'} flex-col min-h-0 min-w-0 lg:border-r border-line`}>
          <div className="flex gap-1 p-3 border-b border-line">
            {TABS.map((option) => (
              <button
                key={option.state}
                type="button"
                id={`support-tab-${option.state.toLowerCase()}`}
                aria-pressed={option.state === tab.state}
                onClick={() => {
                  setTab(option);
                  setPage(1);
                }}
                className={`flex-1 h-9 flex items-center justify-center gap-1.5 rounded-md text-sm font-semibold transition-colors cursor-pointer ${
                  option.state === tab.state ? 'bg-pale text-brand' : 'text-ink-soft hover:text-ink'
                }`}
              >
                {option.state}
                {option.state === 'Waiting' && waitingSupport > 0 && (
                  <span className="min-w-4.5 h-4.5 px-1 flex items-center justify-center rounded-full bg-fit text-ink text-[11px] font-bold">
                    {waitingSupport > 99 ? '99+' : waitingSupport}
                  </span>
                )}
              </button>
            ))}
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto">
            {isLoading && <div className="p-4"><Skeleton className="h-16 w-full" /></div>}
            {isError && !data && <p className="p-4 text-sm text-alert-ink">Failed to load conversations.</p>}
            {data?.totalCount === 0 && <p className="p-4 text-sm text-ink-soft">{tab.empty}</p>}
            <ul className="divide-y divide-line" id="support-conversations">
              {data?.items.map(renderConversation)}
            </ul>
            <div className="pb-4">
              <Pagination page={page} totalCount={data?.totalCount ?? 0} pageSize={PAGE_SIZE} onPageChange={setPage} />
            </div>
          </div>
        </div>

        <div className={`${selectedId ? 'flex' : 'hidden lg:flex'} flex-col min-h-0 min-w-0`}>
          {selectedId ? (
            <SupportConversationView key={selectedId} id={selectedId} onBack={() => setSearchParams({})} />
          ) : (
            <p className="m-auto text-sm text-ink-soft">Choose a conversation to read and reply.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminSupportPage;
