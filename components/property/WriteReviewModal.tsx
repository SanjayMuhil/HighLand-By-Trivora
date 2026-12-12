'use client';

import React, { useEffect, useState } from 'react';
import { Star, UploadSimple, X } from '@phosphor-icons/react';
import { api, DemoReviewRecord, ReviewTravelerType } from '@/src/lib/api';
import { HIGHLAND_ROOMS } from '@/src/data/rooms';
import { today } from '@/src/utils/dateAndPrice';
import { Button } from '../Button';

const TRAVELER_TYPES: ReviewTravelerType[] = ['Couples', 'Family', 'Solo', 'Friends', 'Business'];

export function WriteReviewModal({
  open,
  initialReview,
  onClose,
  onSaved,
}: {
  open: boolean;
  initialReview?: DemoReviewRecord | null;
  onClose: () => void;
  onSaved?: () => void;
}) {
  const [starRating, setStarRating] = useState(5);
  const [cleanliness, setCleanliness] = useState(9);
  const [staff, setStaff] = useState(10);
  const [amenities, setAmenities] = useState(9);
  const [condition, setCondition] = useState(9);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [travelerType, setTravelerType] = useState<ReviewTravelerType>('Family');
  const [stayLabel, setStayLabel] = useState('');
  const [roomId, setRoomId] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => {
      if (initialReview) {
        setStarRating(initialReview.starRating);
        setCleanliness(Math.round(initialReview.cleanliness));
        setStaff(Math.round(initialReview.staff));
        setAmenities(Math.round(initialReview.amenities));
        setCondition(Math.round(initialReview.condition));
        setTitle(initialReview.title || '');
        setComment(initialReview.comment);
        setTravelerType(initialReview.travelerType);
        setStayLabel(initialReview.stayLabel);
        setRoomId(initialReview.roomId || '');
        setFiles([]);
      } else {
        setStarRating(5);
        setCleanliness(9);
        setStaff(10);
        setAmenities(9);
        setCondition(9);
        setTitle('');
        setComment('');
        setTravelerType('Family');
        setStayLabel(today().slice(0, 7));
        setRoomId('');
        setFiles([]);
      }
      setError(null);
    }, 0);
    return () => clearTimeout(t);
  }, [open, initialReview]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const len = comment.trim().length;
    if (len < 20 || len > 1000) {
      setError('Review comment must be between 20 and 1000 characters.');
      return;
    }

    setSaving(true);
    try {
      if (initialReview) {
        await api.reviews.update(initialReview.id, {
          starRating,
          cleanliness,
          staff,
          amenities,
          condition,
          title: title.trim() || undefined,
          comment: comment.trim(),
          travelerType,
          stayLabel,
        });
      } else {
        await api.reviews.create({
          starRating,
          cleanliness,
          staff,
          amenities,
          condition,
          title: title.trim() || undefined,
          comment: comment.trim(),
          travelerType,
          stayLabel,
          roomId: roomId || undefined,
          files,
        });
      }
      onSaved?.();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save review.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[85] bg-black/55 flex items-end md:items-center justify-center p-0 md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="write-review-title"
      onClick={onClose}
    >
      <div
        className="w-full md:max-w-[600px] max-h-[92dvh] overflow-y-auto bg-white rounded-t-[24px] md:rounded-[20px] shadow-2xl border border-[#E5E7EB] p-5 sm:p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
          <div>
            <h2 id="write-review-title" className="text-xl font-bold text-[#1A1A1A]">
              {initialReview ? 'Edit your review' : 'Write a review for HIGHLAND'}
            </h2>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Share your experience to help upcoming travelers.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close review modal"
            className="w-11 h-11 rounded-full border border-[#D1D5DB] inline-flex items-center justify-center text-[#1A1A1A] hover:bg-[#F3F4F6] cursor-pointer shrink-0"
          >
            <X weight="regular" className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 text-sm text-[#991B1B]">
              {error}
            </div>
          )}

          {/* Star rating */}
          <div>
            <span className="block text-xs font-bold uppercase tracking-wide text-[#6B7280] mb-1.5">
              Overall rating
            </span>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setStarRating(star)}
                  aria-label={`${star} star${star > 1 ? 's' : ''}`}
                  className="w-11 h-11 rounded-full hover:bg-[#FFF8E1] inline-flex items-center justify-center cursor-pointer"
                >
                  <Star
                    weight={star <= starRating ? 'fill' : 'regular'}
                    className={`w-6 h-6 ${star <= starRating ? 'text-[#FFC83D]' : 'text-[#D1D5DB]'}`}
                  />
                </button>
              ))}
              <span className="ml-2 text-sm font-bold text-[#1A1A1A]">{starRating} / 5</span>
            </div>
          </div>

          {/* 4 Category scores */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl bg-[#FAFAFA] border border-[#E5E7EB] p-3.5">
            {[
              { label: 'Cleanliness', val: cleanliness, setter: setCleanliness },
              { label: 'Staff & Hospitality', val: staff, setter: setStaff },
              { label: 'Amenities', val: amenities, setter: setAmenities },
              { label: 'Condition & Comfort', val: condition, setter: setCondition },
            ].map((item) => (
              <label key={item.label} className="block space-y-1">
                <div className="flex items-center justify-between text-xs font-semibold text-[#1A1A1A]">
                  <span>{item.label}</span>
                  <span className="text-[#168A4A]">{item.val}/10</span>
                </div>
                <input
                  suppressHydrationWarning
                  type="range"
                  min={2}
                  max={10}
                  step={1}
                  value={item.val}
                  onChange={(e) => item.setter(Number(e.target.value))}
                  className="w-full accent-[#FFC83D]"
                />
              </label>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block text-xs font-semibold text-[#1A1A1A]">
              Traveler type
              <select
                suppressHydrationWarning
                value={travelerType}
                onChange={(e) => setTravelerType(e.target.value as ReviewTravelerType)}
                className="mt-1 w-full min-h-[44px] rounded-xl border border-[#D1D5DB] px-3 text-sm bg-white font-normal"
              >
                {TRAVELER_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs font-semibold text-[#1A1A1A]">
              Stay month
              <input
                suppressHydrationWarning
                type="month"
                value={stayLabel}
                onChange={(e) => setStayLabel(e.target.value)}
                className="mt-1 w-full min-h-[44px] rounded-xl border border-[#D1D5DB] px-3 text-sm bg-white font-normal"
              />
            </label>

            {!initialReview && (
              <label className="block text-xs font-semibold text-[#1A1A1A]">
                Room stayed in
                <select
                  suppressHydrationWarning
                  value={roomId}
                  onChange={(e) => setRoomId(e.target.value)}
                  className="mt-1 w-full min-h-[44px] rounded-xl border border-[#D1D5DB] px-3 text-sm bg-white font-normal"
                >
                  <option value="">Any / General stay</option>
                  {HIGHLAND_ROOMS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          <label className="block text-xs font-semibold text-[#1A1A1A]">
            Review title (optional)
            <input
              suppressHydrationWarning
              type="text"
              maxLength={100}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Peaceful misty mornings in Mankulam"
              className="mt-1 w-full min-h-[44px] rounded-xl border border-[#D1D5DB] px-3.5 text-sm font-normal"
            />
          </label>

          <label className="block text-xs font-semibold text-[#1A1A1A]">
            Your review (20–1000 characters)
            <textarea
              suppressHydrationWarning
              required
              rows={4}
              maxLength={1000}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Tell future guests about the room, views, breakfast, and front desk..."
              className="mt-1 w-full rounded-xl border border-[#D1D5DB] p-3 text-sm font-normal"
            />
            <span className="block text-[11px] font-normal text-[#6B7280] mt-1">
              {comment.trim().length} / 1000 characters
            </span>
          </label>

          {!initialReview && (
            <div>
              <span className="block text-xs font-semibold text-[#1A1A1A] mb-1">
                Photos (optional, up to 3)
              </span>
              <label className="inline-flex items-center gap-2 rounded-full border border-[#D1D5DB] bg-white px-4 min-h-[44px] text-xs font-bold text-[#1A1A1A] hover:bg-[#F9FAFB] cursor-pointer">
                <UploadSimple weight="regular" className="w-4 h-4" />
                {files.length > 0 ? `${files.length} photo(s) selected` : 'Add photos'}
                <input
                  suppressHydrationWarning
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  onChange={(e) => {
                    const picked = Array.from(e.target.files || []).slice(0, 3);
                    setFiles(picked);
                  }}
                  className="sr-only"
                />
              </label>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-[#E5E7EB]">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {saving ? 'Saving...' : initialReview ? 'Update review' : 'Submit review'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
