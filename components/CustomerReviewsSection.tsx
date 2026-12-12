'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { CaretLeft, CaretRight, PencilSimple } from '@phosphor-icons/react';
import { SITE_CONFIG } from '@/src/config';
import { api, DemoReviewRecord, subscribeDemoStoreChange } from '@/src/lib/api';
import { isAdminUser } from '@/src/lib/auth';
import { ratingLabel } from '@/src/utils/dateAndPrice';
import { usePrefersReducedMotion } from '@/src/utils/usePrefersReducedMotion';
import { useAuth } from './AuthProvider';
import { Button } from './Button';
import { ReviewCard } from './ReviewCard';
import { WriteReviewModal } from './property/WriteReviewModal';

export function CustomerReviewsSection() {
  const router = useRouter();
  const { user } = useAuth();
  const prefersReducedMotion = usePrefersReducedMotion();

  const [reviews, setReviews] = useState<DemoReviewRecord[]>([]);
  const [writeOpen, setWriteOpen] = useState(false);
  const [editingReview, setEditingReview] = useState<DemoReviewRecord | null>(null);

  const sliderRef = useRef<HTMLDivElement>(null);
  const [activeSlide, setActiveSlide] = useState(0);

  const load = () => {
    api.reviews
      .listPublic()
      .then((res) => setReviews(res.reviews))
      .catch(() => {});
  };

  useEffect(() => {
    const timer = setTimeout(load, 0);
    const unsub = subscribeDemoStoreChange(load);
    return () => {
      clearTimeout(timer);
      unsub();
    };
  }, []);

  // Show top 6 best & newest reviews (always prioritizing high-rated & user-submitted recent ones)
  const featured = [...reviews]
    .sort((a, b) => {
      if (a.isSample !== b.isSample) return a.isSample ? 1 : -1;
      if (b.starRating !== a.starRating) return b.starRating - a.starRating;
      return b.createdAt.localeCompare(a.createdAt);
    })
    .slice(0, 6);

  const totalCount = reviews.length;
  const averageScore =
    totalCount > 0
      ? Number((reviews.reduce((s, r) => s + r.overallScore, 0) / totalCount).toFixed(1))
      : 9.0;

  useEffect(() => {
    const onResize = () => {
      const el = sliderRef.current;
      if (el && window.innerWidth >= 768) {
        el.scrollTo({ left: 0, behavior: 'auto' });
        setActiveSlide(0);
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const scrollToSlide = (idx: number) => {
    const el = sliderRef.current;
    if (!el || featured.length === 0) return;
    const clamped = Math.max(0, Math.min(featured.length - 1, idx));
    const card = el.children[clamped] as HTMLElement | undefined;
    if (card) {
      el.scrollTo({
        left: card.offsetLeft - el.offsetLeft,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    }
    setActiveSlide(clamped);
  };

  const handleSliderScroll = () => {
    const el = sliderRef.current;
    if (!el || window.innerWidth >= 768) return;
    const width = el.clientWidth;
    if (width <= 0) return;
    const nextIdx = Math.round(el.scrollLeft / width);
    setActiveSlide(Math.max(0, Math.min(featured.length - 1, nextIdx)));
  };

  const handleWriteClick = () => {
    if (!user) {
      router.push('/signin?redirect=/');
      return;
    }
    setEditingReview(null);
    setWriteOpen(true);
  };

  const handleDeleteReview = async (rev: DemoReviewRecord) => {
    if (!window.confirm('Delete this review?')) return;
    await api.reviews.deleteOwn(rev.id);
    load();
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.45 }}
      aria-label="Customer Reviews"
      className="bg-white py-12 md:py-[72px] border-b border-[#E5E7EB]"
    >
      <div className="max-w-[1200px] mx-auto px-4 md:px-6">
        <div className="text-center mb-8">
          <h2 className="text-[32px] md:text-[38px] font-bold text-[#1A1A1A] leading-tight">
            Customer Reviews
          </h2>
          <p className="mt-2 text-base text-[#6B7280]">
            What our guests say about {SITE_CONFIG.propertyName}.
          </p>
        </div>

        {/* Summary & CTA bar */}
        <div className="mb-8 rounded-[16px] border border-[#E5E7EB] bg-[#FAFAFA] px-5 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-[#168A4A] text-white text-xl font-bold px-3.5 py-2">
              {averageScore.toFixed(1)}
            </span>
            <div>
              <p className="text-sm font-bold text-[#1A1A1A]">
                {ratingLabel(averageScore)} • out of 10
              </p>
              <p className="text-xs text-[#6B7280]">
                Based on {totalCount} verified &amp; guest reviews
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={`/properties/${SITE_CONFIG.propertySlug}#reviews`}
              className="text-sm font-medium text-[#374151] underline underline-offset-4 hover:text-[#1A1A1A] min-h-[44px] inline-flex items-center px-2"
            >
              See all reviews
            </Link>
            <Button variant="primary" size="md" onClick={handleWriteClick}>
              <PencilSimple weight="regular" className="w-4 h-4" />
              {user ? 'Write a review' : 'Sign in to write a review'}
            </Button>
          </div>
        </div>

        {/* Mobile slider controls & wrapper + Laptop 3-column grid */}
        <div className="relative">
          <button
            type="button"
            aria-label="Previous review"
            disabled={activeSlide === 0}
            onClick={() => scrollToSlide(activeSlide - 1)}
            className="md:hidden absolute left-1 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full border border-[#D1D5DB] bg-white shadow-md inline-flex items-center justify-center disabled:opacity-35 cursor-pointer"
          >
            <CaretLeft weight="regular" className="w-5 h-5 text-[#1A1A1A]" />
          </button>

          <button
            type="button"
            aria-label="Next review"
            disabled={activeSlide >= featured.length - 1}
            onClick={() => scrollToSlide(activeSlide + 1)}
            className="md:hidden absolute right-1 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full border border-[#D1D5DB] bg-white shadow-md inline-flex items-center justify-center disabled:opacity-35 cursor-pointer"
          >
            <CaretRight weight="regular" className="w-5 h-5 text-[#1A1A1A]" />
          </button>

          <div
            ref={sliderRef}
            onScroll={handleSliderScroll}
            className="flex md:grid md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 overflow-x-auto md:overflow-visible snap-x snap-mandatory md:snap-none no-scrollbar px-4 md:px-0"
          >
            {featured.map((rev) => {
              const isAuthor = Boolean(user && user.email === rev.authorEmail);
              const adminOk = isAdminUser(user);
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
                  onDelete={handleDeleteReview}
                  onToggleHidden={async (target) => {
                    await api.admin.toggleReviewVisibility(target.id, !target.hidden);
                    load();
                  }}
                  className="shrink-0 w-[calc(100%-32px)] md:w-auto snap-center snap-always"
                />
              );
            })}
          </div>

          {/* Mobile dots + counter */}
          {featured.length > 1 && (
            <div className="md:hidden mt-4 flex items-center justify-center gap-3">
              <div className="flex items-center gap-1.5">
                {featured.map((r, i) => (
                  <button
                    key={r.id}
                    type="button"
                    aria-label={`Review ${i + 1}`}
                    onClick={() => scrollToSlide(i)}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      i === activeSlide ? 'w-6 bg-[#FFC83D]' : 'w-2 bg-[#D1D5DB]'
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs font-semibold text-[#6B7280]">
                {activeSlide + 1} / {featured.length}
              </span>
            </div>
          )}
        </div>
      </div>

      <WriteReviewModal
        open={writeOpen}
        initialReview={editingReview}
        onClose={() => setWriteOpen(false)}
        onSaved={load}
      />
    </motion.section>
  );
}
