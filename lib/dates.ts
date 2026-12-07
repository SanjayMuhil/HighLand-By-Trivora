const IST_TIMEZONE = 'Asia/Kolkata';

export function getKolkataTodayIso(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

export function parseIsoDateUtc(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function toIsoDateUtc(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function addDaysIso(iso: string, days: number): string {
  const d = parseIsoDateUtc(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return toIsoDateUtc(d);
}

export function diffNights(checkInIso: string, checkOutIso: string): number {
  const start = parseIsoDateUtc(checkInIso).getTime();
  const end = parseIsoDateUtc(checkOutIso).getTime();
  return Math.max(0, Math.round((end - start) / 86_400_000));
}

/**
 * Default search: today to today + 6 nights (Asia/Kolkata).
 */
export function getDefaultSearchDates(): { checkIn: string; checkOut: string } {
  const checkIn = getKolkataTodayIso();
  const checkOut = addDaysIso(checkIn, 6);
  return { checkIn, checkOut };
}

/**
 * Upcoming Friday to Sunday range (Asia/Kolkata).
 */
export function getUpcomingWeekendRange(): { checkIn: string; checkOut: string } {
  const todayIso = getKolkataTodayIso();
  const dow = parseIsoDateUtc(todayIso).getUTCDay();
  const daysToFriday = (5 - dow + 7) % 7;
  const checkIn = addDaysIso(todayIso, daysToFriday);
  const checkOut = addDaysIso(checkIn, 2);
  return { checkIn, checkOut };
}

export function formatShortDate(iso: string): string {
  const d = parseIsoDateUtc(iso);
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(d);
}

export function formatDateRangeLabel(checkInIso: string, checkOutIso: string): string {
  return `${formatShortDate(checkInIso)} - ${formatShortDate(checkOutIso)}`;
}

export function formatMemberSince(iso: string): string {
  const d = parseIsoDateUtc(iso);
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  })
    .format(d)
    .toUpperCase();
}

export function addMonths(year: number, monthIndex: number, delta: number): { year: number; monthIndex: number } {
  const total = year * 12 + monthIndex + delta;
  const newYear = Math.floor(total / 12);
  const newMonth = ((total % 12) + 12) % 12;
  return { year: newYear, monthIndex: newMonth };
}

export function getMonthLabel(year: number, monthIndex: number): string {
  const d = new Date(Date.UTC(year, monthIndex, 1));
  return new Intl.DateTimeFormat('en-IN', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(d);
}

export function getMonthDaysGrid(year: number, monthIndex: number): Array<string | null> {
  const firstDay = new Date(Date.UTC(year, monthIndex, 1));
  const startDow = firstDay.getUTCDay(); // 0=Sun..6=Sat
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();

  const cells: Array<string | null> = [];
  for (let i = 0; i < startDow; i += 1) cells.push(null);
  for (let day = 1; day <= daysInMonth; day += 1) {
    const mm = String(monthIndex + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    cells.push(`${year}-${mm}-${dd}`);
  }
  return cells;
}
