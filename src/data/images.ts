// Auto-mapped strictly from /public/images/ — NO external image URLs or stock placeholders.
export const ALL_FOLDER_IMAGES = [
  '/images/IMG_1504.JPG',
  '/images/IMG_1008.jpg',
  '/images/IMG_1009.jpg',
  '/images/IMG_1010.jpg',
  '/images/IMG_1214.JPG',
  '/images/IMG_1249.JPG',
  '/images/IMG_1273.JPG',
  '/images/IMG_1276.JPG',
  '/images/IMG_1280.JPG',
  '/images/IMG_1286.JPG',
  '/images/IMG_1310.JPG',
  '/images/IMG_1312.JPG',
  '/images/IMG_1317.JPG',
  '/images/IMG_1324.JPG',
  '/images/IMG_1344.JPG',
  '/images/IMG_1355.JPG',
  '/images/IMG_1376.JPG',
  '/images/IMG_1387.JPG',
  '/images/IMG_1404.JPG',
  '/images/IMG_1417.JPG',
  '/images/IMG_1422.JPG',
  '/images/IMG_1433.JPG',
  '/images/IMG_1439.JPG',
  '/images/IMG_1442.JPG',
  '/images/IMG_1449.JPG',
  '/images/IMG_1466.JPG',
  '/images/IMG_1470.JPG',
  '/images/IMG_1473.JPG',
  '/images/IMG_1485.JPG',
  '/images/IMG_1486.JPG',
  '/images/IMG_1489.JPG',
  '/images/IMG_1494.JPG',
  '/images/IMG_1503.JPG',
  '/images/IMG_1506.JPG',
  '/images/IMG_1507.JPG',
  '/images/IMG_1509.JPG',
  '/images/IMG_1520.JPG',
  '/images/IMG_1524.JPG',
  '/images/IMG_1528.JPG',
  '/images/IMG_1555.JPG',
  '/images/IMG_1558.JPG',
  '/images/IMG_1563.JPG',
  '/images/IMG_1564.JPG',
] as const;

export const DEFAULT_FALLBACK_IMAGE = '/images/IMG_1504.JPG';

const VALID_IMAGE_SET = new Set<string>(ALL_FOLDER_IMAGES);

/**
 * Ensures every image path resolves strictly inside /public/images.
 */
export function safeFolderImage(src?: string | null, fallback = DEFAULT_FALLBACK_IMAGE): string {
  if (src && VALID_IMAGE_SET.has(src)) return src;
  return fallback;
}

export const HERO_MEDIA = {
  /** No .mp4/.webm video present in /public/images; crossfade slideshow starts on IMG_1504.JPG. */
  videoUrl: null as string | null,
  posterUrl: '/images/IMG_1504.JPG',
  posterAlt: 'HIGH GUESTHOUSE misty hills and property courtyard in Mankulam, Munnar',
  slideshow: [
    '/images/IMG_1504.JPG',
    '/images/IMG_1506.JPG',
    '/images/IMG_1509.JPG',
    '/images/IMG_1524.JPG',
    '/images/IMG_1555.JPG',
    '/images/IMG_1563.JPG',
  ],
} as const;

export const ROOM_IMAGE_SETS: Record<string, string[]> = {
  'standard-garden-view': [
    '/images/IMG_1008.jpg',
    '/images/IMG_1009.jpg',
    '/images/IMG_1010.jpg',
    '/images/IMG_1214.JPG',
    '/images/IMG_1249.JPG',
    '/images/IMG_1273.JPG',
  ],
  'superior-garden-view': [
    '/images/IMG_1276.JPG',
    '/images/IMG_1280.JPG',
    '/images/IMG_1286.JPG',
    '/images/IMG_1310.JPG',
    '/images/IMG_1312.JPG',
    '/images/IMG_1317.JPG',
  ],
  deluxe: [
    '/images/IMG_1324.JPG',
    '/images/IMG_1344.JPG',
    '/images/IMG_1355.JPG',
    '/images/IMG_1376.JPG',
    '/images/IMG_1387.JPG',
    '/images/IMG_1404.JPG',
  ],
  'club-king-bed': [
    '/images/IMG_1417.JPG',
    '/images/IMG_1422.JPG',
    '/images/IMG_1433.JPG',
    '/images/IMG_1439.JPG',
    '/images/IMG_1442.JPG',
    '/images/IMG_1449.JPG',
  ],
  'superior-mountain-view': [
    '/images/IMG_1466.JPG',
    '/images/IMG_1470.JPG',
    '/images/IMG_1473.JPG',
    '/images/IMG_1494.JPG',
    '/images/IMG_1503.JPG',
    '/images/IMG_1507.JPG',
  ],
};

export const PROPERTY_GALLERY_IMAGES: Array<{ url: string; alt: string; category: string }> = [
  { url: '/images/IMG_1504.JPG', alt: 'HIGH GUESTHOUSE exterior view, Munnar', category: 'Exterior' },
  { url: '/images/IMG_1008.jpg', alt: 'HIGH GUESTHOUSE Standard Garden View room, Munnar', category: 'Rooms' },
  { url: '/images/IMG_1276.JPG', alt: 'HIGH GUESTHOUSE Superior Garden View room, Munnar', category: 'Rooms' },
  { url: '/images/IMG_1324.JPG', alt: 'HIGH GUESTHOUSE Deluxe room interior, Munnar', category: 'Rooms' },
  { url: '/images/IMG_1417.JPG', alt: 'HIGH GUESTHOUSE Club King Bed room, Munnar', category: 'Rooms' },
  { url: '/images/IMG_1466.JPG', alt: 'HIGH GUESTHOUSE Superior Mountain View room, Munnar', category: 'Rooms' },
  { url: '/images/IMG_1506.JPG', alt: 'HIGH GUESTHOUSE hill surroundings, Mankulam', category: 'Exterior' },
  { url: '/images/IMG_1520.JPG', alt: 'HIGH GUESTHOUSE dining & restaurant area, Munnar', category: 'Dining' },
  { url: '/images/IMG_1528.JPG', alt: 'HIGH GUESTHOUSE mountain mist vista, Munnar', category: 'Views' },
  { url: '/images/IMG_1558.JPG', alt: 'HIGH GUESTHOUSE garden pathway, Munnar', category: 'Garden' },
  { url: '/images/IMG_1564.JPG', alt: 'HIGH GUESTHOUSE estate grounds, Mankulam', category: 'Exterior' },
  ...ALL_FOLDER_IMAGES.filter(
    (img) =>
      ![
        '/images/IMG_1504.JPG',
        '/images/IMG_1008.jpg',
        '/images/IMG_1276.JPG',
        '/images/IMG_1324.JPG',
        '/images/IMG_1417.JPG',
        '/images/IMG_1466.JPG',
        '/images/IMG_1506.JPG',
        '/images/IMG_1520.JPG',
        '/images/IMG_1528.JPG',
        '/images/IMG_1558.JPG',
        '/images/IMG_1564.JPG',
      ].includes(img)
  ).map((img, i) => ({
    url: img,
    alt: `HIGH GUESTHOUSE Munnar stay photo ${i + 12}`,
    category: i % 3 === 0 ? 'Rooms' : i % 3 === 1 ? 'Views' : 'Amenities',
  })),
];

export const SECTION_5_IMAGES = [
  {
    src: '/images/IMG_1555.JPG',
    alt: 'HIGH GUESTHOUSE tea hills and farm stay grounds in Mankulam, Munnar',
  },
  {
    src: '/images/IMG_1528.JPG',
    alt: 'HIGH GUESTHOUSE scenic mountain view and cottages in Munnar',
  },
] as const;

export const HOST_AVATAR_IMAGES = [
  '/images/IMG_1485.JPG',
  '/images/IMG_1486.JPG',
  '/images/IMG_1489.JPG',
] as const;

export const DETAILS_MODAL_PHOTO_CARDS = [
  { label: 'Exterior', count: 10, image: '/images/IMG_1504.JPG' },
  { label: 'Garden rooms', count: 12, image: '/images/IMG_1008.jpg' },
  { label: 'Mountain view', count: 11, image: '/images/IMG_1466.JPG' },
  { label: 'Dining & lounge', count: 10, image: '/images/IMG_1520.JPG' },
] as const;
