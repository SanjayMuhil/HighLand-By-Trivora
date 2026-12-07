import { SITE_CONFIG } from '../config';

export interface HelpCategoryData {
  slug: string;
  name: string;
  description: string;
  icon: string;
}

export interface HelpArticleData {
  slug: string;
  categorySlug: string;
  title: string;
  summary: string;
  content: string;
  isPopular?: boolean;
}

export const SAMPLE_HELP_CATEGORIES: HelpCategoryData[] = [
  {
    slug: 'bookings',
    name: 'Bookings',
    description: 'Reserve rooms, manage dates, or cancel before check-in',
    icon: 'calendar',
  },
  {
    slug: 'refunds-charges',
    name: 'GST & Invoices',
    description: 'Understanding 5% / 18% GST, round-off, and downloadable tax invoices',
    icon: 'receipt',
  },
  {
    slug: 'stays',
    name: 'Stays & Check-in',
    description: 'Check-in 12:00 PM–11:00 PM, check-out 11:00 AM, ID proofs, and extra beds',
    icon: 'home',
  },
  {
    slug: 'payments',
    name: 'UPI Payments & UTR',
    description: 'Pay via UPI QR, Google Pay, PhonePe, Paytm, and upload payment proof',
    icon: 'credit-card',
  },
  {
    slug: 'account',
    name: 'Account & Dashboard',
    description: 'Sign in, view upcoming bookings, and update profile details',
    icon: 'user',
  },
  {
    slug: 'privacy',
    name: 'Privacy',
    description: 'How guest contact and payment screenshots are protected',
    icon: 'shield',
  },
  {
    slug: 'security',
    name: 'Security',
    description: 'Verified payments, receipts, and contacting HIGH GUESTHOUSE',
    icon: 'lock',
  },
  {
    slug: 'travel-alerts',
    name: 'Location & Directions',
    description: 'Virijapara, Mankulam directions, waterfalls, and airports',
    icon: 'alert-triangle',
  },
  {
    slug: 'member-rewards',
    name: 'Weekend Rates & Offers',
    description: 'Upcoming Friday–Sunday stays and member account benefits',
    icon: 'award',
  },
];

export const SAMPLE_HELP_ARTICLES: HelpArticleData[] = [
  {
    slug: 'cancel-a-booking',
    categorySlug: 'bookings',
    title: 'How to cancel a booking',
    summary: 'Request cancellation from My Bookings inside your dashboard before check-in.',
    isPopular: true,
    content: `Open Dashboard -> My Bookings after signing in, select your booking, and click Cancel request before check-in. Rate plans default to Non-refundable, pay now unless updated in property settings. For assistance, call ${SITE_CONFIG.bookingsPhone}.`,
  },
  {
    slug: 'change-dates-or-travelers',
    categorySlug: 'bookings',
    title: 'Group bookings & extra beds',
    summary: 'Guidance when booking more than 5 rooms or requesting an extra bed.',
    isPopular: true,
    content: `When booking more than 5 rooms, different policies and additional supplements may apply. Extra beds, if available, depend on the room chosen; please contact ${SITE_CONFIG.bookingsPhone} before arrival.`,
  },
  {
    slug: 'refund-timeline',
    categorySlug: 'refunds-charges',
    title: 'Credit notes & tax invoice rules',
    summary: 'How GST tax invoices and credit notes work after payment confirmation.',
    isPopular: true,
    content:
      'Once your UPI payment is confirmed by the property administrator, an immutable GST Tax Invoice (HGB/YYYY-YY/XXXX) and Payment Receipt PDF are issued. If an invoiced booking is cancelled later, a Credit Note is generated automatically.',
  },
  {
    slug: 'use-a-coupon',
    categorySlug: 'refunds-charges',
    title: 'Weekend offers for Friday–Sunday',
    summary: 'Check upcoming weekend room tariffs directly from the home page or /deals.',
    isPopular: true,
    content:
      'Visit /deals or Last-minute weekend deals on the home page to check upcoming Friday to Sunday rates across all 5 room types at HIGH GUESTHOUSE.',
  },
  {
    slug: 'gst-breakdown-explained',
    categorySlug: 'refunds-charges',
    title: 'Understanding 5% & 18% GST and round-off',
    summary: 'How Indian hotel room GST is calculated per room per night.',
    content:
      'GST is calculated on the room rate per night: up to ₹7,500 per room per night attracts 5% GST (CGST 2.5% + SGST 2.5%), and rates above ₹7,500 attract 18% GST (CGST 9% + SGST 9%). Any changes in government tax policy may result in revised taxes applicable at check-out.',
  },
  {
    slug: 'id-documents-needed',
    categorySlug: 'stays',
    title: 'ID documents required at check-in',
    summary: 'Government photo ID guidelines for adult guests.',
    isPopular: true,
    content:
      'All adult guests must carry an original Government-issued photo ID (Aadhaar Card, Passport, Driving Licence, or Voter ID) at check-in between 12:00 PM and 11:00 PM.',
  },
  {
    slug: 'add-breakfast-or-airport-pickup',
    categorySlug: 'stays',
    title: 'Breakfast Included vs Room Only & Airport Transfers',
    summary: 'Choose your preferred rate plan and request Cochin (COK) or Coimbatore (CJB) transfers.',
    content: `Every room offers both Breakfast included and Room only rate plans. Airport transfers are available at additional charges; contact ${SITE_CONFIG.bookingsPhone} or ${SITE_CONFIG.email} after booking to schedule pickup.`,
  },
  {
    slug: 'late-check-in-request',
    categorySlug: 'stays',
    title: 'Check-in & Check-out hours',
    summary: 'Check-in from 12:00 PM until 11:00 PM; Check-out until 11:00 AM.',
    content: `Our 24-hour front desk welcomes guests for check-in between 12:00 PM and 11:00 PM, with check-out until 11:00 AM. Call ${SITE_CONFIG.bookingsPhone} or WhatsApp +${SITE_CONFIG.whatsapp} with your arrival time.`,
  },
  {
    slug: 'payment-failed-help',
    categorySlug: 'payments',
    title: 'How UPI QR, UTR & screenshot verification work',
    summary: 'Upload your UPI payment proof (JPG, PNG, or WebP up to 5 MB) with UTR.',
    isPopular: true,
    content:
      'Pay using the UPI QR code or Google Pay / PhonePe / Paytm deep link during the 30-minute hold window, then upload your screenshot (max 5 MB) with the UPI Transaction ID (UTR). Status moves to PAYMENT_SUBMITTED and is confirmed promptly after admin verification.',
  },
  {
    slug: 'pay-at-hotel-policy',
    categorySlug: 'payments',
    title: 'If your payment proof is rejected',
    summary: 'How to re-upload a clearer screenshot or corrected UTR.',
    content:
      'If a payment screenshot cannot be verified, the rejection reason appears in your Dashboard -> My Bookings page and by email. You can immediately upload a fresh screenshot and UTR from that booking page.',
  },
  {
    slug: 'saved-rooms-and-wishlist',
    categorySlug: 'account',
    title: 'Saving rooms & comparing options',
    summary: 'Use the heart button on any of the 5 room cards.',
    content: 'Tap the heart button on any HIGH GUESTHOUSE room card to bookmark it in /saved for easy comparison.',
  },
  {
    slug: 'delete-my-account',
    categorySlug: 'account',
    title: 'Account updates & support requests',
    summary: 'Update your phone, address, GSTIN, or password from Dashboard -> Profile.',
    content: `You can edit your profile and change your password in Dashboard -> Profile, or email ${SITE_CONFIG.email} from your registered address for account closure.`,
  },
  {
    slug: 'privacy-and-local-data',
    categorySlug: 'privacy',
    title: 'How payment screenshots and guest details are stored',
    summary: 'Payment proofs are stored in private storage with short-lived signed access links.',
    content:
      'Payment screenshots are never exposed publicly and are accessible only to you and verified property administrators via short-lived signed URLs.',
  },
  {
    slug: 'session-cookies-explained',
    categorySlug: 'privacy',
    title: 'Essential authentication cookies',
    summary: 'HTTP-only session cookies keep your dashboard secure.',
    content:
      'Your sign-in session uses a secure HTTP-only cookie so account and booking endpoints stay protected on the server.',
  },
  {
    slug: 'report-a-problem',
    categorySlug: 'security',
    title: 'How to reach the 24-hour front desk',
    summary: 'Call 9498497100, 9003130080, or message WhatsApp anytime.',
    content: `For urgent stay help, contact bookings on ${SITE_CONFIG.bookingsPhone}, secondary desk on ${SITE_CONFIG.otherContact}, or WhatsApp +${SITE_CONFIG.whatsapp}.`,
  },
  {
    slug: 'verified-hosts-standard',
    categorySlug: 'security',
    title: 'Property facilities & guest accessibility',
    summary: 'Car park, 24-hour front desk, air conditioning, free Wi-Fi, and disabled guest facilities.',
    content:
      'HIGH GUESTHOUSE includes on-site car parking, 24-hour front desk, restaurants, airport transfer assistance, pets allowed, nightclub, smoking area, facilities for disabled guests, air conditioning, and free Wi-Fi in rooms.',
  },
  {
    slug: 'munnar-ghat-road-weather',
    categorySlug: 'travel-alerts',
    title: 'Reaching HIGH GUESTHOUSE, Virijapara, Mankulam',
    summary: 'Airports (COK 56.8 km, CJB 101.4 km), bus station (17.0 km), and waterfalls nearby.',
    content:
      'Address: HIGH GUESTHOUSE, Virijapara, Mankulam, Munnar, Idukki Dt., Kerala 685565 (Bison Valley, Mankulum). Nearby landmarks (straight-line): Viripara Waterfall 7.8 km, Valara Waterfalls 11.9 km, Cheeyappara Waterfalls 12.1 km, Meridian Hospital 13.2 km, Kurians Hospital 13.3 km.',
  },
  {
    slug: 'member-prices-benefits',
    categorySlug: 'member-rewards',
    title: 'Managing bookings & GST invoices in Dashboard',
    summary: 'All your bookings, UPI payment tracking, and PDF downloads in one place.',
    content:
      'Signed-in travelers automatically reach /dashboard where they can track upcoming stays, submit UTR/screenshots, download GST Tax Invoices & Receipts, and message the property.',
  },
];
