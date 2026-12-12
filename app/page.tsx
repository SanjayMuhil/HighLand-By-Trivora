import React, { Suspense } from 'react';
import { connection } from 'next/server';
import { SITE_CONFIG } from '@/src/config';
import { getComputedWeekendDeals } from '@/src/data/deals';
import { TOP_ROOM_CARDS } from '@/src/data/rooms';
import { HeroSearch } from '@/components/HeroSearch';
import { HomeSections } from '@/components/HomeSections';

async function HomeSectionsLoader() {
  await connection();
  const initialDeals = getComputedWeekendDeals(undefined, SITE_CONFIG.weekendDealPercent);
  return (
    <HomeSections
      initialDeals={initialDeals}
      initialTopRooms={TOP_ROOM_CARDS}
      initialDealPercent={SITE_CONFIG.weekendDealPercent}
    />
  );
}

export default function HomePage() {
  return (
    <div className="bg-white">
      <HeroSearch />
      <Suspense fallback={null}>
        <HomeSectionsLoader />
      </Suspense>
    </div>
  );
}
