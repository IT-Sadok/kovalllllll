import { api } from './axiosInstance';
import { unwrap, unwrapPaged } from './response';
import type { ApiResponse, SupportChat, SupportConversation, SupportMessage } from '../types';

export const getMySupportChat = () => api.get<ApiResponse<SupportChat>>('/support/chat').then(unwrap);

export const sendSupportMessage = (text: string, productId?: string) =>
  api.post<ApiResponse<SupportMessage>>('/support/chat/messages', { text, productId }).then(unwrap);

export const markMySupportChatRead = () => api.post<ApiResponse>('/support/chat/read');

export const getSupportConversations = (closed: boolean, page: number, pageSize: number) =>
  api
    .get<ApiResponse<SupportConversation[]>>('/support/conversations', { params: { closed, page, pageSize } })
    .then(unwrapPaged);

export const getSupportUnreadCount = () =>
  api.get<ApiResponse<number>>('/support/conversations/unread-count').then(unwrap);

export const getSupportConversation = (id: string) =>
  api.get<ApiResponse<SupportChat>>(`/support/conversations/${id}`).then(unwrap);

export const replyToSupportConversation = (id: string, text: string) =>
  api.post<ApiResponse<SupportMessage>>(`/support/conversations/${id}/messages`, { text }).then(unwrap);

export const markSupportConversationRead = (id: string) =>
  api.post<ApiResponse>(`/support/conversations/${id}/read`);

export const assignSupportConversation = (id: string) =>
  api.post<ApiResponse>(`/support/conversations/${id}/assign`);

export const closeSupportConversation = (id: string) =>
  api.post<ApiResponse>(`/support/conversations/${id}/close`);
