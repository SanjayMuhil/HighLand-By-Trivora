import { SITE_CONFIG } from '../config';

export const PROPERTY_POLICIES = {
  checkIn: 'From 12:00 PM until 11:00 PM',
  checkOut: 'Until 11:00 AM',
  groupBookingPolicy:
    'When booking more than 5 rooms, different policies and additional supplements may apply.',
  specialCheckInInstructions: `Front desk is available 24 hours. For airport transfers (additional charges may apply) or arrival coordination, call ${SITE_CONFIG.bookingsPhone} or message WhatsApp +${SITE_CONFIG.whatsapp}.`,
  pets: 'Pets allowed on property grounds. Please inform the front desk prior to arrival.',
  childrenAndExtraBeds:
    'Extra beds, if available, depend on the room chosen; please ask the property.',
  taxAnnouncement:
    'Please note that any changes in tax structure due to government policies will result in revised taxes, which will be applicable to all reservations and will be charged additionally during check out.',
  paymentTypes: [
    'UPI QR & Direct UPI Apps (Google Pay, PhonePe, Paytm)',
    'Verified UTR + payment screenshot confirmation',
  ],
  youNeedToKnow: [
    'All rooms include 1 bedroom/studio, 1 bathroom with shower, free Wi-Fi, air conditioning, parking access, and accommodate up to 2 adults.',
    'Both Breakfast included and Room only plans default to Non-refundable, pay now unless modified by property administration.',
    'Valid Government-issued photo ID is required at check-in for all adult guests.',
  ],
  weShouldMention: [
    'Airport transfer is available at additional charges; to request contact 9498497100.',
    'Smoking is permitted only in the designated smoking area.',
    'GST applied on room rate per night: 5% (CGST 2.5% + SGST 2.5%) up to ₹7,500; 18% (CGST 9% + SGST 9%) above ₹7,500.',
  ],
  safetyFeatures: [
    'Front desk [24-hour] on duty',
    'On-site Restaurants & supervised guest parking',
    'Emergency access near Meridian Hospital (13.2 km) & Kurians Hospital (13.3 km)',
  ],
} as const;
