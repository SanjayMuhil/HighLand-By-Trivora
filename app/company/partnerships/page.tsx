import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { SITE_CONFIG } from '@/src/config';

export const metadata: Metadata = {
  title: 'Partnerships',
};

export default function PartnershipsPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 md:px-6 py-12 space-y-6 text-sm sm:text-base text-[#374151]">
      <h1 className="text-3xl font-bold text-[#1A1A1A]">Partnerships</h1>
      <p>
        {SITE_CONFIG.hotelName} collaborates with airport transfer operators (COK &amp; CJB), travel coordinators, and corporate groups visiting {SITE_CONFIG.propertyName} in Mankulam, Munnar. Note that bookings for more than 5 rooms may carry group policies and supplements.
      </p>
      <div className="pt-2 flex flex-wrap gap-3">
        <a href={`mailto:${SITE_CONFIG.email}`} className="btn-primary-yellow px-6 py-3 text-sm inline-flex items-center">
          Email {SITE_CONFIG.email}
        </a>
        <Link href="/support" className="btn-secondary-outline px-6 py-3 text-sm inline-flex items-center">
          Contact support
        </Link>
      </div>
    </div>
  );
}
