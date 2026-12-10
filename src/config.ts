import { HERO_MEDIA } from './data/images';

export const IS_DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE !== 'false';
export const SHOW_DEMO_HINT = process.env.NEXT_PUBLIC_SHOW_DEMO_HINT !== 'false';

export const SITE_CONFIG = {
  demoMode: IS_DEMO_MODE,
  showDemoHint: SHOW_DEMO_HINT,
  brandName: 'HighLand By Trivora',
  hotelName: 'HighLand By Trivora',
  propertyName: 'HIGH GUESTHOUSE',
  propertySlug: 'high-guesthouse',
  propertyTypeLabel: 'Guest house',
  roomTypeCategoryLabel: 'Farm stay',
  shortTagline: 'Comfortable hill stays hosted locally in Mankulam, Munnar.',
  city: 'Munnar, Kerala',
  locationLabel: 'Mankulam, Munnar, Kerala',
  area: 'Virijapara, Mankulam',
  state: 'Kerala',
  country: 'India',
  placeOfSupply: 'Kerala',
  address: 'HIGH GUESTHOUSE, Virijapara, Mankulam, Munnar, Idukki Dt., Kerala 685565',
  altAddress: 'Bison Valley, Mankulum, Munnar, India, 685565',
  email: 'trivoraleisure@gmail.com',
  bookingsPhone: '9498497100',
  phone: '+91 94984 97100',
  phoneHref: 'tel:+919498497100',
  otherContact: '9003130080',
  otherContactHref: 'tel:+919003130080',
  whatsapp: '919498497100',
  whatsappHref: 'https://wa.me/919498497100',
  googleMapsUrl: 'https://maps.app.goo.gl/bbtSBhupfg1oyHja6?g_st=aw',
  latitude: null as number | null,
  longitude: null as number | null,
  supportHours: 'Front desk 24-hour • Check-in 12:00 PM – 11:00 PM',
  /**
   * GST Rule (checked 7 December 2026; confirm current rate with your CA before going live):
   * - Room rate per night up to ₹7,500: 5% GST (CGST 2.5% + SGST 2.5%)
   * - Room rate per night above ₹7,500: 18% GST (CGST 9% + SGST 9%)
   */
  gst: {
    sacCode: '996311',
    lowSlabMaxNightlyInr: 7500,
    lowRatePct: 5,
    highRatePct: 18,
  },
  gstPercent: 5,
  gstin: process.env.NEXT_PUBLIC_GSTIN || '32AABCH0000A1Z5 (Pending Update)',
  upiId: process.env.NEXT_PUBLIC_UPI_ID || (IS_DEMO_MODE ? 'highland@upi' : 'trivoraleisure@okicici'),
  upiIsDemo: IS_DEMO_MODE,
  upiPayeeName: 'HIGH GUESTHOUSE',
  holdMinutes: 30,
  payNowPercent: 100,
  weekendDealPercent: 0,
  showOriginalPrice: false,
  navbarTitleOnRight: false,
  heroMedia: HERO_MEDIA,
  destinationSuggestions: ['HIGH GUESTHOUSE, Mankulam', 'Virijapara, Munnar', 'Bison Valley, Munnar'],
} as const;

export const COMPANY_LINKS = [
  { label: 'Feedback', href: '/company/feedback' },
  { label: 'Contact us', href: '/company/contact' },
  { label: 'How to reach us', href: '/company/how-to-reach' },
  { label: 'Nearby places', href: '/company/nearby-places' },
] as const;
