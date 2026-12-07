import { SITE_CONFIG } from '../config';

export const PROPERTY_ACCESSIBILITY = {
  intro: `HIGH GUESTHOUSE provides facilities for disabled guests. If you have specific accessibility requests, contact bookings on ${SITE_CONFIG.bookingsPhone} or ${SITE_CONFIG.email} prior to arrival.`,
  commonAreas: [
    'Facilities for disabled guests available across key property access areas',
    'Car park [on-site] close to main entry',
    'Front desk [24-hour] on-ground assistance',
  ],
  rooms: [
    '1 bedroom/studio layout with attached bathroom and shower',
    'Air conditioning & free in-room Wi-Fi',
    'Dedicated ground-team assistance on request',
  ],
} as const;
