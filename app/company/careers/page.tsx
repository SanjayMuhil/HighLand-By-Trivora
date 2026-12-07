import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { SITE_CONFIG } from '@/src/config';

export const metadata: Metadata = {
  title: 'Careers',
};

export default function CareersPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 md:px-6 py-12 space-y-6 text-sm sm:text-base text-[#374151]">
      <h1 className="text-3xl font-bold text-[#1A1A1A]">Careers at {SITE_CONFIG.hotelName}</h1>
      <p>
        We are a hospitality-first engineering and operations team building trusted stay discovery across {SITE_CONFIG.city} and Kerala’s Western Ghats.
      </p>
      <div className="rounded-[16px] border border-[#E5E7EB] p-6 space-y-3 bg-[#FAFAFA]">
        <h2 className="text-lg font-bold text-[#1A1A1A]">Open Interest Areas</h2>
        <ul className="list-disc list-inside space-y-1.5">
          <li>Host Onboarding & Quality Assurance — Munnar / Idukki</li>
          <li>Guest Concierge & Reservations Support (IST)</li>
          <li>Full-Stack Next.js & TypeScript Engineering — Remote / Kochi</li>
        </ul>
      </div>
      <p>
        Write to <a href={`mailto:${SITE_CONFIG.email}`} className="underline text-[#1A1A1A]">{SITE_CONFIG.email}</a> or visit <Link href="/company/about" className="underline text-[#1A1A1A]">About us</Link>.
      </p>
    </div>
  );
}
