import { SITE_CONFIG } from '../config';
import { PROPERTY_GALLERY_IMAGES, ROOM_IMAGE_SETS } from './images';

export interface RatePlanOption {
  id: 'breakfast' | 'room_only';
  code: 'breakfast' | 'room_only';
  name: 'Breakfast included' | 'Room only';
  weekdayPrice: number;
  weekendPrice: number;
  originalPrice?: number;
  cancellationText: string;
  isRefundable: boolean;
}

export interface RoomOption {
  id: string;
  slug: string;
  name: string;
  roomTypeLabel: string;
  sizeMetricLabel: string;
  sizeSqFtLabel: string;
  sizeLabel: string;
  bedType: string;
  roomCount: 1;
  bedCount: 1;
  bathroomCount: 1;
  sleeps: number;
  inventory: number;
  amenities: string[];
  basics: string[];
  description: string;
  images: string[];
  ratePlans: RatePlanOption[];
}

export interface PropertyHighlight {
  title: string;
  subtitle: string;
  icon: 'airplane' | 'clock' | 'snowflake' | 'martini' | 'cigarette';
}

export interface AmenityGroup {
  groupTitle: string;
  items: Array<{
    name: string;
    detail: string;
    icon: 'martini' | 'forkknife' | 'wheelchair' | 'cigarette' | 'clock' | 'pawprint' | 'airplane' | 'car' | 'wifi';
  }>;
}

export interface PropertyData {
  slug: string;
  title: string;
  propertyName: string;
  propertyTypeLabel: string;
  roomCategoryLabel: string;
  location: string;
  address: string;
  altAddress: string;
  googleMapsUrl: string;
  latitude: number | null;
  longitude: number | null;
  email: string;
  bookingsPhone: string;
  otherPhone: string;
  whatsapp: string;
  badge: string;
  starRating: number;
  rating: number;
  reviewCount: number;
  tagline: string;
  shortDescription: string;
  longDescription: string;
  images: Array<{ url: string; alt: string; category: string }>;
  photoCountLabel: string;
  highlights: PropertyHighlight[];
  facilities: string[];
  amenityGroups: AmenityGroup[];
  closestLandmarks: Array<{ name: string; distance: string }>;
  airports: Array<{ name: string; distance: string }>;
  publicTransport: Array<{ name: string; distance: string }>;
  hospitals: Array<{ name: string; distance: string }>;
  distanceFootnote: string;
  roomTypes: RoomOption[];
  categoryScores: {
    cleanliness: number;
    staff: number;
    amenities: number;
    condition: number;
  };
}

export interface TopRoomCardItem {
  slug: string;
  roomId: string;
  detailHref: string;
  title: string;
  location: string;
  rooms: number;
  beds: number;
  bathrooms: number;
  sleeps: number;
  lowestNightlyPrice: number;
  images: string[];
}

export const HIGH_GUESTHOUSE_ROOMS: RoomOption[] = [
  {
    id: 'standard-garden-view',
    slug: 'standard-garden-view',
    name: 'Standard Garden View',
    roomTypeLabel: SITE_CONFIG.roomTypeCategoryLabel,
    sizeMetricLabel: '12 m²',
    sizeSqFtLabel: '129 ft²',
    sizeLabel: '12 m² / 129 ft²',
    bedType: '1 Double / King Bed',
    roomCount: 1,
    bedCount: 1,
    bathroomCount: 1,
    sleeps: 2,
    inventory: 1,
    amenities: ['Wi-Fi (free)', 'Air conditioning', 'Parking available', 'Garden view'],
    basics: [
      '1 bedroom/studio',
      '1 bathroom with shower',
      'Wi-Fi (free)',
      'Air conditioning',
      'Parking available',
      'Max 2 adults',
    ],
    description:
      'Cozy ground-level garden view farm stay with 1 bedroom/studio, 1 bathroom with shower, free Wi-Fi, air conditioning, and on-site parking for up to 2 adults.',
    images: ROOM_IMAGE_SETS['standard-garden-view'],
    ratePlans: [
      {
        id: 'breakfast',
        code: 'breakfast',
        name: 'Breakfast included',
        weekdayPrice: 3131,
        weekendPrice: 3131,
        cancellationText: 'Non-refundable, pay now',
        isRefundable: false,
      },
      {
        id: 'room_only',
        code: 'room_only',
        name: 'Room only',
        weekdayPrice: 3266,
        weekendPrice: 3266,
        cancellationText: 'Non-refundable, pay now',
        isRefundable: false,
      },
    ],
  },
  {
    id: 'superior-garden-view',
    slug: 'superior-garden-view',
    name: 'Superior Garden View',
    roomTypeLabel: SITE_CONFIG.roomTypeCategoryLabel,
    sizeMetricLabel: '13 m²',
    sizeSqFtLabel: '140 ft²',
    sizeLabel: '13 m² / 140 ft²',
    bedType: '1 Queen / King Bed',
    roomCount: 1,
    bedCount: 1,
    bathroomCount: 1,
    sleeps: 2,
    inventory: 1,
    amenities: ['Wi-Fi (free)', 'Air conditioning', 'Parking available', 'Garden view'],
    basics: [
      '1 bedroom/studio',
      '1 bathroom with shower',
      'Wi-Fi (free)',
      'Air conditioning',
      'Parking available',
      'Max 2 adults',
    ],
    description:
      'Bright garden-facing farm stay studio (13 m² / 140 ft²) with shower bathroom, free Wi-Fi, air conditioning, and complimentary parking.',
    images: ROOM_IMAGE_SETS['superior-garden-view'],
    ratePlans: [
      {
        id: 'breakfast',
        code: 'breakfast',
        name: 'Breakfast included',
        weekdayPrice: 3480,
        weekendPrice: 3480,
        cancellationText: 'Non-refundable, pay now',
        isRefundable: false,
      },
      {
        id: 'room_only',
        code: 'room_only',
        name: 'Room only',
        weekdayPrice: 3654,
        weekendPrice: 3654,
        cancellationText: 'Non-refundable, pay now',
        isRefundable: false,
      },
    ],
  },
  {
    id: 'deluxe',
    slug: 'deluxe',
    name: 'Deluxe',
    roomTypeLabel: SITE_CONFIG.roomTypeCategoryLabel,
    sizeMetricLabel: '13 m²',
    sizeSqFtLabel: '140 ft²',
    sizeLabel: '13 m² / 140 ft²',
    bedType: '1 King Bed',
    roomCount: 1,
    bedCount: 1,
    bathroomCount: 1,
    sleeps: 2,
    inventory: 1,
    amenities: ['Wi-Fi (free)', 'Air conditioning', 'Parking available', 'Farm stay comfort'],
    basics: [
      '1 bedroom/studio',
      '1 bathroom with shower',
      'Wi-Fi (free)',
      'Air conditioning',
      'Parking available',
      'Max 2 adults',
    ],
    description:
      'Well-appointed Deluxe room (13 m² / 140 ft²) for 2 adults with modern shower bathroom, free Wi-Fi, air conditioning, and 24-hour front desk support.',
    images: ROOM_IMAGE_SETS.deluxe,
    ratePlans: [
      {
        id: 'breakfast',
        code: 'breakfast',
        name: 'Breakfast included',
        weekdayPrice: 3691,
        weekendPrice: 3691,
        cancellationText: 'Non-refundable, pay now',
        isRefundable: false,
      },
      {
        id: 'room_only',
        code: 'room_only',
        name: 'Room only',
        weekdayPrice: 3875,
        weekendPrice: 3875,
        cancellationText: 'Non-refundable, pay now',
        isRefundable: false,
      },
    ],
  },
  {
    id: 'club-king-bed',
    slug: 'club-king-bed',
    name: 'Club King Bed',
    roomTypeLabel: SITE_CONFIG.roomTypeCategoryLabel,
    sizeMetricLabel: '13 m²',
    sizeSqFtLabel: '140 ft²',
    sizeLabel: '13 m² / 140 ft²',
    bedType: '1 Club King Bed',
    roomCount: 1,
    bedCount: 1,
    bathroomCount: 1,
    sleeps: 2,
    inventory: 1,
    amenities: ['Wi-Fi (free)', 'Air conditioning', 'Parking available', 'Club King Bed'],
    basics: [
      '1 bedroom/studio',
      '1 bathroom with shower',
      'Wi-Fi (free)',
      'Air conditioning',
      'Parking available',
      'Max 2 adults',
    ],
    description:
      'Club King Bed room (13 m² / 140 ft²) crafted for couples, featuring 1 bedroom/studio, 1 shower bathroom, free Wi-Fi, air conditioning, and on-site car park.',
    images: ROOM_IMAGE_SETS['club-king-bed'],
    ratePlans: [
      {
        id: 'breakfast',
        code: 'breakfast',
        name: 'Breakfast included',
        weekdayPrice: 4007,
        weekendPrice: 4007,
        cancellationText: 'Non-refundable, pay now',
        isRefundable: false,
      },
      {
        id: 'room_only',
        code: 'room_only',
        name: 'Room only',
        weekdayPrice: 4208,
        weekendPrice: 4208,
        cancellationText: 'Non-refundable, pay now',
        isRefundable: false,
      },
    ],
  },
  {
    id: 'superior-mountain-view',
    slug: 'superior-mountain-view',
    name: 'Superior Mountain View',
    roomTypeLabel: SITE_CONFIG.roomTypeCategoryLabel,
    sizeMetricLabel: '12 to 13 m²',
    sizeSqFtLabel: '129 to 140 ft²',
    sizeLabel: '12 to 13 m² / 129 to 140 ft²',
    bedType: '1 King / Queen Bed',
    roomCount: 1,
    bedCount: 1,
    bathroomCount: 1,
    sleeps: 2,
    inventory: 1,
    amenities: ['Wi-Fi (free)', 'Air conditioning', 'Parking available', 'Mountain view'],
    basics: [
      '1 bedroom/studio',
      '1 bathroom with shower',
      'Wi-Fi (free)',
      'Air conditioning',
      'Parking available',
      'Max 2 adults',
    ],
    description:
      'Scenic Superior Mountain View farm stay room (12 to 13 m² / 129 to 140 ft²) overlooking the lush hills of Virijapara and Mankulam, with free Wi-Fi, AC, and shower bathroom.',
    images: ROOM_IMAGE_SETS['superior-mountain-view'],
    ratePlans: [
      {
        id: 'breakfast',
        code: 'breakfast',
        name: 'Breakfast included',
        weekdayPrice: 4007,
        weekendPrice: 4007,
        cancellationText: 'Non-refundable, pay now',
        isRefundable: false,
      },
      {
        id: 'room_only',
        code: 'room_only',
        name: 'Room only',
        weekdayPrice: 4208,
        weekendPrice: 4208,
        cancellationText: 'Non-refundable, pay now',
        isRefundable: false,
      },
    ],
  },
];

export const HIGH_GUESTHOUSE_PROPERTY: PropertyData = {
  slug: SITE_CONFIG.propertySlug,
  title: `${SITE_CONFIG.propertyName}, Mankulam, Munnar`,
  propertyName: SITE_CONFIG.propertyName,
  propertyTypeLabel: SITE_CONFIG.propertyTypeLabel,
  roomCategoryLabel: SITE_CONFIG.roomTypeCategoryLabel,
  location: SITE_CONFIG.locationLabel,
  address: SITE_CONFIG.address,
  altAddress: SITE_CONFIG.altAddress,
  googleMapsUrl: SITE_CONFIG.googleMapsUrl,
  latitude: SITE_CONFIG.latitude,
  longitude: SITE_CONFIG.longitude,
  email: SITE_CONFIG.email,
  bookingsPhone: SITE_CONFIG.bookingsPhone,
  otherPhone: SITE_CONFIG.otherContact,
  whatsapp: SITE_CONFIG.whatsapp,
  badge: 'Guest house',
  starRating: 4,
  rating: 9.0,
  reviewCount: 66,
  tagline: 'Scenic farm stay rooms amidst waterfalls and hills in Mankulam, Munnar',
  shortDescription:
    'Located in Virijapara, Mankulam (Bison Valley, Munnar), HIGH GUESTHOUSE offers 5 private air-conditioned farm stay room types with free Wi-Fi, 24-hour front desk, on-site dining, airport transfer support, and car parking.',
  longDescription:
    'Set along the verdant hills of Virijapara, Mankulam in Munnar, Idukki District, HIGH GUESTHOUSE welcomes travelers to a calm, locally hosted Kerala retreat close to Viripara Waterfall (7.8 km), Valara Waterfalls (11.9 km), and Cheeyappara Waterfalls (12.1 km). Every stay includes air conditioning, free in-room Wi-Fi, 1 bedroom/studio with an attached shower bathroom, and on-site parking. Our 24-hour front desk is available to help coordinate Cochin (COK) or Coimbatore (CJB) transfers, dining requests, and accessible stay arrangements.',
  images: PROPERTY_GALLERY_IMAGES,
  photoCountLabel: `${PROPERTY_GALLERY_IMAGES.length} photos`,
  highlights: [
    {
      title: 'Airport transfer',
      subtitle: `Additional charges may apply; to request contact the property (${SITE_CONFIG.bookingsPhone}).`,
      icon: 'airplane',
    },
    {
      title: 'Front desk [24-hour]',
      subtitle: '24-hour front desk check-in support and guest assistance.',
      icon: 'clock',
    },
    {
      title: 'Air conditioning',
      subtitle: 'Air conditioning included in every room type.',
      icon: 'snowflake',
    },
    {
      title: 'Nightclub',
      subtitle: 'On-site evening social & nightclub access for resident guests.',
      icon: 'martini',
    },
    {
      title: 'Smoking area',
      subtitle: 'Dedicated outdoor smoking area available on property grounds.',
      icon: 'cigarette',
    },
  ],
  facilities: [
    'Car park [on-site]',
    'Front desk [24-hour]',
    'Restaurants',
    'Airport transfer',
    'Pets allowed',
    'Nightclub',
    'Smoking area',
    'Facilities for disabled guests',
    'Air conditioning',
    'Free Wi-Fi in rooms',
  ],
  amenityGroups: [
    {
      groupTitle: 'Things to do and ways to relax',
      items: [
        {
          name: 'Nightclub',
          detail: 'On-site evening lounge & social space.',
          icon: 'martini',
        },
      ],
    },
    {
      groupTitle: 'Dining, drinking and snacking',
      items: [
        {
          name: 'Restaurants',
          detail: 'On-site dining; Breakfast included and Room only rate plans available.',
          icon: 'forkknife',
        },
      ],
    },
    {
      groupTitle: 'Services and conveniences',
      items: [
        {
          name: 'Facilities for disabled guests',
          detail: 'Designated accessible features; contact 9498497100 ahead for room assistance.',
          icon: 'wheelchair',
        },
        {
          name: 'Smoking area',
          detail: 'Designated outdoor smoking area.',
          icon: 'cigarette',
        },
      ],
    },
    {
      groupTitle: 'Access',
      items: [
        {
          name: 'Front desk [24-hour]',
          detail: 'Round-the-clock check-in from 12:00 PM until 11:00 PM and guest support.',
          icon: 'clock',
        },
        {
          name: 'Pets allowed',
          detail: 'Pets allowed at the property.',
          icon: 'pawprint',
        },
      ],
    },
    {
      groupTitle: 'Getting around',
      items: [
        {
          name: 'Airport transfer',
          detail: 'Additional charges may apply; to request contact the property.',
          icon: 'airplane',
        },
        {
          name: 'Car park [on-site]',
          detail: 'On-site parking available for guests.',
          icon: 'car',
        },
      ],
    },
    {
      groupTitle: 'Internet access',
      items: [
        {
          name: 'Free Wi-Fi',
          detail: 'Wi-Fi (free) available in all room types.',
          icon: 'wifi',
        },
      ],
    },
  ],
  closestLandmarks: [
    { name: 'Viripara Waterfall', distance: '7.8 km' },
    { name: 'Valara Waterfalls', distance: '11.9 km' },
    { name: 'Cheeyappara Waterfalls', distance: '12.1 km' },
    { name: 'Meridian Hospital', distance: '13.2 km' },
    { name: 'Kurians Hospital', distance: '13.3 km' },
  ],
  airports: [
    { name: 'Cochin International Airport (COK)', distance: '56.8 km' },
    { name: 'Coimbatore International Airport (CJB)', distance: '101.4 km' },
  ],
  publicTransport: [{ name: 'Town Bus Station', distance: '17.0 km' }],
  hospitals: [{ name: 'Meridian Hospital', distance: '13.2 km' }],
  distanceFootnote: 'Distances shown are straight-line distances on the map. Actual travel distances may vary.',
  roomTypes: HIGH_GUESTHOUSE_ROOMS,
  categoryScores: {
    cleanliness: 9.2,
    staff: 9.4,
    amenities: 8.8,
    condition: 9.1,
  },
};

export const TOP_ROOM_CARDS: TopRoomCardItem[] = HIGH_GUESTHOUSE_ROOMS.map((room) => {
  const lowestNightly = Math.min(...room.ratePlans.map((p) => p.weekdayPrice));
  return {
    slug: room.slug,
    roomId: room.id,
    detailHref: `/properties/${SITE_CONFIG.propertySlug}#room-${room.id}`,
    title: room.name,
    location: SITE_CONFIG.locationLabel,
    rooms: room.roomCount,
    beds: room.bedCount,
    bathrooms: room.bathroomCount,
    sleeps: room.sleeps,
    lowestNightlyPrice: lowestNightly,
    images: room.images,
  };
});

export function findPropertyBySlug(slug: string): PropertyData | undefined {
  if (slug === HIGH_GUESTHOUSE_PROPERTY.slug) return HIGH_GUESTHOUSE_PROPERTY;
  return undefined;
}
