import React, { useState } from 'react';
import type { Review } from '../../types';
import Button from '../ui/Button';

const RATING_LABELS = ['Terrible', 'Bad', 'Okay', 'Good', 'Excellent'];
const MAX_TEXT_LENGTH = 2000;

interface ReviewFormProps {
  review: Review | null;
  saving: boolean;
  onSave: (rating: number, text: string) => void;
  onCancel?: () => void;
}

const ReviewForm: React.FC<ReviewFormProps> = ({ review, saving, onSave, onCancel }) => {
  const [rating, setRating] = useState(review?.rating ?? 0);
  const [hovered, setHovered] = useState(0);
  const [text, setText] = useState(review?.text ?? '');
  const shown = hovered || rating;

  return (
    <form
      id="review-form"
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(rating, text);
      }}
    >
      <fieldset onMouseLeave={() => setHovered(0)}>
        <legend className="text-sm font-medium text-slate-300 mb-1">{review ? 'Edit your review' : 'Rate this product'}</legend>
        <div className="flex items-center">
          {RATING_LABELS.map((label, index) => {
            const value = index + 1;
            return (
              <label
                key={value}
                onMouseEnter={() => setHovered(value)}
                className={`pr-1 text-3xl leading-none cursor-pointer transition-colors rounded has-focus-visible:outline-2 has-focus-visible:outline-cyan-400 ${
                  value <= shown ? 'text-amber-400' : 'text-slate-700'
                }`}
              >
                <input
                  type="radio"
                  name="rating"
                  id={`review-rating-${value}`}
                  className="sr-only"
                  aria-label={`${value} out of 5, ${label}`}
                  checked={rating === value}
                  onChange={() => setRating(value)}
                />
                ★
              </label>
            );
          })}
          <span className="ml-2 text-sm text-slate-400">{shown > 0 && RATING_LABELS[shown - 1]}</span>
        </div>
      </fieldset>
      <textarea
        id="review-text"
        aria-label="Review text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={MAX_TEXT_LENGTH}
        rows={4}
        placeholder="What did you like or dislike? (optional)"
        className="block w-full bg-[#111827] border border-[rgba(0,212,255,0.12)] rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500/50 transition-all duration-200"
      />
      <div className="flex gap-2">
        <Button type="submit" size="sm" loading={saving} disabled={rating === 0} id="review-submit">
          {review ? 'Save' : 'Post review'}
        </Button>
        {onCancel && <Button type="button" variant="ghost" size="sm" onClick={onCancel}>Cancel</Button>}
      </div>
    </form>
  );
};

export default ReviewForm;
