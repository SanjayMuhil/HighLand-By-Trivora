'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PencilSimple } from '@phosphor-icons/react';
import { SITE_CONFIG } from '@/src/config';
import { api, DemoReviewRecord, subscribeDemoStoreChange } from '@/src/lib/api';
import { isAdminUser } from '@/src/lib/auth';
import { PropertyData } from '@/src/data/rooms';
import { ratingLabel } from '@/src/utils/dateAndPrice';
import { useAuth } from '../AuthProvider';
import { Button } from '../Button';
import { ReviewCard } from '../ReviewCard';
import { WriteReviewModal } from './WriteReviewModal';

export function ReviewsSection({ property }: { property: PropertyData }) {
  const router = useRouter();
  const { user } = useAuth();
  const adminOk = isAdminUser(user);

  const [reviews, setReviews] = useState<DemoReviewRecord[]>([]);
  const [minScore, setMinScore] = useState<string>('');
  const [travelerType, setTravelerType] = useState<string>('');
  const [withPhotos, setWithPhotos] = useState(false);
  const [sortBy, setSortBy] = useState<'relevant' | 'newest' | 'highest' | 'lowest'>('newest');
  const [visibleCount, setVisibleCount] = useState(6);

  const [writeOpen, setWriteOpen] = useState(false);
  const [editingReview, setEditingReview] = useState<DemoReviewRecord | null>(null);

  const loadReviews = useCallback(() => {
    const fetcher = adminOk ? api.admin.listReviews() : api.reviews.listPublic();
    fetcher
      .then((res) => setReviews(res.reviews))
      .catch(() => {
        api.reviews.listPublic().then((res) => setReviews(res.reviews)).catch(() => {});
      });
  }, [adminOk]);

  useEffect(() => {
    const timer = setTimeout(loadReviews, 0);
    const unsub = subscribeDemoStoreChange(loadReviews);
    return () => {
      clearTimeout(timer);
      unsub();
    };
  }, [loadReviews]);

  const visibleReviews = useMemo(
    () => (adminOk ? reviews : reviews.filter((r) => !r.hidden)),
    [reviews, adminOk]
  );

  const stats = useMemo(() => {
    const nonHidden = reviews.filter((r) => !r.hidden);
    const total = nonHidden.length;
    if (total === 0) {
      return {
        avg: property.rating,
        total: 0,
        cleanliness: property.categoryScores.cleanliness,
        staff: property.categoryScores.staff,
        amenities: property.categoryScores.amenities,
        condition: property.categoryScores.condition,
      };
    }
    const avgOf = (pick: (r: DemoReviewRecord) => number) =>
      Number((nonHidden.reduce((s, r) => s + pick(r), 0) / total).toFixed(1));
    return {
      avg: avgOf((r) => r.overallScore),
      total,
      cleanliness: avgOf((r) => r.cleanliness),
      staff: avgOf((r) => r.staff),
      amenities: avgOf((r) => r.amenities),
      condition: avgOf((r) => r.condition),
    };
  }, [reviews, property]);

  const filtered = useMemo(() => {
    const list = visibleReviews.filter((r) => {
      if (minScore && r.overallScore < Number(minScore)) return false;
      if (travelerType && r.travelerType !== travelerType) return false;
      if (withPhotos && r.photos.length === 0) return false;
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'newest') sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    else if (sortBy === 'highest') sorted.sort((a, b) => b.overallScore - a.overallScore);
    else if (sortBy === 'lowest') sorted.sort((a, b) => a.overallScore - b.overallScore);
    else {
      sorted.sort((a, b) => {
        if (a.isSample !== b.isSample) return a.isSample ? 1 : -1;
        return b.overallScore - a.overallScore || b.createdAt.localeCompare(a.createdAt);
      });
    }
    return sorted;
  }, [visibleReviews, minScore, travelerType, withPhotos, sortBy]);

  const scoreBars = [
    { label: 'Cleanliness', score: stats.cleanliness },
    { label: 'Staff & service', score: stats.staff },
    { label: 'Amenities', score: stats.amenities },
    { label: 'Property conditions & facilities', score: stats.condition },
  ];

  const displayed = filtered.slice(0, visibleCount);

  const handleWriteClick = () => {
    if (!user) {
      router.push(`/signin?redirect=${encodeURIComponent(`/properties/${SITE_CONFIG.propertySlug}#reviews`)}`);
      return;
    }
    setEditingReview(null);
    setWriteOpen(true);
  };

  return (
    <section id="reviews" className="scroll-mt-36 pt-10 border-t border-[#E5E7EB] space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#1A1A1A]">Guest reviews</h2>
          <p className="text-sm text-[#6B7280] mt-0.5">
            Real feedback from verified stays and guests at {SITE_CONFIG.propertyName}.
          </p>
        </div>

        <Button variant="primary" onClick={handleWriteClick}>
          <PencilSimple weight="regular" className="w-4 h-4" />
          {user ? 'Write a review' : 'Sign in to write a review'}
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-[16px] border border-[#E5E7EB] bg-[#FAFAFA] p-6 space-y-4">
          <div className="flex items-center gap-3.5">
            <span className="rounded-xl bg-[#168A4A] text-white text-3xl font-bold px-4 py-2">
              {stats.avg.toFixed(1)}
            </span>
            <div>
              <p className="text-sm font-bold text-[#1A1A1A]">
                {SITE_CONFIG.propertyName} is rated {stats.avg.toFixed(1)} out of 10
              </p>
              <p className="text-base font-bold text-[#168A4A]">{ratingLabel(stats.avg)}</p>
              <p className="text-xs text-[#6B7280]">{stats.total} reviews</p>
            </div>
          </div>
          <p className="text-xs text-[#6B7280] pt-2 border-t border-[#E5E7EB]">
            Reviews update immediately across Home, Property Details, and Feedback.
          </p>
        </div>

        <div className="lg:col-span-7 rounded-[16px] border border-[#E5E7EB] bg-white p-6 space-y-4">
          <h3 className="text-base font-bold text-[#1A1A1A]">Score categories</h3>
          <div className="space-y-3.5">
            {scoreBars.map((bar) => (
              <div key={bar.label}>
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="font-medium text-[#1A1A1A]">{bar.label}</span>
                  <span className="font-bold text-[#1A1A1A]">{bar.score.toFixed(1)}</span>
                </div>
                <div className="h-2.5 rounded-full bg-[#F3F4F6] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#FFC83D]"
                    style={{ width: `${Math.min(100, bar.score * 10)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-4 pt-2">
        <div className="flex flex-wrap items-center justify-between gap-3 py-4 border-y border-[#E5E7EB]">
          <div className="flex flex-wrap items-center gap-2.5">
            <h3 className="text-lg font-bold text-[#1A1A1A] mr-2">All reviews</h3>

            <select
              suppressHydrationWarning
              aria-label="Filter by guest rating"
              value={minScore}
              onChange={(e) => {
                setMinScore(e.target.value);
                setVisibleCount(6);
              }}
              className="min-h-[44px] rounded-full border border-[#D1D5DB] bg-white px-4 text-xs sm:text-sm text-[#1A1A1A]"
            >
              <option value="">Guest rating: All</option>
              <option value="9">9+ Wonderful</option>
              <option value="8">8+ Very good</option>
            </select>

            <select
              suppressHydrationWarning
              aria-label="Filter by traveler type"
              value={travelerType}
              onChange={(e) => {
                setTravelerType(e.target.value);
                setVisibleCount(6);
              }}
              className="min-h-[44px] rounded-full border border-[#D1D5DB] bg-white px-4 text-xs sm:text-sm text-[#1A1A1A]"
            >
              <option value="">Traveler type: All</option>
              <option value="Couples">Couples</option>
              <option value="Family">Family</option>
              <option value="Solo">Solo</option>
              <option value="Friends">Friends</option>
              <option value="Business">Business</option>
            </select>

            <label className="min-h-[44px] inline-flex items-center gap-2 rounded-full border border-[#D1D5DB] px-4 text-xs sm:text-sm text-[#1A1A1A] cursor-pointer">
              <input
                suppressHydrationWarning
                type="checkbox"
                checked={withPhotos}
                onChange={(e) => {
                  setWithPhotos(e.target.checked);
                  setVisibleCount(6);
                }}
                className="w-4 h-4 accent-[#FFC83D]"
              />
              <span>Reviews with photos</span>
            </label>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs sm:text-sm text-[#6B7280]">Showing {filtered.length} reviews</span>
            <select
              suppressHydrationWarning
              aria-label="Sort reviews"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="min-h-[44px] rounded-full border border-[#D1D5DB] bg-white px-4 text-xs sm:text-sm text-[#1A1A1A]"
            >
              <option value="newest">Sort by: Newest</option>
              <option value="relevant">Sort by: Most relevant</option>
              <option value="highest">Sort by: Highest</option>
              <option value="lowest">Sort by: Lowest</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {displayed.length === 0 ? (
            <p className="text-sm text-[#6B7280] py-4 col-span-full">
              No reviews match the selected filters.
            </p>
          ) : (
            displayed.map((rev) => {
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
            })
          )}
        </div>

        {visibleCount < filtered.length && (
          <div className="pt-2 text-center">
            <Button
              variant="secondary"
              onClick={() => setVisibleCount((c) => c + 6)}
            >
              Show more ({filtered.length - visibleCount} remaining)
            </Button>
          </div>
        )}
      </div>

      <WriteReviewModal
        open={writeOpen}
        initialReview={editingReview}
        onClose={() => setWriteOpen(false)}
        onSaved={loadReviews}
      />
    </section>
  );
}
