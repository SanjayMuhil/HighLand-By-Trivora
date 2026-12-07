'use client';

import React, { useMemo, useState } from 'react';
import { ChatCircle, CheckCircle } from '@phosphor-icons/react';
import { getReviewsForProperty } from '@/src/data/reviews';
import { PropertyData } from '@/src/data/rooms';
import { ratingLabel } from '@/src/utils/dateAndPrice';
import { SafeImage } from '../SafeImage';

export function ReviewsSection({ property }: { property: PropertyData }) {
  const allReviews = useMemo(
    () =>
      getReviewsForProperty(
        property.slug,
        property.reviewCount,
        property.rating,
        'HIGH GUESTHOUSE Desk'
      ),
    [property.slug, property.reviewCount, property.rating]
  );

  const [minScore, setMinScore] = useState<string>('');
  const [travelerType, setTravelerType] = useState<string>('');
  const [withPhotos, setWithPhotos] = useState(false);
  const [sortBy, setSortBy] = useState<'relevant' | 'newest' | 'highest' | 'lowest'>('relevant');
  const [visibleCount, setVisibleCount] = useState(6);

  const filtered = useMemo(() => {
    const list = allReviews.filter((r) => {
      if (minScore && r.score < Number(minScore)) return false;
      if (travelerType && r.travelerType !== travelerType) return false;
      if (withPhotos && r.photos.length === 0) return false;
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'newest') sorted.sort((a, b) => b.dateIso.localeCompare(a.dateIso));
    else if (sortBy === 'highest') sorted.sort((a, b) => b.score - a.score);
    else if (sortBy === 'lowest') sorted.sort((a, b) => a.score - b.score);
    else {
      sorted.sort((a, b) => {
        const wa = (a.managerResponse ? 2 : 0) + (a.photos.length > 0 ? 1 : 0);
        const wb = (b.managerResponse ? 2 : 0) + (b.photos.length > 0 ? 1 : 0);
        if (wb !== wa) return wb - wa;
        return b.score - a.score;
      });
    }
    return sorted;
  }, [allReviews, minScore, travelerType, withPhotos, sortBy]);

  const likedSummaries = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of allReviews) {
      for (const tag of r.likedTags) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    const top = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);
    if (top.length === 0) {
      return [
        { label: 'Cleanliness praised by guests', count: 1 },
        { label: '24-hour front desk highlighted', count: 1 },
        { label: 'Free Wi-Fi praised by guests', count: 1 },
      ];
    }
    return top.map(([tag, count]) => ({
      label: `${tag.charAt(0).toUpperCase() + tag.slice(1)} praised by guests`,
      count,
    }));
  }, [allReviews]);

  const scoreBars = [
    { label: 'Cleanliness', score: property.categoryScores.cleanliness },
    { label: 'Staff & service', score: property.categoryScores.staff },
    { label: 'Amenities', score: property.categoryScores.amenities },
    { label: 'Property conditions & facilities', score: property.categoryScores.condition },
  ];

  const displayed = filtered.slice(0, visibleCount);

  return (
    <section id="reviews" className="scroll-mt-36 pt-10 border-t border-[#E5E7EB] space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-[16px] border border-[#E5E7EB] bg-[#FAFAFA] p-6 space-y-4">
          <div className="flex items-center gap-3.5">
            <span className="rounded-xl bg-[#168A4A] text-white text-3xl font-bold px-4 py-2">
              {property.rating.toFixed(1)}
            </span>
            <div>
              <p className="text-sm font-bold text-[#1A1A1A]">
                This property is rated {property.rating.toFixed(1)} out of 10
              </p>
              <p className="text-base font-bold text-[#168A4A]">{ratingLabel(property.rating)}</p>
              <p className="text-xs text-[#6B7280]">{property.reviewCount} guest reviews</p>
            </div>
          </div>

          <div className="pt-3 border-t border-[#E5E7EB]">
            <h3 className="text-sm font-bold text-[#1A1A1A] mb-2.5">What guests liked</h3>
            <ul className="space-y-2 text-sm text-[#374151]">
              {likedSummaries.map((item) => (
                <li key={item.label} className="flex items-start gap-2">
                  <CheckCircle weight="regular" className="w-4 h-4 text-[#168A4A] shrink-0 mt-0.5" />
                  <span>
                    {item.label} ({item.count} {item.count === 1 ? 'review' : 'reviews'})
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[11px] text-[#6B7280]">
              Sample reviews shown until live guest feedback accumulates.
            </p>
          </div>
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
              <option value="Couple">Couple</option>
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
            <span className="text-xs sm:text-sm text-[#6B7280]">
              Showing {filtered.length} reviews
            </span>
            <select
              suppressHydrationWarning
              aria-label="Sort reviews"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="min-h-[44px] rounded-full border border-[#D1D5DB] bg-white px-4 text-xs sm:text-sm text-[#1A1A1A]"
            >
              <option value="relevant">Sort by: Most relevant</option>
              <option value="newest">Sort by: Newest</option>
              <option value="highest">Sort by: Highest</option>
              <option value="lowest">Sort by: Lowest</option>
            </select>
          </div>
        </div>

        <div className="space-y-4">
          {displayed.length === 0 ? (
            <p className="text-sm text-[#6B7280] py-4">No reviews match the selected filters.</p>
          ) : (
            displayed.map((rev) => (
              <article
                key={rev.id}
                className="rounded-[16px] border border-[#E5E7EB] bg-white p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-bold text-[#1A1A1A]">
                    <span className="text-[#168A4A]">{rev.score}/10</span>{' '}
                    <span>{rev.scoreLabel}</span>
                  </p>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#168A4A]">
                    <CheckCircle weight="regular" className="w-3.5 h-3.5" />
                    {rev.isSample ? 'Sample review' : 'Verified review'}
                  </span>
                </div>

                <div className="text-xs text-[#6B7280] flex flex-wrap gap-x-3 gap-y-1">
                  <span className="font-semibold text-[#1A1A1A]">{rev.reviewerName}</span>
                  <span>• {rev.travelerType}</span>
                  <span>• {rev.dateIso}</span>
                </div>

                <p className="text-xs text-[#374151]">
                  <strong className="text-[#1A1A1A]">Liked:</strong> {rev.likedTags.join(', ')}
                </p>

                <p className="text-sm text-[#374151] leading-relaxed">{rev.text}</p>

                {rev.photos.length > 0 && (
                  <div className="flex gap-2.5 overflow-x-auto">
                    {rev.photos.map((photo, idx) => (
                      <div
                        key={idx}
                        className="relative w-24 h-20 rounded-xl overflow-hidden shrink-0 bg-[#F3F4F6]"
                      >
                        <SafeImage
                          src={photo}
                          alt={`Guest review photo ${idx + 1}`}
                          fallbackTitle={rev.reviewerName}
                          fill
                          loading="lazy"
                          sizes="96px"
                          className="object-cover"
                        />
                      </div>
                    ))}
                  </div>
                )}

                <p className="text-xs text-[#6B7280]">{rev.stayedLabel}</p>

                {rev.managerResponse && (
                  <div className="mt-2 ml-3 sm:ml-6 rounded-xl bg-[#FAFAFA] border-l-4 border-[#FFC83D] p-3.5 text-xs sm:text-sm space-y-1">
                    <p className="font-semibold text-[#1A1A1A] flex items-center gap-1.5">
                      <ChatCircle weight="regular" className="w-4 h-4" />
                      Response from {rev.managerResponse.managerName} on {rev.managerResponse.dateIso}
                    </p>
                    <p className="text-[#374151]">{rev.managerResponse.text}</p>
                  </div>
                )}
              </article>
            ))
          )}
        </div>

        {visibleCount < filtered.length && (
          <div className="pt-2 text-center">
            <button
              type="button"
              onClick={() => setVisibleCount((c) => c + 6)}
              className="btn-secondary-outline px-6 py-2.5 text-sm cursor-pointer"
            >
              Show more ({filtered.length - visibleCount} remaining)
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
