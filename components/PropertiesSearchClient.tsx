'use client';

import React, { useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Calendar, MagnifyingGlass, SlidersHorizontal, Users } from '@phosphor-icons/react';
import { SITE_CONFIG } from '@/src/config';
import { TOP_ROOM_CARDS } from '@/src/data/rooms';
import { formatRangeDisplay } from '@/src/utils/dateAndPrice';
import { RoomSearchTravelerConfig } from '@/lib/types';
import { CalendarRangePicker } from './CalendarRangePicker';
import { RoomCard } from './RoomCard';
import { TravelersPopover } from './TravelersPopover';

export function PropertiesSearchClient({
  initialCheckIn,
  initialCheckOut,
}: {
  initialCheckIn: string;
  initialCheckOut: string;
}) {
  const router = useRouter();
  const sp = useSearchParams();

  const [where, setWhere] = useState(sp.get('where') || sp.get('q') || SITE_CONFIG.locationLabel);
  const [checkIn, setCheckIn] = useState(sp.get('checkIn') || initialCheckIn);
  const [checkOut, setCheckOut] = useState(sp.get('checkOut') || initialCheckOut);
  const [travelerRooms, setTravelerRooms] = useState<RoomSearchTravelerConfig[]>([
    {
      adults: Math.min(2, Number(sp.get('adults')) || 2),
      childrenAges: Array.from({ length: Math.min(2, Number(sp.get('children')) || 0) }, () => 6),
    },
  ]);
  const [maxPrice, setMaxPrice] = useState(sp.get('maxPrice') || '');
  const [sort, setSort] = useState<'featured' | 'price_asc' | 'price_desc'>(
    (sp.get('sort') as 'featured') || 'featured'
  );

  const [calendarOpen, setCalendarOpen] = useState(false);
  const [travelersOpen, setTravelersOpen] = useState(false);

  const totalAdults = travelerRooms.reduce((s, r) => s + r.adults, 0);
  const totalChildren = travelerRooms.reduce((s, r) => s + r.childrenAges.length, 0);
  const totalTravelers = totalAdults + totalChildren;

  const filtered = useMemo(() => {
    const q = where.trim().toLowerCase();
    const list = TOP_ROOM_CARDS.filter((room) => {
      if (q && !q.includes('munnar') && !q.includes('mankulam') && !q.includes('high')) {
        const hay = `${room.title} ${room.location}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (maxPrice && room.lowestNightlyPrice > Number(maxPrice)) return false;
      const perRoom = Math.ceil(totalTravelers / travelerRooms.length);
      if (room.sleeps < perRoom) return false;
      return true;
    });

    const sorted = [...list];
    if (sort === 'price_asc') sorted.sort((a, b) => a.lowestNightlyPrice - b.lowestNightlyPrice);
    else if (sort === 'price_desc') sorted.sort((a, b) => b.lowestNightlyPrice - a.lowestNightlyPrice);
    return sorted;
  }, [where, maxPrice, totalTravelers, travelerRooms.length, sort]);

  const safeCheckOut = checkOut > checkIn ? checkOut : initialCheckOut;

  const syncUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (where.trim()) params.set('where', where.trim());
    params.set('checkIn', checkIn);
    params.set('checkOut', safeCheckOut);
    params.set('adults', String(totalAdults));
    params.set('children', String(totalChildren));
    params.set('rooms', String(travelerRooms.length));
    router.replace(`/properties/${SITE_CONFIG.propertySlug}?${params.toString()}#Rooms`);
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-8 space-y-8">
      <form
        onSubmit={syncUrl}
        className="rounded-[20px] border border-[#E5E7EB] bg-white p-4 sm:p-5 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-3"
      >
        <div className="lg:col-span-4 relative flex items-center">
          <MagnifyingGlass weight="regular" className="w-4 h-4 text-[#6B7280] absolute left-3.5" />
          <input
            suppressHydrationWarning
            type="text"
            value={where}
            onChange={(e) => setWhere(e.target.value)}
            placeholder="HIGH GUESTHOUSE, Mankulam, Munnar..."
            aria-label="Room or stay name"
            className="w-full min-h-[46px] pl-10 pr-4 rounded-2xl border border-[#D1D5DB] text-sm text-[#1A1A1A]"
          />
        </div>

        <div className="lg:col-span-3 relative">
          <button
            type="button"
            onClick={() => {
              setCalendarOpen((o) => !o);
              setTravelersOpen(false);
            }}
            className="w-full min-h-[46px] px-3.5 rounded-2xl border border-[#D1D5DB] flex items-center gap-2 text-sm text-[#1A1A1A] cursor-pointer"
          >
            <Calendar weight="regular" className="w-4 h-4 text-[#6B7280]" />
            <span className="truncate">{formatRangeDisplay(checkIn, safeCheckOut)}</span>
          </button>
          {calendarOpen && (
            <div className="absolute left-0 mt-2 z-40 w-[min(92vw,620px)]">
              <CalendarRangePicker
                checkIn={checkIn}
                checkOut={checkOut}
                onChange={(ci, co) => {
                  setCheckIn(ci);
                  setCheckOut(co);
                }}
                onClose={() => setCalendarOpen(false)}
              />
            </div>
          )}
        </div>

        <div className="lg:col-span-3 relative">
          <button
            type="button"
            onClick={() => {
              setTravelersOpen((o) => !o);
              setCalendarOpen(false);
            }}
            className="w-full min-h-[46px] px-3.5 rounded-2xl border border-[#D1D5DB] flex items-center gap-2 text-sm text-[#1A1A1A] cursor-pointer"
          >
            <Users weight="regular" className="w-4 h-4 text-[#6B7280]" />
            <span>
              {totalTravelers} travelers, {travelerRooms.length}{' '}
              {travelerRooms.length === 1 ? 'room' : 'rooms'}
            </span>
          </button>
          {travelersOpen && (
            <div className="absolute right-0 mt-2 z-40 w-[min(90vw,360px)]">
              <TravelersPopover
                rooms={travelerRooms}
                onChange={setTravelerRooms}
                onClose={() => setTravelersOpen(false)}
              />
            </div>
          )}
        </div>

        <div className="lg:col-span-2">
          <button type="submit" className="btn-primary-yellow w-full min-h-[46px] text-sm cursor-pointer">
            Check rooms
          </button>
        </div>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E5E7EB]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-[#6B7280] mr-1">
            <SlidersHorizontal weight="regular" className="w-3.5 h-3.5" />
            Filters:
          </span>

          <select
            suppressHydrationWarning
            aria-label="Filter by max price"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="min-h-[40px] rounded-full border border-[#D1D5DB] bg-white px-3.5 text-xs sm:text-sm"
          >
            <option value="">Any price</option>
            <option value="3500">Under ₹3,500 / night</option>
            <option value="3900">Under ₹3,900 / night</option>
            <option value="4500">Under ₹4,500 / night</option>
          </select>
        </div>

        <select
          suppressHydrationWarning
          aria-label="Sort rooms"
          value={sort}
          onChange={(e) => setSort(e.target.value as typeof sort)}
          className="min-h-[40px] rounded-full border border-[#D1D5DB] bg-white px-3.5 text-xs sm:text-sm"
        >
          <option value="featured">Sort: Featured</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((room) => (
          <RoomCard
            key={room.slug}
            room={{
              ...room,
              detailHref: `/properties/${SITE_CONFIG.propertySlug}?checkIn=${checkIn}&checkOut=${safeCheckOut}&adults=${totalAdults}&children=${totalChildren}&rooms=${travelerRooms.length}#room-${room.roomId}`,
            }}
          />
        ))}
      </div>
    </div>
  );
}
