import { api } from './axiosInstance';
import { unwrap, unwrapPaged } from './response';
import type { ApiResponse, MyReview, Review } from '../types';

export const getReviews = (productId: string, page: number, pageSize: number) =>
  api.get<ApiResponse<Review[]>>(`/products/${productId}/reviews`, { params: { page, pageSize } }).then(unwrapPaged);

export const getMyReview = (productId: string) =>
  api.get<ApiResponse<MyReview>>(`/products/${productId}/reviews/mine`).then(unwrap);

export const saveReview = (productId: string, rating: number, text: string) =>
  api.put<ApiResponse<Review>>(`/products/${productId}/reviews/mine`, { rating, text }).then(unwrap);

export const deleteReview = (reviewId: string) =>
  api.delete<ApiResponse>(`/reviews/${reviewId}`);
