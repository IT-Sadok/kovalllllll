import { api } from './axiosInstance';
import { unwrap, unwrapPaged } from './response';
import type { ApiResponse, ChatAttachment, SupportChat, SupportConversation, SupportConversationState, SupportMessage } from '../types';

export const getMySupportChat = () => api.get<ApiResponse<SupportChat>>('/support/chat').then(unwrap);

const attachmentBody = (attachment?: ChatAttachment) => {
  switch (attachment?.kind) {
    case 'build':
      return { build: { name: attachment.name, items: attachment.items } };
    case 'order':
      return { orderId: attachment.order.id };
    case 'product':
      return { productId: attachment.product.id };
    default:
      return {};
  }
};

export const sendSupportMessage = (text: string, attachment?: ChatAttachment) =>
  api.post<ApiResponse<SupportMessage>>('/support/chat/messages', { text, ...attachmentBody(attachment) }).then(unwrap);

export const markMySupportChatRead = () => api.post<ApiResponse>('/support/chat/read');

export const getSupportConversations = (state: SupportConversationState, page: number, pageSize: number) =>
  api
    .get<ApiResponse<SupportConversation[]>>('/support/conversations', { params: { state, page, pageSize } })
    .then(unwrapPaged);

export const getSupportWaitingCount = () =>
  api.get<ApiResponse<number>>('/support/conversations/waiting-count').then(unwrap);

export const getSupportConversation = (id: string) =>
  api.get<ApiResponse<SupportChat>>(`/support/conversations/${id}`).then(unwrap);

export const replyToSupportConversation = (id: string, text: string, attachment?: ChatAttachment) =>
  api
    .post<ApiResponse<SupportMessage>>(`/support/conversations/${id}/messages`, { text, ...attachmentBody(attachment) })
    .then(unwrap);

export const markSupportConversationRead = (id: string) =>
  api.post<ApiResponse>(`/support/conversations/${id}/read`);

export const assignSupportConversation = (id: string) =>
  api.post<ApiResponse>(`/support/conversations/${id}/assign`);

export const closeSupportConversation = (id: string) =>
  api.post<ApiResponse>(`/support/conversations/${id}/close`);
