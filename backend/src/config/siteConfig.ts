import { env } from './env';

export interface PropertySettingsPayload {
  brandName: string;
  propertyName: string;
  address: string;
  altAddress: string;
  email: string;
  bookingsPhone: string;
  otherPhone: string;
  whatsappNumber: string;
  googleMapsUrl: string;
  upiId: string;
  gstin: string;
  gstLowSlabMaxInr: number;
  gstLowPct: number;
  gstHighPct: number;
  holdMinutes: number;
  payNowPercent: number;
  weekendDealPercent: number;
  showOriginalPrice: boolean;
  notificationEmails: string[];
}

export const DEFAULT_PROPERTY_SETTINGS: PropertySettingsPayload = {
  brandName: 'HighLand By Trivora',
  propertyName: 'HIGH GUESTHOUSE',
  address: 'HIGH GUESTHOUSE, Virijapara, Mankulam, Munnar, Idukki Dt., Kerala 685565',
  altAddress: 'Bison Valley, Mankulum, Munnar, India, 685565',
  email: 'trivoraleisure@gmail.com',
  bookingsPhone: '9498497100',
  otherPhone: '9003130080',
  whatsappNumber: '919498497100',
  googleMapsUrl: 'https://maps.app.goo.gl/bbtSBhupfg1oyHja6?g_st=aw',
  upiId: env.UPI_ID,
  gstin: env.GSTIN,
  gstLowSlabMaxInr: env.GST_LOW_SLAB_MAX_INR,
  gstLowPct: env.GST_LOW_PCT,
  gstHighPct: env.GST_HIGH_PCT,
  holdMinutes: env.BOOKING_HOLD_MINUTES,
  payNowPercent: env.PAY_NOW_PERCENT,
  weekendDealPercent: env.WEEKEND_DEAL_PERCENT,
  showOriginalPrice: false,
  notificationEmails: ['trivoraleisure@gmail.com'],
};
