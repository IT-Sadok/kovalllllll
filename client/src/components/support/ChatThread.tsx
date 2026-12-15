import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../api/errors';
import { useAuthStore } from '../../store/authStore';
import type { SupportMessage } from '../../types';
import { formatChatTime } from '../../utils/chatTime';

const MAX_LENGTH = 2000;

interface ChatThreadProps {
  messages: SupportMessage[];
  asAdmin?: boolean;
  emptyText: string;
  notice?: string;
  attachment?: React.ReactNode;
  onSend: (text: string) => Promise<unknown>;
}

const ChatThread: React.FC<ChatThreadProps> = ({ messages, asAdmin = false, emptyText, notice, attachment, onSend }) => {
  const myEmail = useAuthStore((s) => s.user?.email);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const lastId = messages.at(-1)?.id;

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [lastId]);

  const send = async () => {
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      await onSend(text);
      setText('');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to send the message'));
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <div ref={listRef} role="log" id="chat-messages" className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-3">
        {messages.length === 0 && <p className="text-sm text-slate-400 text-center py-6">{emptyText}</p>}
        {messages.map((message) => {
          const own = message.fromAdmin === asAdmin;
          return (
            <div key={message.id} className={`flex flex-col ${own ? 'items-end' : 'items-start'}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm ${
                  own ? 'bg-cyan-500/15 border border-cyan-500/25 text-slate-100' : 'bg-white/5 border border-white/10 text-slate-200'
                }`}
              >
                {message.productId && (
                  <Link
                    to={`/products/${message.productId}`}
                    className="block mb-1 text-xs text-cyan-400 hover:text-cyan-300 transition-colors"
                  >
                    {message.productName ?? 'Product'}
                  </Link>
                )}
                <p className="whitespace-pre-line wrap-anywhere">{message.text}</p>
              </div>
              <span className="mt-1 text-[11px] text-slate-500">
                {message.adminEmail && `${message.adminEmail === myEmail ? 'You' : message.adminEmail} · `}
                {formatChatTime(message.createdAt)}
              </span>
            </div>
          );
        })}
        {notice && <p className="text-xs text-slate-500 text-center">{notice}</p>}
      </div>

      <form
        className="border-t border-white/10 p-3 space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        {attachment}
        <div className="flex items-end gap-2">
          <textarea
            id="chat-input"
            aria-label="Message"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void send();
              }
            }}
            maxLength={MAX_LENGTH}
            rows={1}
            placeholder="Write a message"
            className="flex-1 min-w-0 max-h-32 field-sizing-content resize-none bg-[#111827] border border-[rgba(0,212,255,0.12)] rounded-xl px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500/50 transition-colors"
          />
          <button
            type="submit"
            id="chat-send"
            aria-label="Send"
            disabled={!text.trim() || sending}
            className="shrink-0 w-10 h-10 flex items-center justify-center rounded-xl bg-cyan-400 text-black hover:bg-cyan-300 disabled:opacity-40 disabled:cursor-default transition-colors cursor-pointer"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        </div>
      </form>
    </>
  );
};

export default ChatThread;
