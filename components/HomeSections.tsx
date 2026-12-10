'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  CalendarCheck,
  CaretLeft,
  CaretRight,
  CheckCircle,
  MagnifyingGlass,
  Phone,
  Plus,
  Translate,
  WhatsappLogo,
} from '@phosphor-icons/react';
import { SITE_CONFIG } from '@/src/config';
import { api, subscribeDemoStoreChange } from '@/src/lib/api';
import { ComputedWeekendOffer, getComputedWeekendDeals } from '@/src/data/deals';
import { SampleHost } from '@/src/data/hosts';
import { TopRoomCardItem } from '@/src/data/rooms';
import { formatInr, formatMemberSinceDate } from '@/src/utils/dateAndPrice';
import { RoomCard } from './RoomCard';
import { SafeImage } from './SafeImage';
import { GallerySection } from './GallerySection';

const sectionReveal = {
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.15 },
  transition: { duration: 0.45 },
};

const GET_STARTED_STEPS = [
  {
    num: '01',
    title: 'Find a Property',
    desc: 'Choose a room or farm stay at HIGH GUESTHOUSE',
    icon: MagnifyingGlass,
  },
  {
    num: '02',
    title: 'Connect Host',
    desc: 'Connect with Host through WhatsApp & Call',
    icon: Phone,
  },
  {
    num: '03',
    title: 'Book a Stay',
    desc: 'Confirm your dates and room for a direct booking',
    icon: CalendarCheck,
  },
];

function DealCarouselCard({ deal }: { deal: ComputedWeekendOffer }) {
  const [imgIdx, setImgIdx] = useState(0);
  const totalImgs = deal.images.length;
  const href = `/properties/${deal.propertySlug}?checkIn=${deal.checkIn}&checkOut=${deal.checkOut}&ratePlan=${deal.ratePlanId}#room-${deal.roomId}`;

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
          Check weekend stay
        </Link>
      </div>
    </article>
  );
}

export function HomeSections({
  topRooms,
  hosts,
  deals: initialDeals,
}: {
  topRooms: TopRoomCardItem[];
  hosts: SampleHost[];
  deals?: ComputedWeekendOffer[];
}) {
  const dealsScrollRef = useRef<HTMLDivElement>(null);
  const roomSliderRef = useRef<HTMLDivElement>(null);
  const [roomIndex, setRoomIndex] = useState(0);
  const [deals, setDeals] = useState<ComputedWeekendOffer[]>(initialDeals ?? []);

  useEffect(() => {
    const slider = roomSliderRef.current;
    if (!slider) return;
    const update = () => {
      const cards = Array.from(slider.children) as HTMLElement[];
      const nearest = cards.reduce((best, card, i) => {
        const distance = Math.abs(card.offsetLeft - slider.scrollLeft);
        return distance < best.distance ? { index: i, distance } : best;
      }, { index: 0, distance: Number.POSITIVE_INFINITY });
      setRoomIndex(nearest.index);
    };
    slider.addEventListener('scroll', update, { passive: true });
    return () => slider.removeEventListener('scroll', update);
  }, []);

  useEffect(() => {
    const reset = () => roomSliderRef.current?.scrollTo({ left: 0, behavior: 'instant' });
    window.addEventListener('resize', reset);
    return () => window.removeEventListener('resize', reset);
  }, []);

  const scrollRooms = (direction: -1 | 1) => {
    const slider = roomSliderRef.current;
    if (!slider) return;
    const card = slider.children[roomIndex + direction] as HTMLElement | undefined;
    if (!card) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    slider.scrollTo({ left: card.offsetLeft, behavior: reduce ? 'instant' : 'smooth' });
  };

  const jumpToRoom = (index: number) => {
    const slider = roomSliderRef.current;
    const card = slider?.children[index] as HTMLElement | undefined;
    if (!slider || !card) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    slider.scrollTo({ left: card.offsetLeft, behavior: reduce ? 'instant' : 'smooth' });
  };

  useEffect(() => {
    let active = true;
    const loadDeals = () => {
      api.site
        .getPublicSettings()
        .then((s) => {
          if (active) setDeals(getComputedWeekendDeals(undefined, s.weekendDealPercent));
        })
        .catch(() => {
          if (active) setDeals(getComputedWeekendDeals(undefined, SITE_CONFIG.weekendDealPercent));
        });
    };
    loadDeals();
    const unsub = subscribeDemoStoreChange(loadDeals);
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const scrollDeals = (dir: -1 | 1) => {
    dealsScrollRef.current?.scrollBy({ left: dir * 360, behavior: 'smooth' });
  };

  const hasOfferDiscount = deals.some((d) => d.discountPercent > 0);
  const offerPct = deals[0]?.discountPercent ?? 0;

  return (
    <div className="bg-white">
      {/* SECTION 2 - TOP PROPERTIES (5 exact room cards of HIGH GUESTHOUSE) */}
      <motion.section
        {...sectionReveal}
        className="bg-white py-12 md:py-[72px] border-b border-[#E5E7EB]"
      >
        <div className="max-w-[1200px] mx-auto px-4 md:px-6">
          <div className="text-center mb-10">
            <h2 className="text-[32px] md:text-[38px] font-bold text-[#1A1A1A] leading-tight">
              Top Properties
            </h2>
            <p className="mt-2 text-base text-[#6B7280]">Check our popular properties.</p>
          </div>

          <div className="hidden md:grid grid-cols-2 lg:grid-cols-3 gap-6">
            {topRooms.map((room) => (
              <RoomCard key={room.slug} room={room} />
            ))}
          </div>

          <div className="md:hidden">
            <div className="relative">
              <button
                type="button"
                aria-label="Previous room"
                disabled={roomIndex === 0}
                onClick={() => scrollRooms(-1)}
                className="absolute left-2 top-[100px] -translate-y-1/2 z-10 w-11 h-11 rounded-full border border-[#E5E7EB] bg-white shadow-md disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center"
              >
                <CaretLeft weight="regular" className="w-5 h-5" />
              </button>
              <div
                ref={roomSliderRef}
                className="flex gap-4 overflow-x-auto snap-x snap-mandatory scroll-snap-stop-always no-scrollbar"
              >
                {topRooms.map((room) => (
                  <div key={room.slug} className="snap-center shrink-0 w-[calc(100%-32px)]">
                    <RoomCard room={room} />
                  </div>
                ))}
              </div>
              <button
                type="button"
                aria-label="Next room"
                disabled={roomIndex === topRooms.length - 1}
                onClick={() => scrollRooms(1)}
                className="absolute right-2 top-[100px] -translate-y-1/2 z-10 w-11 h-11 rounded-full border border-[#E5E7EB] bg-white shadow-md disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center"
              >
                <CaretRight weight="regular" className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-4 flex flex-col items-center gap-3">
              <p className="text-sm font-medium text-[#374151]">{roomIndex + 1} / {topRooms.length}</p>
              <div className="flex items-center gap-2" aria-label="Choose room">
                {topRooms.map((room, i) => (
                  <button
                    key={room.slug}
                    type="button"
                    aria-label={`Show room ${i + 1}`}
                    aria-current={i === roomIndex ? 'true' : undefined}
                    onClick={() => jumpToRoom(i)}
                    className={`h-2 rounded-full transition-all ${i === roomIndex ? 'w-6 bg-[#FFC83D]' : 'w-2 bg-[#D1D5DB]'}`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="mt-10 text-center">
            <Link
              href={`/properties/${SITE_CONFIG.propertySlug}#Rooms`}
              className="btn-secondary-outline px-7 py-3 text-sm inline-flex items-center justify-center"
            >
              View all rooms
            </Link>
          </div>
        </div>
      </motion.section>

      {/* SECTION 3 - GET STARTED */}
      <section className="bg-[#FAFAFA] py-12 md:py-[72px] border-b border-[#E5E7EB]">
        <div className="max-w-[1200px] mx-auto px-4 md:px-6">
          <motion.div {...sectionReveal} className="text-center mb-10">
            <h2 className="text-[32px] md:text-[38px] font-bold text-[#1A1A1A] leading-tight">
              Get started
            </h2>
            <p className="mt-2 text-base text-[#6B7280]">Just a few steps to book a stay.</p>
          </motion.div>

          <div className="relative grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            <div
              aria-hidden="true"
              className="hidden md:block absolute top-14 left-[18%] right-[18%] border-t-2 border-dotted border-[#E6C79C] z-0"
            />

            {GET_STARTED_STEPS.map((step, index) => {
              const Icon = step.icon;
              return (
                <motion.div
                  key={step.num}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.4, delay: index * 0.14 }}
                  className="relative z-10 rounded-[16px] border border-[#E5E7EB] bg-white p-7 text-center transition-all duration-200 hover:-translate-y-1 hover:shadow-md flex flex-col items-center"
                >
                  <span className="inline-flex items-center justify-center rounded-full bg-[#FFF8E1] px-4 py-1 text-2xl font-bold text-[#D97706] mb-4">
                    {step.num}
                  </span>
                  <div className="w-12 h-12 rounded-2xl bg-[#FFF8E1] flex items-center justify-center mb-4">
                    <Icon weight="regular" className="w-6 h-6 text-[#1A1A1A]" />
                  </div>
                  <h3 className="text-lg font-bold text-[#1A1A1A]">{step.title}</h3>
                  <p className="mt-2 text-sm text-[#374151] leading-relaxed">{step.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 4 - MEET OUR HOSTS */}
      <motion.section
        {...sectionReveal}
        className="bg-white py-12 md:py-[72px] border-b border-[#E5E7EB]"
      >
        <div className="max-w-[1200px] mx-auto px-4 md:px-6">
          <div className="text-center mb-10">
            <h2 className="text-[32px] md:text-[38px] font-bold text-[#1A1A1A] leading-tight">
              Meet Our Hosts
            </h2>
            <p className="mt-2 text-base text-[#6B7280]">
              Our most trusted and experienced hosts.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 justify-items-center">
            {hosts.map((host) => {
              const waUrl = `https://wa.me/${host.whatsapp}?text=${encodeURIComponent(
                `Namaste ${host.name}! I saw your ${SITE_CONFIG.brandName} host profile for ${SITE_CONFIG.propertyName} and would like to enquire about a stay in Munnar.`
              )}`;

              return (
                <article
                  key={host.id}
                  className="relative w-full max-w-[360px] bg-white rounded-[20px] border border-[#E5E7EB] p-6 shadow-[0_4px_20px_rgba(0,0,0,0.05)] transition-all duration-200 hover:-translate-y-1 hover:shadow-lg flex flex-col justify-between"
                >
                  {host.verified && (
                    <span title="Verified Host" className="absolute top-5 right-5 text-[#168A4A]">
                      <CheckCircle weight="regular" className="w-5 h-5" />
                    </span>
                  )}

                  <div>
                    <div className="w-24 h-24 mx-auto rounded-full overflow-hidden border-2 border-[#E5E7EB] relative bg-[#FFF8E1]">
                      <SafeImage
                        src={host.avatar}
                        alt={`${host.name} avatar`}
                        fallbackTitle={host.name}
                        fill
                        loading="lazy"
                        sizes="96px"
                        className="object-cover"
                      />
                    </div>

                    <div className="mt-4 text-center">
                      <h3 className="text-lg font-bold text-[#374151]">
                        <span className="text-[#168A4A] mr-1.5" aria-hidden="true">
                          •
                        </span>
                        {host.name}
                      </h3>
                      <p className="mt-1 text-[11px] font-medium uppercase tracking-wider text-[#6B7280]">
                        MEMBER SINCE {formatMemberSinceDate(host.memberSince)}
                      </p>
                    </div>

                    <div className="mt-5 space-y-2.5 text-sm text-[#374151] text-left">
                      <div className="flex items-start gap-2.5">
                        <Translate weight="regular" className="w-4 h-4 text-[#6B7280] shrink-0 mt-0.5" />
                        <p>
                          <strong className="font-semibold text-[#1A1A1A]">Languages:</strong>{' '}
                          {host.languages.join(', ')}
                        </p>
                      </div>
                      <div className="flex items-start gap-2.5">
                        <Plus weight="regular" className="w-4 h-4 text-[#6B7280] shrink-0 mt-0.5" />
                        <p>
                          <strong className="font-semibold text-[#1A1A1A]">Services:</strong>{' '}
                          {host.services.join(', ')}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6">
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full min-h-[44px] rounded-full bg-[#168A4A] hover:bg-[#12733D] active:scale-[0.97] text-white font-bold text-sm inline-flex items-center justify-center transition-all"
                    >
                      Connect Host
                    </a>
                    <div className="mt-2 text-center">
                      <a
                        href={`tel:${host.phone.replace(/\s+/g, '')}`}
                        className="text-xs text-[#374151] underline underline-offset-2 hover:text-[#1A1A1A]"
                      >
                        Call {host.phone}
                      </a>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#E5E7EB] flex items-center justify-between text-xs text-[#6B7280]">
                      <span>{host.listingCount} Rooms</span>
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Message ${host.name} on WhatsApp`}
                        className="p-1.5 rounded-full hover:bg-[#F3F4F6] text-[#6B7280] hover:text-[#1A1A1A]"
                      >
                        <WhatsappLogo weight="regular" className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </motion.section>

      <GallerySection />

      {/* SECTION 6 (Top Categories) deleted cleanly */}

      {/* SECTION 7 - LAST-MINUTE WEEKEND DEALS (HIGH GUESTHOUSE rooms for upcoming Fri-Sun) */}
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
