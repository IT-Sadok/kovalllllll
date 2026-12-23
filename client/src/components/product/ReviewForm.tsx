import React, { useState } from 'react';
import type { Review } from '../../types';
import Button from '../ui/Button';
import { StarIcon } from '../ui/icons';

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
        <legend className="text-[15px] font-semibold mb-1">{review ? 'Edit your review' : 'Rate this product'}</legend>
        <div className="flex items-center">
          {RATING_LABELS.map((label, index) => {
            const value = index + 1;
            return (
              <label
                key={value}
                onMouseEnter={() => setHovered(value)}
                className={`pr-1 cursor-pointer transition-colors rounded has-focus-visible:outline-3 has-focus-visible:outline-brand ${
                  value <= shown ? 'text-ink' : 'text-[#c3cbe0]'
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
                <StarIcon className="w-7 h-7" />
              </label>
            );
          })}
          <span className="ml-2 text-sm text-ink-soft">{shown > 0 && RATING_LABELS[shown - 1]}</span>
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
        className="block w-full rounded-md border border-field bg-white px-3 py-2.5 text-[15px] text-ink placeholder:text-ink-soft"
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
