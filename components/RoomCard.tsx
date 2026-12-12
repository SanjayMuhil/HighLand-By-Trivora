'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  Bathtub,
  Bed,
  Check,
  Heart,
  MapPin,
  Users,
  WhatsappLogo,
} from '@phosphor-icons/react';
import { SITE_CONFIG } from '@/src/config';
import { TopRoomCardItem } from '@/src/data/rooms';
import { formatInrPerNight } from '@/src/utils/dateAndPrice';
import { api, subscribeDemoStoreChange } from '@/src/lib/api';
import { SafeImage } from './SafeImage';

export function RoomCard({ room }: { room: TopRoomCardItem }) {
  const [wishlisted, setWishlisted] = useState(false);
  const [popping, setPopping] = useState(false);

  useEffect(() => {
    let active = true;
    const sync = () => {
      api.saved
        .list()
        .then((res) => {
          if (active) setWishlisted(res.slugs.includes(room.slug));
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
  }, [room.slug]);

  const handleToggleHeart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const res = await api.saved.toggle(room.slug);
      setWishlisted(res.saved);
      setPopping(true);
      setTimeout(() => setPopping(false), 300);
    } catch {
      // Ignore transient errors
    }
  };

  const whatsappText = encodeURIComponent(
    `Namaste! I would like to enquire about "${room.title}" at ${SITE_CONFIG.propertyName} (${room.location}) on ${SITE_CONFIG.brandName}.`
  );
  const whatsappUrl = `https://wa.me/${SITE_CONFIG.whatsapp}?text=${whatsappText}`;

  return (
    <article className="group w-full bg-white rounded-[16px] border border-[#E6C79C] p-3 text-left transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_12px_30px_rgba(26,26,26,0.09)] flex flex-col justify-between">
      <div>
        {/* 1. Image area: height 200px, rounded 12px, bottom-left ROOM pill */}
        <Link href={room.detailHref} className="block">
          <div className="relative h-[200px] w-full rounded-[12px] overflow-hidden bg-[#F3F4F6]">
            <SafeImage
              src={room.images[0]}
              alt={`${SITE_CONFIG.propertyName} ${room.title}, Munnar`}
              fallbackTitle={room.title}
              fill
              loading="lazy"
              sizes="(max-width: 640px) 95vw, (max-width: 1024px) 48vw, 380px"
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <span className="absolute bottom-2.5 left-2.5 rounded-full bg-black/65 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
              ROOM
            </span>
          </div>
        </Link>

        {/* 2. Title row with green verified check & light orange upward arrow */}
        <div className="mt-3 px-1">
          <Link href={room.detailHref} className="block">
            <h3 className="text-[18px] font-bold text-[#374151] leading-snug line-clamp-2 inline">
              {room.title}
            </h3>
            <span className="inline-flex items-center gap-1 ml-1.5 align-middle">
              <span
                title="Verified Room"
                className="w-4 h-4 rounded-full bg-[#168A4A] text-white inline-flex items-center justify-center"
              >
                <Check weight="regular" className="w-2.5 h-2.5" />
              </span>
              <span
                title="Popular pick"
                className="w-4 h-4 rounded-full bg-[#FFF0DB] text-[#D97706] inline-flex items-center justify-center"
              >
                <ArrowUpRight weight="regular" className="w-3 h-3" />
              </span>
            </span>
          </Link>

          {/* 3. Location row */}
          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[#6B7280]">
            <MapPin weight="regular" className="w-3.5 h-3.5 text-[#168A4A] shrink-0" />
            <span className="truncate">{room.location}</span>
          </p>

          {/* 4. 2x2 Specs grid */}
          <div className="mt-3.5 grid grid-cols-2 gap-x-3 gap-y-2 text-xs text-[#374151]">
            <div className="flex items-center gap-1.5">
              <Bed weight="regular" className="w-4 h-4 text-[#6B7280] shrink-0" />
              <span>
                <strong className="font-semibold text-[#1A1A1A]">Room:</strong>{' '}
                <span className="font-light">{room.rooms}</span>
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Bed weight="regular" className="w-4 h-4 text-[#6B7280] shrink-0" />
              <span>
                <strong className="font-semibold text-[#1A1A1A]">Beds:</strong>{' '}
                <span className="font-light">{room.beds}</span>
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Bathtub weight="regular" className="w-4 h-4 text-[#6B7280] shrink-0" />
              <span>
                <strong className="font-semibold text-[#1A1A1A]">Bathrooms:</strong>{' '}
                <span className="font-light">{room.bathrooms}</span>
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Users weight="regular" className="w-4 h-4 text-[#6B7280] shrink-0" />
              <span>
                <strong className="font-semibold text-[#1A1A1A]">Sleeps:</strong>{' '}
                <span className="font-light">{room.sleeps}</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 5 & 6. Thin light-grey divider + Footer row */}
      <div className="mt-4 pt-3 px-1 border-t border-[#E5E7EB] flex items-center justify-between gap-2">
        <Link href={room.detailHref} className="text-sm sm:text-base font-bold text-[#168A4A]">
          {formatInrPerNight(room.lowestNightlyPrice)}
        </Link>

        <div className="flex items-center gap-1">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Chat about ${room.title} on WhatsApp`}
            className="w-11 h-11 rounded-full inline-flex items-center justify-center text-[#6B7280] hover:text-[#1A1A1A] hover:bg-[#F3F4F6] transition-colors"
          >
            <WhatsappLogo weight="regular" className="w-4 h-4" />
          </a>

          <motion.button
            type="button"
            onClick={handleToggleHeart}
            animate={popping ? { scale: [1, 1.32, 1] } : { scale: 1 }}
            transition={{ duration: 0.25 }}
            aria-label={wishlisted ? `Remove ${room.title} from saved` : `Save ${room.title}`}
            aria-pressed={wishlisted}
            className="w-11 h-11 rounded-full inline-flex items-center justify-center hover:bg-[#F3F4F6] transition-colors cursor-pointer"
          >
            <Heart
              weight={wishlisted ? 'fill' : 'regular'}
              className={`w-4 h-4 transition-colors ${
                wishlisted ? 'text-[#E11D48]' : 'text-[#6B7280]'
              }`}
            />
          </motion.button>
        </div>
      </div>
    </article>
  );
}
