'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Heart } from '@phosphor-icons/react';
import { SITE_CONFIG } from '@/src/config';
import { TOP_ROOM_CARDS, TopRoomCardItem } from '@/src/data/rooms';
import { getWishlistSlugs } from '@/src/utils/localState';
import { RoomCard } from '@/components/RoomCard';

export default function SavedPage() {
  const [slugs, setSlugs] = useState<string[]>([]);

  useEffect(() => {
    document.title = `Saved rooms | ${SITE_CONFIG.hotelName}`;
    const sync = () => setSlugs(getWishlistSlugs());
    sync();
    window.addEventListener('hbt-storage-change', sync);
    return () => window.removeEventListener('hbt-storage-change', sync);
  }, []);

  const savedRooms = slugs
    .map((s) => TOP_ROOM_CARDS.find((r) => r.slug === s))
    .filter((x): x is TopRoomCardItem => Boolean(x));

  return (
    <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#1A1A1A] flex items-center gap-2.5">
            <Heart weight="regular" className="w-7 h-7 text-[#1A1A1A]" />
            Saved rooms
          </h1>
          <p className="text-sm text-[#6B7280] mt-1">
            Rooms at {SITE_CONFIG.propertyName} bookmarked with the heart button.
          </p>
        </div>
        <Link
          href={`/properties/${SITE_CONFIG.propertySlug}#Rooms`}
          className="btn-primary-yellow px-5 py-2.5 text-sm inline-flex items-center"
        >
          Explore rooms
        </Link>
      </div>

      {savedRooms.length === 0 ? (
        <div className="rounded-[20px] border border-[#E5E7EB] p-12 text-center space-y-3">
          <p className="text-base font-bold text-[#1A1A1A]">No saved rooms yet</p>
          <p className="text-sm text-[#6B7280]">
            Tap the heart icon on any room card to save it here for quick comparison.
          </p>
          <Link
            href={`/properties/${SITE_CONFIG.propertySlug}#Rooms`}
            className="btn-primary-yellow px-6 py-2.5 text-sm inline-flex items-center"
          >
            View HIGH GUESTHOUSE rooms
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {savedRooms.map((room) => (
            <RoomCard key={room.slug} room={room} />
          ))}
        </div>
      )}
    </div>
  );
}
