const IST_TIMEZONE = 'Asia/Kolkata';

export function getKolkataDateString(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

export function parseIsoDate(iso: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) {
    throw new Error(`Invalid ISO date string: ${iso}`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const d = new Date(Date.UTC(year, month - 1, day));
  if (
    d.getUTCFullYear() !== year ||
    d.getUTCMonth() !== month - 1 ||
    d.getUTCDate() !== day
  ) {
    throw new Error(`Calendar date out of range: ${iso}`);
  }
  return d;
}

export function addDaysIso(iso: string, days: number): string {
  const d = parseIsoDate(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function diffNights(checkInIso: string, checkOutIso: string): number {
  const start = parseIsoDate(checkInIso).getTime();
  const end = parseIsoDate(checkOutIso).getTime();
  return Math.round((end - start) / 86_400_000);
}

export function isWeekendNight(iso: string): boolean {
  const day = parseIsoDate(iso).getUTCDay();
  return day === 5 || day === 6;
}

export function enumerateStayNights(checkInIso: string, checkOutIso: string): string[] {
  const nights = diffNights(checkInIso, checkOutIso);
  if (nights <= 0) return [];
  const result: string[] = [];
  for (let i = 0; i < nights; i += 1) {
    result.push(addDaysIso(checkInIso, i));
  }
  return result;
}

export function getUpcomingWeekendRange(now: Date = new Date()): {
  checkIn: string;
  checkOut: string;
} {
  const todayIso = getKolkataDateString(now);
  const dow = parseIsoDate(todayIso).getUTCDay();
  if (dow === 5) {
    return { checkIn: todayIso, checkOut: addDaysIso(todayIso, 2) };
  }
  if (dow === 6) {
    return { checkIn: todayIso, checkOut: addDaysIso(todayIso, 1) };
  }
  const daysToFriday = dow === 0 ? 5 : 5 - dow;
  const checkIn = addDaysIso(todayIso, daysToFriday);
  return { checkIn, checkOut: addDaysIso(checkIn, 2) };
}

/**
 * Indian Financial Year label starting on 1 April (Asia/Kolkata).
 * e.g. 2026-03-31 -> "2025-26", 2026-04-01 -> "2026-27"
 */
export function getFinancialYear(date: Date = new Date()): string {
  const iso = getKolkataDateString(date);
  const [yStr, mStr] = iso.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const fyStart = month >= 4 ? year : year - 1;
  const fyEndShort = String(fyStart + 1).slice(-2);
  return `${fyStart}-${fyEndShort}`;
}

export function formatInvoiceNumber(financialYear: string, seq: number): string {
  return `HGB/${financialYear}/${String(seq).padStart(4, '0')}`;
}

export function formatReceiptNumber(seq: number): string {
  return `HGB-RCPT-${String(seq).padStart(4, '0')}`;
}

export function formatCreditNoteNumber(seq: number): string {
  return `HGB-CN-${String(seq).padStart(4, '0')}`;
}
