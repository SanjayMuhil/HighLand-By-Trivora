import dayjs from 'dayjs';
import timezone from 'dayjs/plugin/timezone';
import utc from 'dayjs/plugin/utc';
import { SITE_CONFIG } from '../config';

dayjs.extend(utc);
dayjs.extend(timezone);

export const IST_TZ = 'Asia/Kolkata';

export function today(referenceDate?: Date | string): string {
  if (referenceDate) {
    return dayjs(referenceDate).tz(IST_TZ).format('YYYY-MM-DD');
  }
  return dayjs().tz(IST_TZ).format('YYYY-MM-DD');
}

export function defaultStay(referenceDate?: Date | string): {
  checkIn: string;
  checkOut: string;
} {
  const checkIn = today(referenceDate);
  const checkOut = dayjs.tz(checkIn, IST_TZ).add(6, 'day').format('YYYY-MM-DD');
  return { checkIn, checkOut };
}

export function upcomingWeekend(referenceDate?: Date | string): {
  checkIn: string;
  checkOut: string;
} {
  const base = dayjs.tz(today(referenceDate), IST_TZ);
  const dow = base.day(); // 0=Sun ... 5=Fri, 6=Sat

  if (dow === 5) {
    return {
      checkIn: base.format('YYYY-MM-DD'),
      checkOut: base.add(2, 'day').format('YYYY-MM-DD'),
    };
  }
  if (dow === 6) {
    return {
      checkIn: base.format('YYYY-MM-DD'),
      checkOut: base.add(1, 'day').format('YYYY-MM-DD'),
    };
  }
  if (dow === 0) {
    const nextFri = base.add(5, 'day');
    return {
      checkIn: nextFri.format('YYYY-MM-DD'),
      checkOut: nextFri.add(2, 'day').format('YYYY-MM-DD'),
    };
  }

  const daysToFriday = 5 - dow;
  const fri = base.add(daysToFriday, 'day');
  return {
    checkIn: fri.format('YYYY-MM-DD'),
    checkOut: fri.add(2, 'day').format('YYYY-MM-DD'),
  };
}

export interface RateComparableRoom {
  weekdayPrice: number;
  weekendPrice: number;
}

export function nightlyRate(room: RateComparableRoom, dateIso: string): number {
  const dow = dayjs.utc(dateIso).day();
  return dow === 5 || dow === 6 ? room.weekendPrice : room.weekdayPrice;
}

export function diffNights(checkInIso: string, checkOutIso: string): number {
  const start = dayjs.utc(checkInIso);
  const end = dayjs.utc(checkOutIso);
  return Math.max(0, end.diff(start, 'day'));
}

export function addDays(iso: string, days: number): string {
  return dayjs.utc(iso).add(days, 'day').format('YYYY-MM-DD');
}

export function isPastDate(iso: string, referenceToday?: string): boolean {
  const ref = referenceToday || today();
  return iso < ref;
}

const inrZero = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const inrTwo = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatInr(amount: number, showDecimals = false): string {
  return showDecimals ? inrTwo.format(amount) : inrZero.format(Math.round(amount));
}

export function formatInrExact(amount: number): string {
  return inrTwo.format(amount);
}

export function formatInrPerNight(amount: number): string {
  return `${inrTwo.format(amount)} / night`;
}

/**
 * Indian hotel GST rule (stored in SITE_CONFIG.gst):
 * - Room rate per night <= ₹7,500: 5% (CGST 2.5% + SGST 2.5%)
 * - Room rate per night > ₹7,500: 18% (CGST 9% + SGST 9%)
 */
export function getGstRateForNightlyTariff(
  nightlyTariffInr: number,
  config: { lowSlabMaxNightlyInr: number; lowRatePct: number; highRatePct: number } = SITE_CONFIG.gst
): number {
  return nightlyTariffInr <= config.lowSlabMaxNightlyInr ? config.lowRatePct : config.highRatePct;
}

export interface GstQuoteResult {
  nights: number;
  rooms: number;
  nightlyRateInr: number;
  effectiveNightlyInr: number;
  roomSubtotalInr: number;
  discountPercent: number;
  discountInr: number;
  taxableValueInr: number;
  gstPercent: number;
  cgstPercent: number;
  sgstPercent: number;
  cgstAmount: number;
  sgstAmount: number;
  gstAmount: number;
  totalBeforeRoundOff: number;
  roundOffAmount: number;
  grandTotalInr: number;
  payNowPercent: number;
  amountDueNowInr: number;
  formattedTaxable: string;
  formattedCgst: string;
  formattedSgst: string;
  formattedGst: string;
  formattedTotalBeforeRoundOff: string;
  formattedRoundOff: string;
  formattedGrandTotal: string;
  formattedNightly: string;
}

export function calculateGstQuote(params: {
  nightlyRateInr: number;
  weekendRateInr?: number;
  checkInIso: string;
  checkOutIso: string;
  roomsCount?: number;
  discountPercent?: number;
  payNowPercent?: number;
  gstConfig?: { lowSlabMaxNightlyInr: number; lowRatePct: number; highRatePct: number };
}): GstQuoteResult {
  const nights = diffNights(params.checkInIso, params.checkOutIso);
  if (nights <= 0) {
    throw new Error('Check-out date must be after check-in date.');
  }

  const rooms = Math.max(1, params.roomsCount ?? 1);
  const discountPercent = Math.max(0, Math.min(80, params.discountPercent ?? 0));
  const payNowPercent = Math.max(1, Math.min(100, params.payNowPercent ?? SITE_CONFIG.payNowPercent));
  const gstConf = params.gstConfig ?? SITE_CONFIG.gst;

  const weekendPrice = params.weekendRateInr ?? params.nightlyRateInr;
  let perRoomPaise = 0;
  for (let i = 0; i < nights; i += 1) {
    const nightIso = addDays(params.checkInIso, i);
    const rateInr = nightlyRate({ weekdayPrice: params.nightlyRateInr, weekendPrice }, nightIso);
    perRoomPaise += Math.round(rateInr * 100);
  }

  const subtotalPaise = perRoomPaise * rooms;
  const discountPaise = Math.round((subtotalPaise * discountPercent) / 100);
  const taxablePaise = subtotalPaise - discountPaise;
  const effectiveNightlyInr = Math.round(taxablePaise / (nights * rooms * 100));

  const gstPercent = getGstRateForNightlyTariff(effectiveNightlyInr, gstConf);
  const halfRatePct = gstPercent / 2;

  // Compute CGST and SGST in exact paise so CGST + SGST === GST without 1-paisa drift
  const cgstPaise = Math.round((taxablePaise * halfRatePct) / 100);
  const sgstPaise = Math.round((taxablePaise * halfRatePct) / 100);
  const gstPaise = cgstPaise + sgstPaise;
  const totalBeforeRoundPaise = taxablePaise + gstPaise;
  const grandTotalInr = Math.round(totalBeforeRoundPaise / 100);
  const roundOffPaise = grandTotalInr * 100 - totalBeforeRoundPaise;

  const amountDueNowInr = Math.round((grandTotalInr * payNowPercent) / 100);

  return {
    nights,
    rooms,
    nightlyRateInr: params.nightlyRateInr,
    effectiveNightlyInr,
    roomSubtotalInr: subtotalPaise / 100,
    discountPercent,
    discountInr: discountPaise / 100,
    taxableValueInr: taxablePaise / 100,
    gstPercent,
    cgstPercent: halfRatePct,
    sgstPercent: halfRatePct,
    cgstAmount: cgstPaise / 100,
    sgstAmount: sgstPaise / 100,
    gstAmount: gstPaise / 100,
    totalBeforeRoundOff: totalBeforeRoundPaise / 100,
    roundOffAmount: roundOffPaise / 100,
    grandTotalInr,
    payNowPercent,
    amountDueNowInr,
    formattedTaxable: formatInrExact(taxablePaise / 100),
    formattedCgst: formatInrExact(cgstPaise / 100),
    formattedSgst: formatInrExact(sgstPaise / 100),
    formattedGst: formatInrExact(gstPaise / 100),
    formattedTotalBeforeRoundOff: formatInrExact(totalBeforeRoundPaise / 100),
    formattedRoundOff:
      roundOffPaise === 0
        ? '₹0.00'
        : `${roundOffPaise > 0 ? '+' : '-'}${formatInrExact(Math.abs(roundOffPaise) / 100)}`,
    formattedGrandTotal: formatInr(grandTotalInr),
    formattedNightly: formatInrPerNight(effectiveNightlyInr),
  };
}

/**
 * Legacy-compatible helper retained for room card / weekend deal totals.
 */
export function stayTotal(
  room: RateComparableRoom,
  checkInIso: string,
  checkOutIso: string,
  roomsCount = 1,
  options?: { discountPercent?: number }
) {
  const quote = calculateGstQuote({
    nightlyRateInr: room.weekdayPrice,
    weekendRateInr: room.weekendPrice,
    checkInIso,
    checkOutIso,
    roomsCount,
    discountPercent: options?.discountPercent ?? 0,
  });
  return {
    nights: quote.nights,
    rooms: quote.rooms,
    roomSubtotal: quote.roomSubtotalInr,
    discountPercent: quote.discountPercent,
    discountAmount: quote.discountInr,
    taxableSubtotal: quote.taxableValueInr,
    gstPercent: quote.gstPercent,
    gstAmount: quote.gstAmount,
    total: quote.grandTotalInr,
    avgNightly: quote.effectiveNightlyInr,
    formattedTotal: quote.formattedGrandTotal,
    formattedNightly: quote.formattedNightly,
  };
}

export function ratingLabel(score: number): string {
  if (score >= 9.5) return 'Exceptional';
  if (score >= 9.0) return 'Wonderful';
  if (score >= 8.5) return 'Excellent';
  if (score >= 8.0) return 'Very good';
  if (score >= 7.0) return 'Good';
  return 'Pleasant';
}

export function formatShortDisplayDate(iso: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${iso}T00:00:00Z`));
}

export function formatMonthDay(iso: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${iso}T00:00:00Z`));
}

export function formatRangeDisplay(checkInIso: string, checkOutIso: string): string {
  return `${formatShortDisplayDate(checkInIso)} - ${formatShortDisplayDate(checkOutIso)}`;
}

export function formatMemberSinceDate(iso: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  })
    .format(new Date(`${iso}T00:00:00+05:30`))
    .toUpperCase();
}

export function addMonths(year: number, monthIndex: number, delta: number) {
  const total = year * 12 + monthIndex + delta;
  const newYear = Math.floor(total / 12);
  const newMonth = ((total % 12) + 12) % 12;
  return { year: newYear, monthIndex: newMonth };
}

export function getMonthLabel(year: number, monthIndex: number): string {
  return new Intl.DateTimeFormat('en-IN', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, monthIndex, 1)));
}

export function getMonthDaysGrid(year: number, monthIndex: number): Array<string | null> {
  const firstDay = new Date(Date.UTC(year, monthIndex, 1));
  const startDow = firstDay.getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();

  const cells: Array<string | null> = [];
  for (let i = 0; i < startDow; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) {
    const m = String(monthIndex + 1).padStart(2, '0');
    const dayStr = String(d).padStart(2, '0');
    cells.push(`${year}-${m}-${dayStr}`);
  }
  return cells;
}

export function getFinancialYearLabel(date: Date = new Date()): string {
  // India FY starts April 1 in IST
  const istStr = dayjs(date).tz(IST_TZ).format('YYYY-MM-DD');
  const [yStr, mStr] = istStr.split('-');
  const year = Number(yStr);
  const month = Number(mStr); // 1..12
  const startYear = month >= 4 ? year : year - 1;
  const endShort = String(startYear + 1).slice(-2);
  return `${startYear}-${endShort}`;
}

const WORDS_ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];
const WORDS_TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function twoDigitsToWords(n: number): string {
  if (n < 20) return WORDS_ONES[n];
  return `${WORDS_TENS[Math.floor(n / 10)]}${n % 10 ? ` ${WORDS_ONES[n % 10]}` : ''}`.trim();
}

function threeDigitsToWords(n: number): string {
  const h = Math.floor(n / 100);
  const rem = n % 100;
  return `${h ? `${WORDS_ONES[h]} Hundred` : ''}${h && rem ? ' ' : ''}${rem ? twoDigitsToWords(rem) : ''}`.trim();
}

export function amountInIndianWords(amount: number): string {
  const num = Math.max(0, Math.round(amount));
  if (num === 0) return 'Indian Rupees Zero Only';

  const crore = Math.floor(num / 10000000);
  const lakh = Math.floor((num % 10000000) / 100000);
  const thousand = Math.floor((num % 100000) / 1000);
  const rest = num % 1000;

  const parts: string[] = [];
  if (crore) parts.push(`${twoDigitsToWords(crore)} Crore`);
  if (lakh) parts.push(`${twoDigitsToWords(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigitsToWords(thousand)} Thousand`);
  if (rest) parts.push(threeDigitsToWords(rest));

  return `Indian Rupees ${parts.join(' ')} Only`;
}
