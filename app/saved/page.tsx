'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Heart, MapPin } from '@phosphor-icons/react';
import { SITE_CONFIG } from '@/src/config';
import { TOP_ROOM_CARDS, TopRoomCardItem } from '@/src/data/rooms';
import { api, subscribeDemoStoreChange } from '@/src/lib/api';
import { Button } from '@/components/Button';
import { RoomCard } from '@/components/RoomCard';
import { SafeImage } from '@/components/SafeImage';

export default function SavedPage() {
  const [slugs, setSlugs] = useState<string[]>([]);

  useEffect(() => {
    document.title = `Saved rooms | ${SITE_CONFIG.hotelName}`;
    let active = true;
    const sync = () => {
      api.saved
        .list()
        .then((res) => {
          if (active) setSlugs(res.slugs);
        })
        .catch(() => {});
    };
    const timer = setTimeout(sync, 0);
    const unsub = subscribeDemoStoreChange(sync);
    return () => {
      active = false;
      clearTimeout(timer);
      unsub();
    };
  }, []);

  const hasSavedProperty = slugs.includes(SITE_CONFIG.propertySlug);
  const savedRooms = slugs
    .map((s) => TOP_ROOM_CARDS.find((r) => r.slug === s || r.roomId === s))
    .filter((x): x is TopRoomCardItem => Boolean(x));

  const isEmpty = !hasSavedProperty && savedRooms.length === 0;

  return (
    <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#1A1A1A] flex items-center gap-2.5">
            <Heart weight="regular" className="w-7 h-7 text-[#1A1A1A]" />
            Saved rooms &amp; stays
          </h1>
          <p className="text-sm text-[#6B7280] mt-1">
            Stays at {SITE_CONFIG.propertyName} bookmarked in your list.
          </p>
        </div>
        <Link
          href={`/properties/${SITE_CONFIG.propertySlug}`}
          className="btn-primary-yellow px-5 py-2.5 text-sm inline-flex items-center"
        >
          Explore rooms
        </Link>
      </div>

      {hasSavedProperty && (
        <div className="rounded-[20px] border border-[#E6C79C] bg-[#FFFDF7] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative w-24 h-20 rounded-xl overflow-hidden bg-[#F3F4F6] shrink-0">
              <SafeImage
                src={SITE_CONFIG.heroMedia.posterUrl}
                alt={`${SITE_CONFIG.propertyName}, Munnar`}
                fallbackTitle={SITE_CONFIG.propertyName}
                fill
                sizes="96px"
                className="object-cover"
              />
            </div>
            <div>
              <span className="inline-block rounded-full bg-[#FFC83D] px-2.5 py-0.5 text-[11px] font-bold text-[#1A1A1A] mb-1">
                Saved Property
              </span>
              <h2 className="text-lg font-bold text-[#1A1A1A]">{SITE_CONFIG.propertyName}</h2>
              <p className="text-xs text-[#6B7280] flex items-center gap-1 mt-0.5">
                <MapPin weight="regular" className="w-3.5 h-3.5 text-[#168A4A]" />
                {SITE_CONFIG.address}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => api.saved.toggle(SITE_CONFIG.propertySlug)}
            >
              Remove
            </Button>
            <Link
              href={`/properties/${SITE_CONFIG.propertySlug}`}
              className="btn-primary-yellow px-4 py-2 text-xs inline-flex items-center"
            >
              View HIGHLAND
            </Link>
          </div>
        </div>
      )}

      {isEmpty ? (
        <div className="rounded-[20px] border border-[#E5E7EB] p-12 text-center space-y-3">
          <p className="text-base font-bold text-[#1A1A1A]">No saved rooms yet</p>
          <p className="text-sm text-[#6B7280]">
            Tap the heart icon on any room card or Save button to bookmark it here.
          </p>
          <Link
            href={`/properties/${SITE_CONFIG.propertySlug}`}
            className="btn-primary-yellow px-6 py-2.5 text-sm inline-flex items-center"
          >
            View HIGHLAND rooms
          </Link>
        </div>
      ) : savedRooms.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {savedRooms.map((room) => (
            <RoomCard key={room.slug} room={room} />
          ))}
        </div>
      ) : null}
    </div>
  );
}
