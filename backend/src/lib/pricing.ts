import { enumerateStayNights, isWeekendNight } from './dates';

export interface GstSettingsRule {
  gstLowSlabMaxInr: number;
  gstLowPct: number;
  gstHighPct: number;
}

export interface ServerPriceBreakdown {
  nights: number;
  roomsCount: number;
  averageNightlyInr: number;
  roomSubtotalPaise: number;
  discountPct: number;
  discountPaise: number;
  taxablePaise: number;
  gstRatePct: number;
  cgstRateBps: number;
  sgstRateBps: number;
  cgstPaise: number;
  sgstPaise: number;
  gstPaise: number;
  totalBeforeRoundPaise: number;
  roundOffPaise: number;
  grandTotalInr: number;
  payNowPercent: number;
  amountDueNowInr: number;
}

export function getGstRatePctForNightlyRate(
  nightlyRateInr: number,
  rule: GstSettingsRule = { gstLowSlabMaxInr: 7500, gstLowPct: 5, gstHighPct: 18 }
): number {
  return nightlyRateInr <= rule.gstLowSlabMaxInr ? rule.gstLowPct : rule.gstHighPct;
}

export function calculateServerStayPrice(params: {
  weekdayPriceInr: number;
  weekendPriceInr: number;
  checkInIso: string;
  checkOutIso: string;
  roomsCount: number;
  discountPct?: number;
  payNowPercent?: number;
  gstRule?: GstSettingsRule;
}): ServerPriceBreakdown {
  const nightsList = enumerateStayNights(params.checkInIso, params.checkOutIso);
  if (nightsList.length === 0) {
    throw new Error('Check-out date must be after check-in date.');
  }

  const roomsCount = Math.max(1, params.roomsCount);
  const discountPct = Math.max(0, Math.min(80, params.discountPct ?? 0));
  const payNowPercent = Math.max(1, Math.min(100, params.payNowPercent ?? 100));
  const gstRule = params.gstRule ?? { gstLowSlabMaxInr: 7500, gstLowPct: 5, gstHighPct: 18 };

  let singleRoomPaise = 0;
  for (const iso of nightsList) {
    const rate = isWeekendNight(iso) ? params.weekendPriceInr : params.weekdayPriceInr;
    singleRoomPaise += Math.round(rate * 100);
  }

  const roomSubtotalPaise = singleRoomPaise * roomsCount;
  const discountPaise = Math.round((roomSubtotalPaise * discountPct) / 100);
  const taxablePaise = roomSubtotalPaise - discountPaise;
  const averageNightlyInr = Math.round(taxablePaise / (nightsList.length * roomsCount * 100));

  const gstRatePct = getGstRatePctForNightlyRate(averageNightlyInr, gstRule);
  // e.g. 5% -> 250 bps each (2.5%), 18% -> 900 bps each (9%)
  const cgstRateBps = Math.round((gstRatePct * 100) / 2);
  const sgstRateBps = Math.round((gstRatePct * 100) / 2);

  const cgstPaise = Math.round((taxablePaise * cgstRateBps) / 10000);
  const sgstPaise = Math.round((taxablePaise * sgstRateBps) / 10000);
  const gstPaise = cgstPaise + sgstPaise;
  const totalBeforeRoundPaise = taxablePaise + gstPaise;
  const grandTotalInr = Math.round(totalBeforeRoundPaise / 100);
  const roundOffPaise = grandTotalInr * 100 - totalBeforeRoundPaise;
  const amountDueNowInr = Math.round((grandTotalInr * payNowPercent) / 100);

  return {
    nights: nightsList.length,
    roomsCount,
    averageNightlyInr,
    roomSubtotalPaise,
    discountPct,
    discountPaise,
    taxablePaise,
    gstRatePct,
    cgstRateBps,
    sgstRateBps,
    cgstPaise,
    sgstPaise,
    gstPaise,
    totalBeforeRoundPaise,
    roundOffPaise,
    grandTotalInr,
    payNowPercent,
    amountDueNowInr,
  };
}

export function formatInrFromPaise(paise: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(paise / 100);
}

export function formatInrWhole(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
  'Seventeen', 'Eighteen', 'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function twoDigitWords(n: number): string {
  if (n < 20) return ONES[n];
  return `${TENS[Math.floor(n / 10)]}${n % 10 ? ` ${ONES[n % 10]}` : ''}`.trim();
}

function threeDigitWords(n: number): string {
  const h = Math.floor(n / 100);
  const rem = n % 100;
  return `${h ? `${ONES[h]} Hundred` : ''}${h && rem ? ' ' : ''}${rem ? twoDigitWords(rem) : ''}`.trim();
}

export function amountInIndianWords(amount: number): string {
  const num = Math.max(0, Math.round(amount));
  if (num === 0) return 'Indian Rupees Zero Only';

  const crore = Math.floor(num / 10000000);
  const lakh = Math.floor((num % 10000000) / 100000);
  const thousand = Math.floor((num % 100000) / 1000);
  const rest = num % 1000;

  const parts: string[] = [];
  if (crore) parts.push(`${twoDigitWords(crore)} Crore`);
  if (lakh) parts.push(`${twoDigitWords(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigitWords(thousand)} Thousand`);
  if (rest) parts.push(threeDigitWords(rest));

  return `Indian Rupees ${parts.join(' ')} Only`;
}
