'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle, PencilSimple, Star } from '@phosphor-icons/react';
import { SITE_CONFIG } from '@/src/config';
import { api, DemoReviewRecord, subscribeDemoStoreChange } from '@/src/lib/api';
import { isAdminUser } from '@/src/lib/auth';
import { useAuth } from '@/components/AuthProvider';
import { Button } from '@/components/Button';
import { ReviewCard } from '@/components/ReviewCard';
import { WriteReviewModal } from '@/components/property/WriteReviewModal';

export default function FeedbackPage() {
  const router = useRouter();
  const { user } = useAuth();
  const adminOk = isAdminUser(user);

  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const [reviews, setReviews] = useState<DemoReviewRecord[]>([]);
  const [writeOpen, setWriteOpen] = useState(false);
  const [editingReview, setEditingReview] = useState<DemoReviewRecord | null>(null);

  const loadReviews = useCallback(() => {
    api.reviews
      .listPublic()
      .then((res) => setReviews(res.reviews))
      .catch(() => {});
  }, []);

  useEffect(() => {
    document.title = `Guest Feedback & Reviews | ${SITE_CONFIG.hotelName}`;
    const timer = setTimeout(loadReviews, 0);
    const unsub = subscribeDemoStoreChange(loadReviews);
    return () => {
      clearTimeout(timer);
      unsub();
    };
  }, [loadReviews]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim().length < 5) return;
    const text = encodeURIComponent(
      `Feedback (${rating}/5 stars) for ${SITE_CONFIG.propertyName}: ${message.trim()}`
    );
    window.open(`${SITE_CONFIG.whatsappHref}?text=${text}`, '_blank', 'noopener,noreferrer');
    setSubmitted(true);
  };

  return (
    <div className="max-w-[1100px] mx-auto px-4 md:px-6 py-12 md:py-16 space-y-12">
      <div className="max-w-[720px] space-y-6">
        <header>
          <h1 className="text-3xl md:text-[38px] font-bold text-[#1A1A1A]">Share your feedback</h1>
          <p className="mt-2.5 text-base text-[#374151]">
            Tell our Mankulam hosting team about your stay or search experience, or publish a verified guest review.
          </p>
        </header>

        <form onSubmit={handleSubmit} className="rounded-[20px] border border-[#E5E7EB] p-5 md:p-7 space-y-5">
          <div>
            <p className="text-sm font-semibold text-[#1A1A1A] mb-2">Quick rating via WhatsApp</p>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  aria-label={`Rate ${n} out of 5`}
                  className="w-11 h-11 rounded-full border border-[#D1D5DB] flex items-center justify-center cursor-pointer hover:bg-[#FFF8E1]"
                >
                  <Star
                    weight={n <= rating ? 'fill' : 'regular'}
                    className={`w-5 h-5 ${n <= rating ? 'text-[#FFC83D]' : 'text-[#9CA3AF]'}`}
                  />
                </button>
              ))}
            </div>
          </div>

          <label className="block text-sm font-semibold text-[#1A1A1A]">
            Comments
            <textarea
              suppressHydrationWarning
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your comments for our team..."
              className="mt-1.5 w-full rounded-2xl border border-[#D1D5DB] p-3.5 text-sm font-normal"
            />
          </label>

          {submitted && (
            <p className="text-sm text-[#168A4A] flex items-center gap-2 font-medium">
              <CheckCircle weight="regular" className="w-4 h-4" />
              Ready in WhatsApp. Thank you for helping us improve {SITE_CONFIG.propertyName}.
            </p>
          )}

          <Button type="submit" variant="primary">
            Send feedback on WhatsApp
          </Button>
        </form>
      </div>

      {/* Synced Guest Reviews Section */}
      <section className="pt-8 border-t border-[#E5E7EB] space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-[#1A1A1A]">Published guest reviews</h2>
            <p className="text-sm text-[#6B7280] mt-0.5">
              Synced live across Home, {SITE_CONFIG.propertyName}, and Feedback.
            </p>
          </div>
          <Button
            variant="primary"
            onClick={() => {
              if (!user) {
                router.push('/signin?redirect=/company/feedback');
                return;
              }
              setEditingReview(null);
              setWriteOpen(true);
            }}
          >
            <PencilSimple weight="regular" className="w-4 h-4" />
            {user ? 'Write a review' : 'Sign in to write a review'}
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {reviews.map((rev) => {
            const isAuthor = Boolean(user && user.email === rev.authorEmail);
            return (
              <ReviewCard
                key={rev.id}
                review={rev}
                canEdit={isAuthor}
                canDelete={isAuthor || adminOk}
                isAdmin={adminOk}
                onEdit={(target) => {
                  setEditingReview(target);
                  setWriteOpen(true);
                }}
                onDelete={async (target) => {
                  if (!window.confirm('Delete this review?')) return;
                  if (adminOk && !isAuthor) {
                    await api.admin.deleteReview(target.id);
                  } else {
                    await api.reviews.deleteOwn(target.id);
                  }
                  loadReviews();
                }}
                onToggleHidden={async (target) => {
                  await api.admin.toggleReviewVisibility(target.id, !target.hidden);
                  loadReviews();
                }}
              />
            );
          })}
        </div>
      </section>

      <WriteReviewModal
        open={writeOpen}
        initialReview={editingReview}
        onClose={() => setWriteOpen(false)}
        onSaved={loadReviews}
      />
    </div>
  );
}
