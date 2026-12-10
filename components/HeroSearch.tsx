'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Calendar, MapPin, Users } from '@phosphor-icons/react';
import { SITE_CONFIG } from '@/src/config';
import { defaultStay, formatRangeDisplay } from '@/src/utils/dateAndPrice';
import { usePrefersReducedMotion } from '@/src/utils/usePrefersReducedMotion';
import { RoomSearchTravelerConfig } from '@/lib/types';
import { CalendarRangePicker } from './CalendarRangePicker';
import { SafeImage } from './SafeImage';
import { TravelersPopover } from './TravelersPopover';

export function HeroSearch({
  initialCheckIn,
  initialCheckOut,
}: {
  initialCheckIn?: string;
  initialCheckOut?: string;
} = {}) {
  const router = useRouter();
  const prefersReducedMotion = usePrefersReducedMotion();
  const slides = SITE_CONFIG.heroMedia.slideshow;
  const [slideIdx, setSlideIdx] = useState(0);

  const [where, setWhere] = useState<string>(SITE_CONFIG.locationLabel);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const [checkIn, setCheckIn] = useState(initialCheckIn || '');
  const [checkOut, setCheckOut] = useState(initialCheckOut || '');
  const [calendarOpen, setCalendarOpen] = useState(false);

  useEffect(() => {
    if (!initialCheckIn || !initialCheckOut) {
      const t = setTimeout(() => {
        const stay = defaultStay();
        setCheckIn((prev) => prev || stay.checkIn);
        setCheckOut((prev) => prev || stay.checkOut);
      }, 0);
      return () => clearTimeout(t);
    }
  }, [initialCheckIn, initialCheckOut]);

  const [rooms, setRooms] = useState<RoomSearchTravelerConfig[]>([
    { adults: 2, childrenAges: [] },
  ]);
  const [travelersOpen, setTravelersOpen] = useState(false);

  const searchBoxRef = useRef<HTMLDivElement>(null);

  // Slow crossfade slideshow of folder images starting on IMG_1504.JPG unless reduced motion is requested
  useEffect(() => {
    if (prefersReducedMotion || slides.length <= 1) return;
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [prefersReducedMotion, slides.length]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
        setCalendarOpen(false);
        setTravelersOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const totalAdults = rooms.reduce((s, r) => s + r.adults, 0);
  const totalChildren = rooms.reduce((s, r) => s + r.childrenAges.length, 0);
  const totalTravelers = totalAdults + totalChildren;
  const travelersLabel = `${totalTravelers} ${totalTravelers === 1 ? 'traveler' : 'travelers'}, ${rooms.length} ${rooms.length === 1 ? 'room' : 'rooms'}`;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const fallback = defaultStay();
    const safeIn = checkIn || fallback.checkIn;
    const safeOut = checkOut > safeIn ? checkOut : fallback.checkOut;
    const params = new URLSearchParams();
    if (where.trim()) params.set('where', where.trim());
    params.set('checkIn', safeIn);
    params.set('checkOut', safeOut);
    params.set('adults', String(totalAdults));
    params.set('children', String(totalChildren));
    params.set('rooms', String(rooms.length));
    router.push(`/properties/${SITE_CONFIG.propertySlug}?${params.toString()}#Rooms`);
  };

  const activeSlide = prefersReducedMotion ? SITE_CONFIG.heroMedia.posterUrl : slides[slideIdx] || SITE_CONFIG.heroMedia.posterUrl;

  return (
    <section
      aria-label={`Search stays at ${SITE_CONFIG.propertyName}, ${SITE_CONFIG.city}`}
      className="hero-section relative w-full h-[calc(100svh-var(--nav-h))] min-h-[560px] flex items-center justify-center py-6 sm:py-8 md:py-10 px-4 md:px-6 overflow-hidden"
    >
      {/* Background Photo / Slow Slideshow starting with IMG_1504.JPG */}
      <div className="absolute inset-0 overflow-hidden bg-[#1A1A1A]">
        {slides.map((src, idx) => {
          const isVisible = prefersReducedMotion
            ? src === SITE_CONFIG.heroMedia.posterUrl
            : src === activeSlide || (idx === 0 && slideIdx === 0);
          return (
            <div
              key={src}
              className={`absolute inset-0 transition-opacity duration-1000 ${
                isVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            >
              <SafeImage
                src={src}
                alt={SITE_CONFIG.heroMedia.posterAlt}
                fallbackTitle={SITE_CONFIG.propertyName}
                fill
                priority={idx === 0}
                sizes="100vw"
                className="object-cover"
              />
            </div>
          );
        })}
        <div className="absolute inset-0 bg-black/45" />
      </div>

      {/* Centered Headline + White Rounded Search Card */}
      <div ref={searchBoxRef} className="relative z-20 w-full max-w-[980px] mx-auto">
        <div className="text-center text-white max-w-3xl mx-auto mb-8">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-tight">
            Book your stay in the hills
          </h1>
          <p className="mt-3 text-base sm:text-lg text-white/95">
            {SITE_CONFIG.propertyName} — {SITE_CONFIG.locationLabel}. Hosted by {SITE_CONFIG.brandName}.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-[20px] shadow-2xl border border-[#E5E7EB] p-5"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            {/* 1. Where to? */}
            <div className="relative md:col-span-4">
              <label
                htmlFor="hero-where-to"
                className="block text-[11px] font-bold uppercase tracking-wide text-[#6B7280] mb-1 px-1"
              >
                Where to?
              </label>
              <div className="relative flex items-center">
                <MapPin
                  weight="regular"
                  className="w-4 h-4 text-[#168A4A] absolute left-3.5 pointer-events-none"
                />
                <input
                  suppressHydrationWarning
                  id="hero-where-to"
                  type="text"
                  value={where}
                  onFocus={() => {
                    setShowSuggestions(true);
                    setCalendarOpen(false);
                    setTravelersOpen(false);
                  }}
                  onChange={(e) => {
                    setWhere(e.target.value);
                    setShowSuggestions(true);
                  }}
                  placeholder={SITE_CONFIG.locationLabel}
                  className="w-full min-h-[46px] pl-10 pr-4 py-2 rounded-2xl border border-[#D1D5DB] text-sm font-medium text-[#1A1A1A] placeholder:text-[#9CA3AF]"
                />
              </div>

              {showSuggestions && (
                <div className="absolute left-0 right-0 mt-2 bg-white border border-[#E5E7EB] rounded-2xl shadow-xl py-1.5 z-40">
                  {SITE_CONFIG.destinationSuggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => {
                        setWhere(suggestion);
                        setShowSuggestions(false);
                      }}
                      className="w-full text-left px-4 py-2.5 min-h-[44px] text-sm text-[#1A1A1A] hover:bg-[#F9FAFB] flex items-center gap-2.5 cursor-pointer"
                    >
                      <MapPin weight="regular" className="w-4 h-4 text-[#168A4A] shrink-0" />
                      <span>{suggestion}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 2. Dates */}
            <div className="relative md:col-span-3">
              <span className="block text-[11px] font-bold uppercase tracking-wide text-[#6B7280] mb-1 px-1">
                Dates
              </span>
              <button
                type="button"
                onClick={() => {
                  setCalendarOpen((o) => !o);
                  setShowSuggestions(false);
                  setTravelersOpen(false);
                }}
                aria-expanded={calendarOpen}
                className="w-full min-h-[46px] px-3.5 py-2 rounded-2xl border border-[#D1D5DB] text-left flex items-center gap-2 hover:border-[#9CA3AF] cursor-pointer"
              >
                <Calendar weight="regular" className="w-4 h-4 text-[#6B7280] shrink-0" />
                <span className="text-sm font-medium text-[#1A1A1A] truncate">
                  {checkIn && checkOut > checkIn
                    ? formatRangeDisplay(checkIn, checkOut)
                    : 'Select dates'}
                </span>
              </button>

              {calendarOpen && (
                <div className="absolute left-0 md:-left-20 mt-2 z-50 w-[min(92vw,620px)]">
                  <CalendarRangePicker
                    checkIn={checkIn || defaultStay().checkIn}
                    checkOut={checkOut || defaultStay().checkOut}
                    onChange={(ci, co) => {
                      setCheckIn(ci);
                      setCheckOut(co);
                    }}
                    onClose={() => setCalendarOpen(false)}
                  />
                </div>
              )}
            </div>

            {/* 3. Travelers */}
            <div className="relative md:col-span-3">
              <span className="block text-[11px] font-bold uppercase tracking-wide text-[#6B7280] mb-1 px-1">
                Travelers
              </span>
              <button
                type="button"
                onClick={() => {
                  setTravelersOpen((o) => !o);
                  setShowSuggestions(false);
                  setCalendarOpen(false);
                }}
                aria-expanded={travelersOpen}
                className="w-full min-h-[46px] px-3.5 py-2 rounded-2xl border border-[#D1D5DB] text-left flex items-center gap-2 hover:border-[#9CA3AF] cursor-pointer"
              >
                <Users weight="regular" className="w-4 h-4 text-[#6B7280] shrink-0" />
                <span className="text-sm font-medium text-[#1A1A1A] truncate">
                  {travelersLabel}
                </span>
              </button>

              {travelersOpen && (
                <div className="absolute right-0 mt-2 z-50 w-[min(90vw,360px)]">
                  <TravelersPopover
                    rooms={rooms}
                    onChange={setRooms}
                    onClose={() => setTravelersOpen(false)}
                  />
                </div>
              )}
            </div>

            {/* 4. Search CTA */}
            <div className="md:col-span-2">
              <button
                type="submit"
                className="btn-primary-yellow w-full min-h-[46px] px-5 text-sm font-bold cursor-pointer"
              >
                Search
              </button>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
