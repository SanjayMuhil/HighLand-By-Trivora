import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { connection } from 'next/server';
import { SITE_CONFIG } from '@/src/config';
import { defaultStay } from '@/src/utils/dateAndPrice';
import { PropertiesSearchClient } from '@/components/PropertiesSearchClient';
import { CardSkeleton } from '@/components/Skeletons';

export const metadata: Metadata = {
  title: `${SITE_CONFIG.propertyName} — Rooms & Rates`,
  description: `Explore the 5 farm stay rooms at ${SITE_CONFIG.propertyName} in ${SITE_CONFIG.locationLabel}.`,
};

async function PropertiesLoader() {
  await connection();
  const { checkIn, checkOut } = defaultStay();
  return <PropertiesSearchClient initialCheckIn={checkIn} initialCheckOut={checkOut} />;
}

export default function PropertiesPage() {
  return (
    <div className="bg-white min-h-[70vh]">
      <div className="max-w-[1200px] mx-auto px-4 md:px-6 pt-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#1A1A1A]">
          Rooms at {SITE_CONFIG.propertyName}
        </h1>
        <p className="text-sm text-[#6B7280] mt-1">
          {SITE_CONFIG.locationLabel} • Transparent GST calculation (5% up to ₹7,500/night, 18% above ₹7,500/night).
        </p>
      </div>
      <Suspense
        fallback={
          <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </div>
        }
      >
        <PropertiesLoader />
      </Suspense>
    </div>
  );
}
