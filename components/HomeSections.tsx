'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { CaretLeft, CaretRight } from '@phosphor-icons/react';
import { SITE_CONFIG } from '@/src/config';
import { api, subscribeDemoStoreChange } from '@/src/lib/api';
import { ComputedWeekendOffer, getComputedWeekendDeals } from '@/src/data/deals';
import { TOP_ROOM_CARDS, TopRoomCardItem } from '@/src/data/rooms';
import { formatInr } from '@/src/utils/dateAndPrice';
import { CustomerReviewsSection } from './CustomerReviewsSection';
import { GallerySection } from './GallerySection';
import { RoomCard } from './RoomCard';
import { SafeImage } from './SafeImage';

const sectionReveal = {
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.15 },
  transition: { duration: 0.45 },
};

function DealCarouselCard({ deal }: { deal: ComputedWeekendOffer }) {
  const [imgIdx, setImgIdx] = useState(0);
  const totalImgs = deal.images.length;
  const href = `/properties/${deal.propertySlug}?checkIn=${deal.checkIn}&checkOut=${deal.checkOut}&ratePlan=${deal.ratePlanId}&roomType=${deal.roomId}`;

  return (
    <article className="snap-start shrink-0 w-[85vw] sm:w-[340px] lg:w-[calc((100%-40px)/3)] bg-white rounded-[16px] border border-[#E5E7EB] overflow-hidden text-left transition-all duration-200 hover:-translate-y-1 hover:shadow-lg flex flex-col justify-between">
      <div>
        <div className="relative h-48 w-full bg-[#F3F4F6] overflow-hidden">
          <SafeImage
            src={deal.images[imgIdx]}
            alt={`${deal.title}, Munnar`}
            fallbackTitle={deal.title}
            fill
            loading="lazy"
            sizes="(max-width: 640px) 85vw, 360px"
            className="object-cover"
          />

          <button
            type="button"
            aria-label="Previous offer image"
            onClick={(e) => {
              e.preventDefault();
              setImgIdx((i) => (i - 1 + totalImgs) % totalImgs);
            }}
            className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 text-[#1A1A1A] inline-flex items-center justify-center shadow cursor-pointer"
          >
            <CaretLeft weight="regular" className="w-4 h-4" />
          </button>

          <button
            type="button"
            aria-label="Next offer image"
            onClick={(e) => {
              e.preventDefault();
              setImgIdx((i) => (i + 1) % totalImgs);
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 text-[#1A1A1A] inline-flex items-center justify-center shadow cursor-pointer"
          >
            <CaretRight weight="regular" className="w-4 h-4" />
          </button>

          <div className="absolute bottom-2.5 inset-x-0 flex justify-center gap-1.5">
            {deal.images.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Show image ${idx + 1}`}
                onClick={() => setImgIdx(idx)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === imgIdx ? 'w-4 bg-white' : 'w-1.5 bg-white/60'
                }`}
              />
            ))}
          </div>
        </div>

        <div className="p-4 space-y-2">
          <Link href={href} className="block">
            <h3 className="text-base font-bold text-[#1A1A1A] line-clamp-1 hover:underline">
              {deal.title}
            </h3>
          </Link>
          <p className="text-xs text-[#6B7280]">
            {deal.location} • {deal.subtitle}
          </p>

          <div className="flex items-center gap-2 text-xs pt-0.5">
            <span className="rounded-md bg-[#168A4A] text-white font-bold px-2 py-0.5">
              {deal.rating % 1 === 0 && deal.rating === 10 ? '10' : deal.rating.toFixed(1)}
            </span>
            <span className="font-semibold text-[#1A1A1A]">{deal.scoreLabel}</span>
            <span className="text-[#6B7280]">({deal.reviewCount} reviews)</span>
          </div>

          {deal.discountPercent > 0 && (
            <div className="pt-1">
              <span className="inline-block rounded-full bg-[#FFF0DB] text-[#C2410C] text-xs font-bold px-3 py-1">
                {deal.discountPercent}% weekend offer • {formatInr(deal.savingsInr)} off
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="px-4 pb-4 pt-2 space-y-3">
        <div>
          <p className="text-sm font-bold text-[#1A1A1A]">
            {formatInr(deal.nightlyPrice)} nightly
          </p>
          <div className="flex items-baseline gap-2 mt-0.5">
            <span className="text-base font-bold text-[#168A4A]">
              {formatInr(deal.totalWithTaxes)} total
            </span>
            {deal.discountPercent > 0 && deal.savingsInr > 0 && (
              <span className="text-xs text-[#6B7280] line-through">
                {formatInr(deal.originalTotalWithTaxes)}
              </span>
            )}
          </div>
          <p className="text-[11px] text-[#6B7280]">Total with taxes and fees</p>
        </div>

        <Link
          href={href}
          className="btn-primary-yellow w-full px-4 py-2.5 text-sm inline-flex items-center justify-center"
        >
          Check availability
        </Link>
      </div>
    </article>
  );
}

export function HomeSections({
  initialDeals,
  initialTopRooms,
  initialDealPercent,
}: {
  initialDeals: ComputedWeekendOffer[];
  initialTopRooms?: TopRoomCardItem[];
  initialDealPercent: number;
}) {
  const dealsScrollRef = useRef<HTMLDivElement>(null);
  const topSliderRef = useRef<HTMLDivElement>(null);
  const [deals, setDeals] = useState<ComputedWeekendOffer[]>(initialDeals);
  const [topRooms, setTopRooms] = useState<TopRoomCardItem[]>(initialTopRooms ?? TOP_ROOM_CARDS);
  const [dealPercent, setDealPercent] = useState<number>(initialDealPercent);
  const [activeRoomSlide, setActiveRoomSlide] = useState(0);

  useEffect(() => {
    let active = true;
    const syncData = () => {
      api.site
        .getPublicSettings()
        .then((settings) => {
          if (!active) return;
          const pct = settings.weekendDealPercent ?? SITE_CONFIG.weekendDealPercent;
          setDealPercent(pct);
          setDeals(getComputedWeekendDeals(undefined, pct));
        })
        .catch(() => {});

      api.rooms
        .getPropertyDetails({ slug: SITE_CONFIG.propertySlug })
        .then((res) => {
          if (!active) return;
          setTopRooms(
            res.rooms.map((room) => ({
              slug: room.slug,
              roomId: room.id,
              detailHref: `/properties/${SITE_CONFIG.propertySlug}?roomType=${room.id}`,
              title: room.name,
              location: SITE_CONFIG.locationLabel,
              rooms: 1,
              beds: 1,
              bathrooms: room.bathroomCount || 1,
              sleeps: room.maxSleeps,
              lowestNightlyPrice: Math.min(...room.ratePlans.map((p) => p.weekdayPriceInr)),
              images: room.images,
            }))
          );
        })
        .catch(() => {});
    };

    const timer = setTimeout(syncData, 0);
    const unsub = subscribeDemoStoreChange(syncData);
    return () => {
      active = false;
      clearTimeout(timer);
      unsub();
    };
  }, []);

  useEffect(() => {
    const onResize = () => {
      const el = topSliderRef.current;
      if (el && window.innerWidth >= 768) {
        el.scrollTo({ left: 0, behavior: 'auto' });
        setActiveRoomSlide(0);
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const scrollDeals = (direction: -1 | 1) => {
    if (!dealsScrollRef.current) return;
    dealsScrollRef.current.scrollBy({ left: direction * 380, behavior: 'smooth' });
  };

  const scrollToRoomSlide = (idx: number) => {
    const el = topSliderRef.current;
    if (!el || topRooms.length === 0) return;
    const clamped = Math.max(0, Math.min(topRooms.length - 1, idx));
    const card = el.children[clamped] as HTMLElement | undefined;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (card) {
      el.scrollTo({
        left: card.offsetLeft - el.offsetLeft,
        behavior: reduced ? 'auto' : 'smooth',
      });
    }
    setActiveRoomSlide(clamped);
  };

  const handleRoomSliderScroll = () => {
    const el = topSliderRef.current;
    if (!el || window.innerWidth >= 768) return;
    const cardWidth = el.clientWidth;
    if (cardWidth <= 0) return;
    const idx = Math.round(el.scrollLeft / cardWidth);
    setActiveRoomSlide(Math.max(0, Math.min(topRooms.length - 1, idx)));
  };

  const offerPct = dealPercent;
  const hasOfferDiscount = offerPct > 0;

  return (
    <div className="bg-white">
      {/* SECTION 2 - TOP PROPERTIES */}
      <motion.section {...sectionReveal} className="bg-white py-12 md:py-[72px] border-b border-[#E5E7EB]">
        <div className="max-w-[1200px] mx-auto px-4 md:px-6">
          <div className="text-center mb-10">
            <h2 className="text-[32px] md:text-[38px] font-bold text-[#1A1A1A] leading-tight">
              Top Properties
            </h2>
            <p className="mt-2 text-base text-[#6B7280]">
              Explore our {topRooms.length} rooms at {SITE_CONFIG.propertyName}, Mankulam, Munnar.
            </p>
          </div>

          <div className="relative">
            <button
              type="button"
              aria-label="Previous room"
              disabled={activeRoomSlide === 0}
              onClick={() => scrollToRoomSlide(activeRoomSlide - 1)}
              className="md:hidden absolute left-1 top-[100px] -translate-y-1/2 z-10 w-11 h-11 rounded-full border border-[#D1D5DB] bg-white shadow-md inline-flex items-center justify-center disabled:opacity-35 cursor-pointer"
            >
              <CaretLeft weight="regular" className="w-5 h-5 text-[#1A1A1A]" />
            </button>

            <button
              type="button"
              aria-label="Next room"
              disabled={activeRoomSlide >= topRooms.length - 1}
              onClick={() => scrollToRoomSlide(activeRoomSlide + 1)}
              className="md:hidden absolute right-1 top-[100px] -translate-y-1/2 z-10 w-11 h-11 rounded-full border border-[#D1D5DB] bg-white shadow-md inline-flex items-center justify-center disabled:opacity-35 cursor-pointer"
            >
              <CaretRight weight="regular" className="w-5 h-5 text-[#1A1A1A]" />
            </button>

            <div
              ref={topSliderRef}
              onScroll={handleRoomSliderScroll}
              className="flex md:grid md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 overflow-x-auto md:overflow-visible snap-x snap-mandatory md:snap-none no-scrollbar px-4 md:px-0"
            >
              {topRooms.map((room) => (
                <div
                  key={room.roomId}
                  className="shrink-0 w-[calc(100%-32px)] md:w-auto snap-center snap-always flex"
                >
                  <RoomCard room={room} />
                </div>
              ))}
            </div>

            {topRooms.length > 1 && (
              <div className="md:hidden mt-4 flex items-center justify-center gap-3">
                <div className="flex items-center gap-1.5">
                  {topRooms.map((r, i) => (
                    <button
                      key={r.roomId}
                      type="button"
                      aria-label={`Show room ${i + 1}`}
                      onClick={() => scrollToRoomSlide(i)}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        i === activeRoomSlide ? 'w-6 bg-[#FFC83D]' : 'w-2 bg-[#D1D5DB]'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-xs font-semibold text-[#6B7280]">
                  {activeRoomSlide + 1} / {topRooms.length}
                </span>
              </div>
            )}
          </div>
        </div>
      </motion.section>

      {/* SECTION 3 - CUSTOMER REVIEWS (replaces Get Started & Meet Our Hosts) */}
      <CustomerReviewsSection />

      {/* SECTION 4 - GALLERY */}
      <GallerySection />

      {/* SECTION 5 - LAST-MINUTE WEEKEND DEALS */}
      <motion.section {...sectionReveal} className="bg-white py-12 md:py-[72px]">
        <div className="max-w-[1200px] mx-auto px-4 md:px-6">
          <div className="relative mb-10 flex flex-col items-center text-center">
            <h2 className="text-[32px] md:text-[38px] font-bold text-[#1A1A1A] leading-tight">
              Last-minute weekend deals
            </h2>
            <p className="mt-2 text-base text-[#6B7280]">
              {hasOfferDiscount
                ? `Save ${offerPct}% on your upcoming Friday–Sunday stay at ${SITE_CONFIG.propertyName}.`
                : `Upcoming Friday–Sunday room rates at ${SITE_CONFIG.propertyName}.`}
            </p>

            <div className="mt-4 md:mt-0 md:absolute md:right-0 md:top-1 flex items-center gap-3">
              <Link
                href="/deals"
                className="text-sm font-medium text-[#374151] underline underline-offset-4 hover:text-[#1A1A1A] min-h-[44px] inline-flex items-center"
              >
                See all weekend rates
              </Link>
              <div className="hidden md:flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => scrollDeals(-1)}
                  aria-label="Scroll weekend offers left"
                  className="w-11 h-11 rounded-full border border-[#D1D5DB] bg-white hover:bg-[#F9FAFB] inline-flex items-center justify-center cursor-pointer"
                >
                  <CaretLeft weight="regular" className="w-4 h-4 text-[#1A1A1A]" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollDeals(1)}
                  aria-label="Scroll weekend offers right"
                  className="w-11 h-11 rounded-full border border-[#D1D5DB] bg-white hover:bg-[#F9FAFB] inline-flex items-center justify-center cursor-pointer"
                >
                  <CaretRight weight="regular" className="w-4 h-4 text-[#1A1A1A]" />
                </button>
              </div>
            </div>
          </div>

          <div
            ref={dealsScrollRef}
            className="flex gap-5 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-2"
          >
            {deals.map((deal) => (
              <DealCarouselCard key={deal.id} deal={deal} />
            ))}
          </div>
        </div>
      </motion.section>
    </div>
  );
}
