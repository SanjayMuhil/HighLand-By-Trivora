/**
 * HighLand By Trivora — Single Editable Site & Property Location Configuration
 *
 * Edit this file to update the default city/location (Munnar, Kerala),
 * contact numbers, GST rules, payment toggles, hero media, or header alignment.
 */

export const SITE_CONFIG = {
  brandName: 'HighLand By Trivora',
  shortTagline: 'Curated Hill Stays in Munnar, Kerala',
  /**
   * ONE-LINE LAYOUT TOGGLE:
   * Change to `true` to place the logo + title on the right end of the navbar.
   */
  navbarTitleOnRight: false,

  location: {
    city: 'Munnar',
    area: 'Anachal',
    state: 'Kerala',
    country: 'India',
    address: 'Tea Valley Estate Road, Anachal, Munnar, Idukki District, Kerala 685565',
    phone: '+91 4865 264 810',
    phoneHref: 'tel:+914865264810',
    whatsapp: '+919447123456',
    whatsappHref: 'https://wa.me/919447123456',
    email: 'reservations@highlandbytrivora.in',
    supportHours: 'Daily, 8:00 AM – 10:00 PM IST',
    latitude: 10.0326,
    longitude: 77.0432,
  },

  heroMedia: {
    // Free Pexels stock video of misty hills; replace with your own MP4 in /public/videos if preferred
    videoUrl: 'https://videos.pexels.com/video-files/3571264/3571264-uhd_2560_1440_30fps.mp4',
    posterUrl:
      'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1600&fm=webp&q=80',
    posterAlt: 'Misty tea hills and emerald valleys in Munnar, Kerala',
  },

  payments: {
    razorpayEnabled: process.env.NEXT_PUBLIC_ENABLE_RAZORPAY !== 'false',
    payAtHotelEnabled: process.env.NEXT_PUBLIC_ENABLE_PAY_AT_HOTEL !== 'false',
    razorpayKeyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || 'rzp_test_placeholder',
  },

  gst: {
    zeroMaxInr: 1000,
    twelveMaxInr: 7500,
    lowPct: 12,
    highPct: 18,
  },

  breakfastPickupAddonPerNightInr: 650,
  bookingHoldMinutes: 10,

  destinationSuggestions: [
    'Munnar, Kerala',
    'Anachal, Munnar',
    'Pallivasal, Munnar',
    'Chithirapuram, Munnar',
    'Devikulam, Munnar',
    'Pothamedu, Munnar',
  ],
} as const;
