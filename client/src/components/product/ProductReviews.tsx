import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../api/errors';
import { deleteReview, getMyReview, getReviews, saveReview } from '../../api/reviews';
import { useAuthStore } from '../../store/authStore';
import type { Product, Review } from '../../types';
import Button from '../ui/Button';
import Modal from '../ui/Modal';
import Pagination from '../ui/Pagination';
import Skeleton from '../ui/Skeleton';
import Stars from '../ui/Stars';
import ReviewForm from './ReviewForm';

const PAGE_SIZE = 5;

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

const ProductReviews: React.FC<{ product: Product }> = ({ product }) => {
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Review | null>(null);
  const user = useAuthStore((s) => s.user);
  const location = useLocation();
  const queryClient = useQueryClient();
  const reviewsKey = ['reviews', product.group?.id ?? product.id];

  const { data: reviews, isLoading, isError } = useQuery({
    queryKey: [...reviewsKey, 'list', page],
    queryFn: () => getReviews(product.id, page, PAGE_SIZE),
    placeholderData: (previous) => previous,
  });

  const { data: mine } = useQuery({
    queryKey: [...reviewsKey, 'mine'],
    queryFn: () => getMyReview(product.id),
    enabled: !!user,
  });

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: reviewsKey }),
      queryClient.invalidateQueries({ queryKey: ['product'] }),
      queryClient.invalidateQueries({ queryKey: ['products'] }),
    ]);

  const saveMutation = useMutation({
    mutationFn: ({ rating, text }: { rating: number; text: string }) => saveReview(product.id, rating, text),
    onSuccess: async () => {
      toast.success('Review saved');
      await refresh();
      setEditing(false);
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, 'Failed to save the review')),
  });

  const deleteMutation = useMutation({
    mutationFn: (review: Review) => deleteReview(review.id),
    onSuccess: async () => {
      toast.success('Review deleted');
      setDeleteTarget(null);
      setEditing(false);
      setPage(1);
      await refresh();
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, 'Failed to delete the review')),
  });

  const myReview = user ? mine?.review : null;
  const showForm = !!user && !!mine && (myReview ? editing : mine.canReview);

  return (
    <section className="scroll-mt-20" id="product-reviews">
      <h2 className="label-heading text-[21px] sm:text-2xl mb-4">Reviews</h2>
      <div className="grid gap-8 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-12">
        <div className="space-y-5">
          {product.averageRating != null && (
            <div className="flex items-center gap-4" id="reviews-average">
              <span className="label-number text-[44px]">{product.averageRating.toFixed(1)}</span>
              <div className="space-y-1">
                <Stars value={product.averageRating} />
                <p className="text-[13px] text-ink-soft">
                  {product.reviewCount} {product.reviewCount === 1 ? 'review' : 'reviews'}
                </p>
              </div>
            </div>
          )}
          {showForm ? (
            <ReviewForm
              key={myReview?.id ?? 'new'}
              review={myReview ?? null}
              saving={saveMutation.isPending}
              onSave={(rating, text) => saveMutation.mutate({ rating, text })}
              onCancel={myReview ? () => setEditing(false) : undefined}
            />
          ) : (
            !myReview && (
              <p className="text-[15px] text-ink-soft" id="reviews-hint">
                Customers can leave a review once their order is completed.
                {!user && (
                  <>
                    {' '}
                    <Link to="/login" state={{ from: location }} className="font-semibold text-brand hover:underline">
                      Sign in
                    </Link>{' '}
                    if you bought this product.
                  </>
                )}
              </p>
            )
          )}
        </div>

        <div>
          {isLoading && <Skeleton className="h-20 w-full" />}
          {isError && <p className="text-sm text-alert-ink">Failed to load reviews.</p>}
          {reviews?.totalCount === 0 && <p className="text-[15px] text-ink-soft">No reviews yet.</p>}
          <ul className="divide-y divide-line" id="reviews-list">
            {reviews?.items.map((review) => {
              const isMine = review.id === myReview?.id;
              return (
                <li key={review.id} className="py-4 first:pt-0">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                    <Stars value={review.rating} />
                    <span className="text-[15px] font-bold">{isMine ? 'You' : review.author}</span>
                    {review.isDemo && (
                      <span
                        title="Generated for demonstration, not written by a real customer"
                        className="rounded border border-field bg-white px-1.5 text-xs font-semibold text-ink-soft"
                      >
                        Demo
                      </span>
                    )}
                    <span className="text-[13px] text-ink-soft">
                      {formatDate(review.createdAt)}
                      {review.editedAt && ' · edited'}
                    </span>
                    {(isMine || user?.role === 'Admin') && (
                      <span className="ml-auto flex gap-3 text-sm font-semibold">
                        {isMine && (
                          <button
                            type="button"
                            id="review-edit"
                            onClick={() => setEditing(true)}
                            className="text-brand hover:underline cursor-pointer"
                          >
                            Edit
                          </button>
                        )}
                        <button
                          type="button"
                          id={`review-delete-${review.id}`}
                          onClick={() => setDeleteTarget(review)}
                          className="text-alert-ink hover:underline cursor-pointer"
                        >
                          Delete
                        </button>
                      </span>
                    )}
                  </div>
                  {review.text && (
                    <p className="mt-2 max-w-[70ch] text-[15px] whitespace-pre-line wrap-anywhere">{review.text}</p>
                  )}
                </li>
              );
            })}
          </ul>
          <Pagination page={page} totalCount={reviews?.totalCount ?? 0} pageSize={PAGE_SIZE} onPageChange={setPage} />
        </div>
      </div>

      <Modal isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete review" size="sm" light>
        <p className="text-[15px] mb-5">Delete this review? This cannot be undone.</p>
        <div className="flex gap-2">
          <Button
            variant="danger"
            size="sm"
            loading={deleteMutation.isPending}
            onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget)}
            id="review-delete-confirm"
          >
            Delete
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(null)}>Cancel</Button>
        </div>
      </Modal>
    </section>
  );
};

export default ProductReviews;
