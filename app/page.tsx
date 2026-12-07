import React from 'react';
import { SAMPLE_HOSTS } from '@/src/data/hosts';
import { TOP_ROOM_CARDS } from '@/src/data/rooms';
import { HeroSearch } from '@/components/HeroSearch';
import { HomeSections } from '@/components/HomeSections';

export default function HomePage() {
  return (
    <div className="bg-white">
      <HeroSearch />
      <HomeSections topRooms={TOP_ROOM_CARDS} hosts={SAMPLE_HOSTS} />
    </div>
  );
}
