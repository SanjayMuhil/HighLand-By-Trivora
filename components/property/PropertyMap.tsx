'use client';

import React from 'react';
import { ArrowSquareOut, MapPin } from '@phosphor-icons/react';
import { SITE_CONFIG } from '@/src/config';

interface PropertyMapProps {
  title: string;
  address: string;
  altAddress?: string;
  googleMapsUrl?: string;
}

export function PropertyMap({
  title,
  address,
  altAddress,
  googleMapsUrl = SITE_CONFIG.googleMapsUrl,
}: PropertyMapProps) {
  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-[#FAFAFA] p-5 space-y-4">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#FFF8E1] border border-[#E6C79C] flex items-center justify-center shrink-0">
          <MapPin weight="regular" className="w-5 h-5 text-[#168A4A]" />
        </div>
        <div className="space-y-1 min-w-0">
          <p className="text-sm font-bold text-[#1A1A1A]">{title}</p>
          <p className="text-xs text-[#374151] leading-relaxed">{address}</p>
          {altAddress && <p className="text-[11px] text-[#6B7280]">{altAddress}</p>}
        </div>
      </div>

      <a
        href={googleMapsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="btn-primary-yellow w-full px-4 py-2.5 text-xs sm:text-sm inline-flex items-center justify-center gap-2"
      >
        <span>Open in Google Maps</span>
        <ArrowSquareOut weight="regular" className="w-4 h-4" />
      </a>
    </div>
  );
}
