import React, { useCallback, useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../api/errors';
import {
  assignSupportConversation,
  closeSupportConversation,
  getSupportConversation,
  markSupportConversationRead,
  replyToSupportConversation,
} from '../../api/support';
import { useMarkRead } from '../../hooks/useMarkRead';
import { useAuthStore } from '../../store/authStore';
import type { ChatAttachment } from '../../types';
import AttachmentChip from '../support/AttachmentChip';
import ChatThread from '../support/ChatThread';
import Button from '../ui/Button';
import Skeleton from '../ui/Skeleton';
import { ChevronDownIcon } from '../ui/icons';
import AttachProduct from './AttachProduct';
import CustomerOrders from './CustomerOrders';

interface SupportConversationViewProps {
  id: string;
  onBack: () => void;
}

const SupportConversationView: React.FC<SupportConversationViewProps> = ({ id, onBack }) => {
  const queryClient = useQueryClient();
  const myEmail = useAuthStore((s) => s.user?.email);
  const [attachment, setAttachment] = useState<ChatAttachment>();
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

  if (isError && !chat) {
    return (
      <div className="p-5 space-y-3">
        <p className="text-sm text-alert-ink">Failed to load the conversation.</p>
        <Button variant="outline" size="sm" onClick={onBack} className="lg:hidden">Back to conversations</Button>
      </div>
    );
  }
  if (!chat) return <div className="p-5"><Skeleton className="h-20 w-full" /></div>;

  const closedBy = chat.closedByEmail === myEmail ? 'you' : chat.closedByEmail;
  const assignee = chat.assignedToEmail === myEmail ? 'you' : chat.assignedToEmail;

  return (
    <div className="flex-1 min-h-0 flex flex-col xl:grid xl:grid-cols-[minmax(0,1fr)_236px] xl:grid-rows-[auto_minmax(0,1fr)]">
      <header className="flex items-center gap-2.5 px-4 min-h-15.25 py-2.5 border-b border-line">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to conversations"
          className="lg:hidden -ml-2 p-2 text-brand cursor-pointer"
        >
          <ChevronDownIcon className="w-5 h-5 rotate-90" />
        </button>
        <div className="flex-1 min-w-0" id="support-assignee">
          <h2 className="truncate font-bold">{chat.customerEmail}</h2>
          <p className="truncate text-[13px] text-ink-soft">{assignee ? `Handled by ${assignee}` : 'Not taken'}</p>
        </div>
        {!chat.isClosed && (
          <>
            {chat.assignedToEmail !== myEmail && (
              <Button variant="outline" size="sm" onClick={assign} id="support-assign" className="whitespace-nowrap">
                {chat.assignedToEmail ? 'Take over' : 'Take'}
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={close} id="support-close" title="Close conversation">Close</Button>
          </>
        )}
      </header>
      {chat.customerId && (
        <CustomerOrders
          customerId={chat.customerId}
          className="xl:col-start-2 xl:row-start-1 xl:row-span-2 xl:min-h-0 xl:border-l border-line"
        />
      )}
      <div className="flex-1 min-h-0 min-w-0 flex flex-col">
        <ChatThread
          asAdmin
          messages={chat.messages}
          emptyText="No messages yet."
          notice={chat.isClosed ? `Closed${closedBy ? ` by ${closedBy}` : ''}. A new message reopens it.` : undefined}
          ordersPath={`/admin/orders?customer=${chat.customerId}`}
          attachMenu={<AttachProduct onAttach={setAttachment} />}
          attachment={attachment && <AttachmentChip attachment={attachment} onRemove={() => setAttachment(undefined)} />}
          onSend={async (text) => {
            await replyToSupportConversation(id, text, attachment);
            setAttachment(undefined);
            await refresh();
          }}
        />
      </div>
    </div>
  );
};

export default SupportConversationView;
