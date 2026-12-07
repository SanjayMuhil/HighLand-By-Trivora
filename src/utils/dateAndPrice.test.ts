import assert from 'node:assert/strict';
import test from 'node:test';
import {
  addDays,
  calculateGstQuote,
  defaultStay,
  diffNights,
  formatInr,
  getFinancialYearLabel,
  getGstRateForNightlyTariff,
  isPastDate,
  nightlyRate,
  ratingLabel,
  stayTotal,
  today,
  upcomingWeekend,
} from './dateAndPrice';

const sampleRoom = { weekdayPrice: 3131, weekendPrice: 3131 };

test('today() and defaultStay() compute 6-night default in Asia/Kolkata', () => {
  const ref = new Date('2026-12-04T20:00:00Z');
  assert.equal(today(ref), '2026-12-05');
  assert.deepEqual(defaultStay(ref), {
    checkIn: '2026-12-05',
    checkOut: '2026-12-11',
  });
});

test('Standard Garden View, breakfast plan, 2 nights matches exact GST & round-off spec', () => {
  // ₹3,131 x 2 = ₹6,262 taxable, 5% GST = ₹313.10 (CGST ₹156.55 + SGST ₹156.55), total ₹6,575.10 -> ₹6,575
  const q = calculateGstQuote({
    nightlyRateInr: 3131,
    weekendRateInr: 3131,
    checkInIso: '2026-12-10',
    checkOutIso: '2026-12-12',
    roomsCount: 1,
  });

  assert.equal(q.nights, 2);
  assert.equal(q.taxableValueInr, 6262);
  assert.equal(q.gstPercent, 5);
  assert.equal(q.cgstPercent, 2.5);
  assert.equal(q.sgstPercent, 2.5);
  assert.equal(q.cgstAmount, 156.55);
  assert.equal(q.sgstAmount, 156.55);
  assert.equal(q.gstAmount, 313.1);
  assert.equal(q.totalBeforeRoundOff, 6575.1);
  assert.equal(q.roundOffAmount, -0.1);
  assert.equal(q.grandTotalInr, 6575);
});

test('GST slab rule: 5% up to ₹7,500 per night and 18% above ₹7,500 per night', () => {
  assert.equal(getGstRateForNightlyTariff(3131), 5);
  assert.equal(getGstRateForNightlyTariff(7500), 5);
  assert.equal(getGstRateForNightlyTariff(7501), 18);

  const highSlab = calculateGstQuote({
    nightlyRateInr: 8000,
    checkInIso: '2026-12-10',
    checkOutIso: '2026-12-12',
  });
  assert.equal(highSlab.taxableValueInr, 16000);
  assert.equal(highSlab.gstPercent, 18);
  assert.equal(highSlab.cgstAmount, 1440);
  assert.equal(highSlab.sgstAmount, 1440);
  assert.equal(highSlab.grandTotalInr, 18880);
});

test('month-end, year-end, and leap-year nights count cleanly', () => {
  assert.equal(diffNights('2026-04-29', '2026-05-02'), 3);
  assert.equal(diffNights('2026-12-30', '2027-01-03'), 4);
  assert.equal(diffNights('2024-02-28', '2024-03-01'), 2);
  assert.equal(diffNights('2025-02-28', '2025-03-01'), 1);

  const thirtyNights = stayTotal(sampleRoom, '2026-12-01', addDays('2026-12-01', 30), 1);
  assert.equal(thirtyNights.nights, 30);
  assert.equal(thirtyNights.taxableSubtotal, 93930);
});

test('Financial year boundary flips cleanly on 1 April (Asia/Kolkata)', () => {
  assert.equal(getFinancialYearLabel(new Date('2026-03-31T18:00:00+05:30')), '2025-26');
  assert.equal(getFinancialYearLabel(new Date('2026-04-01T00:05:00+05:30')), '2026-27');
  assert.equal(getFinancialYearLabel(new Date('2027-03-31T23:59:00+05:30')), '2026-27');
  assert.equal(getFinancialYearLabel(new Date('2027-04-01T00:01:00+05:30')), '2027-28');
});

test('weekend crossing uses weekendPrice on Friday and Saturday nights only', () => {
  const diffRates = { weekdayPrice: 3131, weekendPrice: 3500 };
  assert.equal(nightlyRate(diffRates, '2026-12-03'), 3131); // Thu
  assert.equal(nightlyRate(diffRates, '2026-12-04'), 3500); // Fri
  assert.equal(nightlyRate(diffRates, '2026-12-05'), 3500); // Sat
  assert.equal(nightlyRate(diffRates, '2026-12-06'), 3131); // Sun
});

test('upcomingWeekend() handles weekday, Friday, Saturday, and Sunday correctly', () => {
  assert.deepEqual(upcomingWeekend('2026-12-02T12:00:00+05:30'), {
    checkIn: '2026-12-04',
    checkOut: '2026-12-06',
  });
  assert.deepEqual(upcomingWeekend('2026-12-04T12:00:00+05:30'), {
    checkIn: '2026-12-04',
    checkOut: '2026-12-06',
  });
  assert.deepEqual(upcomingWeekend('2026-12-05T12:00:00+05:30'), {
    checkIn: '2026-12-05',
    checkOut: '2026-12-06',
  });
  assert.deepEqual(upcomingWeekend('2026-12-06T12:00:00+05:30'), {
    checkIn: '2026-12-11',
    checkOut: '2026-12-13',
  });
});

test('past dates blocked & Indian formatting + ratingLabel thresholds', () => {
  assert.equal(isPastDate('2026-12-03', '2026-12-04'), true);
  assert.equal(isPastDate('2026-12-04', '2026-12-04'), false);

  assert.equal(formatInr(125000), '₹1,25,000');
  assert.equal(formatInr(3131, true), '₹3,131.00');

  assert.equal(ratingLabel(9.5), 'Exceptional');
  assert.equal(ratingLabel(9.0), 'Wonderful');
});
