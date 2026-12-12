'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bed, Calendar, Users } from '@phosphor-icons/react';
import { SITE_CONFIG } from '@/src/config';
import { HIGHLAND_ROOMS } from '@/src/data/rooms';
import { api, subscribeDemoStoreChange } from '@/src/lib/api';
import { defaultStay, formatRangeDisplay } from '@/src/utils/dateAndPrice';
import { usePrefersReducedMotion } from '@/src/utils/usePrefersReducedMotion';
import { RoomSearchTravelerConfig } from '@/lib/types';
import { Button } from './Button';
import { CalendarRangePicker } from './CalendarRangePicker';
import { SafeImage } from './SafeImage';
import { TravelersPopover } from './TravelersPopover';

interface RoomSelectOption {
  id: string;
  name: string;
}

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

  const [checkIn, setCheckIn] = useState(initialCheckIn || '');
  const [checkOut, setCheckOut] = useState(initialCheckOut || '');
  const [calendarOpen, setCalendarOpen] = useState(false);

  const [rooms, setRooms] = useState<RoomSearchTravelerConfig[]>([
    { adults: 2, childrenAges: [] },
  ]);
  const [travelersOpen, setTravelersOpen] = useState(false);

  const [roomOptions, setRoomOptions] = useState<RoomSelectOption[]>(() =>
    HIGHLAND_ROOMS.map((r) => ({ id: r.id, name: r.name }))
  );
  const [selectedRoomType, setSelectedRoomType] = useState<string>('');

  const searchBoxRef = useRef<HTMLDivElement>(null);
  const mobileSheetRef = useRef<HTMLDivElement>(null);
  const datesPopupRef = useRef<HTMLDivElement>(null);
  const travelersPopupRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    let active = true;
    const loadRooms = () => {
      api.rooms
        .getPropertyDetails({ slug: SITE_CONFIG.propertySlug })
        .then((res) => {
          if (active && res.rooms.length > 0) {
            setRoomOptions(res.rooms.map((r) => ({ id: r.id, name: r.name })));
          }
        })
        .catch(() => {});
    };
    const timer = setTimeout(loadRooms, 0);
    const unsub = subscribeDemoStoreChange(loadRooms);
    return () => {
      active = false;
      clearTimeout(timer);
      unsub();
    };
  }, []);

  useEffect(() => {
    if (prefersReducedMotion || slides.length <= 1) return;
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [prefersReducedMotion, slides.length]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      const inBox = searchBoxRef.current?.contains(target);
      const inMobileSheet = mobileSheetRef.current?.contains(target);
      if (!inBox && !inMobileSheet) {
        setCalendarOpen(false);
        setTravelersOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCalendarOpen(false);
        setTravelersOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  // Scroll popup smoothly into full view on desktop/tablet when opened
  useEffect(() => {
    const targetEl = calendarOpen
      ? datesPopupRef.current
      : travelersOpen
      ? travelersPopupRef.current
      : null;
    if (!targetEl) return;
    const timer = setTimeout(() => {
      targetEl.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'center',
      });
    }, 40);
    return () => clearTimeout(timer);
  }, [calendarOpen, travelersOpen, prefersReducedMotion]);

  const totalAdults = rooms.reduce((s, r) => s + r.adults, 0);
  const totalChildren = rooms.reduce((s, r) => s + r.childrenAges.length, 0);
  const totalTravelers = totalAdults + totalChildren;
  const travelersLabel = `${totalTravelers} ${totalTravelers === 1 ? 'traveler' : 'travelers'}, ${
    rooms.length
  } ${rooms.length === 1 ? 'room' : 'rooms'}`;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const fallback = defaultStay();
    const ci = checkIn || fallback.checkIn;
    const co = checkOut > ci ? checkOut : fallback.checkOut;

    const params = new URLSearchParams();
    params.set('checkIn', ci);
    params.set('checkOut', co);
    params.set('adults', String(totalAdults));
    params.set('children', String(totalChildren));
    params.set('rooms', String(rooms.length));
    if (selectedRoomType) {
      params.set('roomType', selectedRoomType);
    }

    router.push(`/properties/${SITE_CONFIG.propertySlug}?${params.toString()}`);
  };

  return (
    <section
      aria-label="Search stays at HIGHLAND, Munnar"
      className="relative w-full min-h-[calc(100svh-var(--nav-h))] flex items-center justify-center bg-[#1F2937] overflow-x-clip py-8 md:py-10"
    >
      {/* Background slideshow from /public/images */}
      <div className="absolute inset-0">
        {slides.map((src, i) => (
          <SafeImage
            key={src}
            src={src}
            alt={SITE_CONFIG.heroMedia.posterAlt}
            fallbackTitle={SITE_CONFIG.hotelName}
            fill
            priority={i === 0}
            sizes="100vw"
            className={`object-cover object-center transition-opacity duration-1000 ${
              i === slideIdx ? 'opacity-100' : 'opacity-0'
            }`}
          />
        ))}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/40 to-black/55"
        />
      </div>

      {/* Centered content + Search card */}
      <div
        ref={searchBoxRef}
        className="relative z-20 w-full max-w-[1040px] mx-auto px-4 md:px-6 text-center"
      >
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white tracking-tight drop-shadow-sm">
          Book your stay in the hills
        </h1>
        <p className="mt-2.5 text-sm sm:text-base md:text-lg text-white/95 max-w-2xl mx-auto">
          HighLand — Mankulam, Munnar, Kerala. Hosted by Trivora.
        </p>

        <form
          onSubmit={handleSubmit}
          className="mt-6 sm:mt-8 bg-white rounded-[20px] shadow-[0_20px_60px_rgba(0,0,0,0.28)] border border-[#E5E7EB] p-3.5 sm:p-5 text-left"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            {/* 1. Dates */}
            <div className="relative md:col-span-4">
              <span className="block text-[11px] font-bold uppercase tracking-wide text-[#6B7280] mb-1 px-1">
                Dates
              </span>
              <button
                type="button"
                onClick={() => {
                  setCalendarOpen((o) => !o);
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

              {/* Desktop inline centered popup */}
              {calendarOpen && (
                <div
                  ref={datesPopupRef}
                  className="hidden md:block absolute left-1/2 -translate-x-1/2 mt-2 z-50 w-[min(92vw,620px)]"
                >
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

            {/* 2. Travelers */}
            <div className="relative md:col-span-3">
              <span className="block text-[11px] font-bold uppercase tracking-wide text-[#6B7280] mb-1 px-1">
                Travelers
              </span>
              <button
                type="button"
                onClick={() => {
                  setTravelersOpen((o) => !o);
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

              {/* Desktop inline centered popup */}
              {travelersOpen && (
                <div
                  ref={travelersPopupRef}
                  className="hidden md:block absolute left-1/2 -translate-x-1/2 mt-2 z-50"
                >
                  <TravelersPopover
                    rooms={rooms}
                    onChange={setRooms}
                    onClose={() => setTravelersOpen(false)}
                  />
                </div>
              )}
            </div>

            {/* 3. Room Type */}
            <div className="relative md:col-span-3">
              <label
                htmlFor="hero-room-type"
                className="block text-[11px] font-bold uppercase tracking-wide text-[#6B7280] mb-1 px-1"
              >
                Room Type
              </label>
              <div className="relative flex items-center">
                <Bed
                  weight="regular"
                  className="w-4 h-4 text-[#168A4A] absolute left-3.5 pointer-events-none"
                />
                <select
                  suppressHydrationWarning
                  id="hero-room-type"
                  value={selectedRoomType}
                  onChange={(e) => setSelectedRoomType(e.target.value)}
                  className="w-full min-h-[46px] pl-10 pr-3 rounded-2xl border border-[#D1D5DB] text-sm font-medium text-[#1A1A1A] bg-white focus:outline-none focus:ring-2 focus:ring-[#FFC83D]"
                >
                  <option value="">All rooms</option>
                  {roomOptions.map((rm) => (
                    <option key={rm.id} value={rm.id}>
                      {rm.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 4. Search CTA */}
            <div className="md:col-span-2">
              <Button type="submit" className="w-full min-h-[46px]">
                Search
              </Button>
            </div>
          </div>
        </form>
      </div>

      {/* Mobile Bottom Sheet for Dates */}
      {calendarOpen && (
        <div
          className="md:hidden fixed inset-0 z-[75] flex items-end justify-center bg-black/50 p-3"
          onClick={() => setCalendarOpen(false)}
        >
          <div
            ref={mobileSheetRef}
            className="w-full max-w-md max-h-[85dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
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
        </div>
      )}

      {/* Mobile Bottom Sheet for Travelers */}
      {travelersOpen && (
        <div
          className="md:hidden fixed inset-0 z-[75] flex items-end justify-center bg-black/50 p-3"
          onClick={() => setTravelersOpen(false)}
        >
          <div
            ref={mobileSheetRef}
            className="w-full max-w-md max-h-[85dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <TravelersPopover
              rooms={rooms}
              onChange={setRooms}
              onClose={() => setTravelersOpen(false)}
            />
          </div>
        </div>
      )}
    </section>
  );
}
