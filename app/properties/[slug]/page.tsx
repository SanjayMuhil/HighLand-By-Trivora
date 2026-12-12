import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { findPropertyBySlug } from '@/src/data/rooms';
import { PropertyDetailsClient } from '@/components/property/PropertyDetailsClient';
import { PropertyDetailSkeleton } from '@/components/Skeletons';

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const property = findPropertyBySlug(slug);
  if (!property) return { title: 'Property Not Found' };

  return {
    title: `${property.propertyName}, Munnar`,
    description: property.shortDescription,
    openGraph: {
      title: `${property.propertyName}, Munnar | HighLand By Trivora`,
      description: property.shortDescription,
      images: property.images[0] ? [{ url: property.images[0].url }] : [],
    },
  };
}

async function PropertyDetailLoader({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;

  const property = findPropertyBySlug(slug);
  if (!property) {
    notFound();
  }

  const checkIn =
    typeof sp.checkIn === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(sp.checkIn)
      ? sp.checkIn
      : undefined;
  const checkOut =
    typeof sp.checkOut === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(sp.checkOut)
      ? sp.checkOut
      : undefined;

  return (
    <PropertyDetailsClient
      property={property}
      initialCheckIn={checkIn}
      initialCheckOut={checkOut}
      initialAdults={typeof sp.adults === 'string' ? Number(sp.adults) || 2 : 2}
      initialChildren={typeof sp.children === 'string' ? Number(sp.children) || 0 : 0}
      initialRooms={typeof sp.rooms === 'string' ? Number(sp.rooms) || 1 : 1}
      initialRatePlan={typeof sp.ratePlan === 'string' ? sp.ratePlan : undefined}
      initialRoomType={
        typeof sp.roomType === 'string'
          ? sp.roomType
          : typeof sp.room === 'string'
          ? sp.room
          : undefined
      }
    />
  );
}

export default function PropertyDetailsPage(props: Props) {
  return (
    <Suspense fallback={<PropertyDetailSkeleton />}>
      <PropertyDetailLoader {...props} />
    </Suspense>
  );
}
