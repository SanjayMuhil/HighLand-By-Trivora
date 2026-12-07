import { SITE_CONFIG } from '../config';
import { calculateGstQuote, ratingLabel, upcomingWeekend } from '../utils/dateAndPrice';
import { HIGH_GUESTHOUSE_PROPERTY, HIGH_GUESTHOUSE_ROOMS } from './rooms';

export interface ComputedWeekendOffer {
  id: string;
  roomId: string;
  roomSlug: string;
  propertySlug: string;
  title: string;
  subtitle: string;
  location: string;
  rating: number;
  reviewCount: number;
  scoreLabel: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  nightlyPrice: number;
  originalNightlyPrice: number;
  discountPercent: number;
  totalWithTaxes: number;
  originalTotalWithTaxes: number;
  savingsInr: number;
  images: [string, string, string];
  ratePlanId: 'breakfast' | 'room_only';
  ratePlanName: string;
}

export function getComputedWeekendDeals(
  referenceDate?: Date,
  weekendDealPercent: number = SITE_CONFIG.weekendDealPercent
): ComputedWeekendOffer[] {
  const { checkIn, checkOut } = upcomingWeekend(referenceDate);
  const clampedPct = Math.max(0, Math.min(80, weekendDealPercent));

  return HIGH_GUESTHOUSE_ROOMS.map((room) => {
    const plan = room.ratePlans[0]; // Breakfast included lowest nightly rate
    const quote = calculateGstQuote({
      nightlyRateInr: plan.weekendPrice,
      checkInIso: checkIn,
      checkOutIso: checkOut,
      roomsCount: 1,
      discountPercent: clampedPct,
    });

    const originalQuote = calculateGstQuote({
      nightlyRateInr: plan.weekendPrice,
      checkInIso: checkIn,
      checkOutIso: checkOut,
      roomsCount: 1,
      discountPercent: 0,
    });

    const imgs: [string, string, string] = [
      room.images[0] || '/images/IMG_1504.JPG',
      room.images[1] || '/images/IMG_1504.JPG',
      room.images[2] || room.images[0] || '/images/IMG_1504.JPG',
    ];

    return {
      id: `weekend-${room.id}`,
      roomId: room.id,
      roomSlug: room.slug,
      propertySlug: SITE_CONFIG.propertySlug,
      title: `${room.name} — ${SITE_CONFIG.propertyName}`,
      subtitle: `${room.sizeLabel} • ${plan.name}`,
      location: SITE_CONFIG.locationLabel,
      rating: HIGH_GUESTHOUSE_PROPERTY.rating,
      reviewCount: HIGH_GUESTHOUSE_PROPERTY.reviewCount,
      scoreLabel: ratingLabel(HIGH_GUESTHOUSE_PROPERTY.rating),
      checkIn,
      checkOut,
      nights: quote.nights,
      nightlyPrice: quote.effectiveNightlyInr,
      originalNightlyPrice: plan.weekendPrice,
      discountPercent: clampedPct,
      totalWithTaxes: quote.grandTotalInr,
      originalTotalWithTaxes: originalQuote.grandTotalInr,
      savingsInr: Math.max(0, originalQuote.grandTotalInr - quote.grandTotalInr),
      images: imgs,
      ratePlanId: plan.id,
      ratePlanName: plan.name,
    };
  });
}
