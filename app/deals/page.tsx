'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { SITE_CONFIG } from '@/src/config';
import { ComputedWeekendOffer, getComputedWeekendDeals } from '@/src/data/deals';
import { api, subscribeDemoStoreChange } from '@/src/lib/api';
import { formatInr, formatRangeDisplay } from '@/src/utils/dateAndPrice';
import { SafeImage } from '@/components/SafeImage';
import { CardSkeleton } from '@/components/Skeletons';

export default function DealsPage() {
  const [deals, setDeals] = useState<ComputedWeekendOffer[] | null>(null);
  const [weekendDealPct, setWeekendDealPct] = useState<number>(SITE_CONFIG.weekendDealPercent);

  useEffect(() => {
    document.title = `Weekend Rates & Offers | ${SITE_CONFIG.hotelName}`;
    let active = true;
    const load = () => {
      api.site
        .getPublicSettings()
        .then((s) => {
          if (!active) return;
          setWeekendDealPct(s.weekendDealPercent);
          setDeals(getComputedWeekendDeals(undefined, s.weekendDealPercent));
        })
        .catch(() => {
          if (!active) return;
          setDeals(getComputedWeekendDeals(undefined, SITE_CONFIG.weekendDealPercent));
        });
    };
    load();
    const unsub = subscribeDemoStoreChange(load);
    return () => {
      active = false;
      unsub();
    };
  }, []);

  if (!deals) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-10 grid grid-cols-1 md:grid-cols-3 gap-6">
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  const rangeLabel = deals[0]
    ? formatRangeDisplay(deals[0].checkIn, deals[0].checkOut)
    : 'Upcoming Friday – Sunday';

  return (
    <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-10 space-y-8">
      <div>
        <span className="inline-block rounded-full bg-[#FFF8E1] border border-[#E6C79C] text-[#1A1A1A] text-xs font-bold px-3.5 py-1 mb-2">
          {rangeLabel}
        </span>
        <h1 className="text-3xl font-bold text-[#1A1A1A]">
          Weekend stays at {SITE_CONFIG.propertyName}
        </h1>
        <p className="mt-1 text-sm sm:text-base text-[#6B7280]">
          {weekendDealPct > 0
            ? `${weekendDealPct}% weekend offer applied across all 5 room types.`
            : 'Transparent upcoming Friday–Sunday rates with 5% GST and round-off included.'}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {deals.map((deal) => {
          const href = `/properties/${deal.propertySlug}?checkIn=${deal.checkIn}&checkOut=${deal.checkOut}&ratePlan=${deal.ratePlanId}#room-${deal.roomId}`;
          return (
            <article
              key={deal.id}
              className="rounded-[16px] border border-[#E5E7EB] bg-white overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:shadow-lg flex flex-col justify-between"
            >
              <div>
                <div className="relative h-52 bg-[#F3F4F6]">
                  <SafeImage
                    src={deal.images[0]}
                    alt={`${deal.title}, Munnar`}
                    fallbackTitle={deal.title}
                    fill
                    loading="lazy"
                    sizes="(max-width: 768px) 100vw, 380px"
                    className="object-cover"
                  />
                  {deal.discountPercent > 0 && (
                    <span className="absolute top-3 left-3 rounded-full bg-[#FFF0DB] text-[#C2410C] text-xs font-bold px-3 py-1">
                      {deal.discountPercent}% OFF • {formatInr(deal.savingsInr)} off
                    </span>
                  )}
                </div>

                <div className="p-4 space-y-1.5">
                  <h2 className="text-lg font-bold text-[#1A1A1A]">{deal.title}</h2>
                  <p className="text-xs text-[#6B7280]">
                    {deal.location} • {deal.subtitle}
                  </p>
                  <div className="flex items-center gap-2 text-xs pt-1">
                    <span className="rounded-md bg-[#168A4A] text-white font-bold px-2 py-0.5">
                      {deal.rating === 10 ? '10' : deal.rating.toFixed(1)}
                    </span>
                    <span className="font-semibold text-[#1A1A1A]">{deal.scoreLabel}</span>
                    <span className="text-[#6B7280]">({deal.reviewCount} reviews)</span>
                  </div>
                </div>
              </div>

              <div className="p-4 pt-3 border-t border-[#E5E7EB] space-y-3">
                <div>
                  <p className="text-sm font-bold text-[#1A1A1A]">
                    {formatInr(deal.nightlyPrice)} nightly
                  </p>
                  <div className="flex items-baseline gap-2">
                    <span className="text-lg font-bold text-[#168A4A]">
                      {formatInr(deal.totalWithTaxes)} total
                    </span>
                    {deal.discountPercent > 0 && deal.savingsInr > 0 && (
                      <span className="text-xs text-[#6B7280] line-through">
                        {formatInr(deal.originalTotalWithTaxes)}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#6B7280]">Includes 5% GST &amp; round-off</p>
                </div>

                <Link
                  href={href}
                  className="btn-primary-yellow w-full px-4 py-2.5 text-sm inline-flex items-center justify-center"
                >
                  Book weekend stay
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
