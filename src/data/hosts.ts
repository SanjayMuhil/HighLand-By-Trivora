import { SITE_CONFIG } from '../config';
import { HOST_AVATAR_IMAGES } from './images';

export interface SampleHost {
  id: string;
  name: string;
  avatar: string;
  memberSince: string;
  languages: string[];
  services: string[];
  phone: string;
  whatsapp: string;
  verified: boolean;
  listingCount: number;
}

export const SAMPLE_HOSTS: SampleHost[] = [
  {
    id: 'host-gokul',
    name: 'Trivora Bookings Desk',
    avatar: HOST_AVATAR_IMAGES[0],
    memberSince: '2024-09-04',
    languages: ['English', 'Malayalam', 'Tamil'],
    services: ['24-hour Front Desk', 'Airport transfers'],
    phone: `+91 ${SITE_CONFIG.bookingsPhone.slice(0, 5)} ${SITE_CONFIG.bookingsPhone.slice(5)}`,
    whatsapp: SITE_CONFIG.whatsapp,
    verified: true,
    listingCount: 5,
  },
  {
    id: 'host-priya',
    name: 'Mankulam Guest Care',
    avatar: HOST_AVATAR_IMAGES[1],
    memberSince: '2024-11-18',
    languages: ['English', 'Malayalam'],
    services: ['Breakfast service', 'Waterfall directions'],
    phone: `+91 ${SITE_CONFIG.bookingsPhone.slice(0, 5)} ${SITE_CONFIG.bookingsPhone.slice(5)}`,
    whatsapp: SITE_CONFIG.whatsapp,
    verified: true,
    listingCount: 5,
  },
  {
    id: 'host-arjun',
    name: 'HighLand Property Team',
    avatar: HOST_AVATAR_IMAGES[2],
    memberSince: '2025-02-10',
    languages: ['English', 'Malayalam', 'Hindi'],
    services: ['Group bookings (5+ rooms)', 'Airport transfer assistance'],
    phone: `+91 ${SITE_CONFIG.otherContact.slice(0, 5)} ${SITE_CONFIG.otherContact.slice(5)}`,
    whatsapp: SITE_CONFIG.whatsapp,
    verified: true,
    listingCount: 5,
  },
];
