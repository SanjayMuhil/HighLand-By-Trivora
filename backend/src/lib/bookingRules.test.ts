import assert from 'node:assert/strict';
import test from 'node:test';
import { getRemainingUnitsForDates, releaseExpiredHolds } from './bookings';
import {
  formatInvoiceNumber,
  formatReceiptNumber,
  getFinancialYear,
  parseIsoDate,
} from './dates';
import { calculateServerStayPrice } from './pricing';
import { prisma } from './prisma';
import { requireAdmin, requireAuth } from '../middleware/auth';
import type { NextFunction, Request, Response } from 'express';

test('Server pricing matches exact GST 5% / 18%, CGST/SGST split, and round-off example', () => {
  const b = calculateServerStayPrice({
    weekdayPriceInr: 3131,
    weekendPriceInr: 3131,
    checkInIso: '2026-12-14',
    checkOutIso: '2026-12-16',
    roomsCount: 1,
  });

  assert.equal(b.nights, 2);
  assert.equal(b.taxablePaise, 626200);
  assert.equal(b.gstRatePct, 5);
  assert.equal(b.cgstPaise, 15655);
  assert.equal(b.sgstPaise, 15655);
  assert.equal(b.gstPaise, 31310);
  assert.equal(b.totalBeforeRoundPaise, 657510);
  assert.equal(b.roundOffPaise, -10);
  assert.equal(b.grandTotalInr, 6575);

  const bHigh = calculateServerStayPrice({
    weekdayPriceInr: 7600,
    weekendPriceInr: 7600,
    checkInIso: '2026-12-14',
    checkOutIso: '2026-12-15',
    roomsCount: 1,
  });
  assert.equal(bHigh.gstRatePct, 18);
  assert.equal(bHigh.cgstPaise, 68400);
  assert.equal(bHigh.sgstPaise, 68400);
  assert.equal(bHigh.grandTotalInr, 8968);
});

test('Financial year & sequential invoice/receipt formatting across April 1', () => {
  assert.equal(formatInvoiceNumber(getFinancialYear(new Date('2026-03-31T18:00:00Z')), 12), 'HGB/2025-26/0012');
  assert.equal(formatInvoiceNumber(getFinancialYear(new Date('2026-04-01T00:00:00+05:30')), 1), 'HGB/2026-27/0001');
  assert.equal(formatReceiptNumber(7), 'HGB-RCPT-0007');
});

test('Role protection: requireAuth & requireAdmin block guests and unauthenticated users', () => {
  function runMiddleware(
    mw: (req: Request, res: Response, next: NextFunction) => void,
    req: Partial<Request>
  ) {
    let statusCode = 200;
    let payload: unknown = null;
    let nextCalled = false;
    const res = {
      status(code: number) {
        statusCode = code;
        return this;
      },
      json(body: unknown) {
        payload = body;
        return this;
      },
    } as unknown as Response;

    mw(req as Request, res, () => {
      nextCalled = true;
    });
    return { statusCode, payload, nextCalled };
  }

  // Unauthenticated
  const unauth = runMiddleware(requireAuth, { cookies: {}, headers: {} });
  assert.equal(unauth.statusCode, 401);
  assert.equal(unauth.nextCalled, false);

  // Logged in as normal USER -> blocked from admin
  const userBlocked = runMiddleware(requireAdmin, {
    user: { userId: 'u1', email: 'guest@example.com', name: 'Guest', role: 'USER' },
  });
  assert.equal(userBlocked.statusCode, 403);
  assert.equal(userBlocked.nextCalled, false);

  // Logged in as ADMIN -> permitted
  const adminOk = runMiddleware(requireAdmin, {
    user: { userId: 'a1', email: 'trivoraleisure@gmail.com', name: 'Admin', role: 'ADMIN' },
  });
  assert.equal(adminOk.nextCalled, true);
});

test('Overlapping booking prevention & hold expiry against PostgreSQL', async () => {
  const room = await prisma.room.findFirst({ include: { ratePlans: true } });
  assert.ok(room, 'Seeded room required');
  const plan = room.ratePlans[0];
  assert.ok(plan);

  const checkInIso = '2027-07-10';
  const checkOutIso = '2027-07-12';
  const testCode1 = `HGB-TEST-${Date.now()}-1`;
  const testCode2 = `HGB-TEST-${Date.now()}-2`;

  try {
    // 1. Expired hold should be released by releaseExpiredHolds()
    await prisma.booking.create({
      data: {
        bookingCode: testCode1,
        propertyId: room.propertyId,
        roomId: room.id,
        ratePlanId: plan.id,
        checkInDate: parseIsoDate(checkInIso),
        checkOutDate: parseIsoDate(checkOutIso),
        nights: 2,
        roomsCount: 1,
        adults: 2,
        children: 0,
        guestName: 'Expired Hold Test',
        guestEmail: 'expired@test.in',
        guestPhone: '9000000001',
        nightlyRateInr: 3131,
        taxablePaise: 626200,
        gstRatePct: 5,
        cgstPaise: 15655,
        sgstPaise: 15655,
        gstPaise: 31310,
        roundOffPaise: -10,
        totalInr: 6575,
        payNowPercent: 100,
        amountDueNowInr: 6575,
        status: 'PENDING_PAYMENT',
        holdExpiresAt: new Date(Date.now() - 60_000),
      },
    });

    await releaseExpiredHolds();
    const expiredBooking = await prisma.booking.findUnique({ where: { bookingCode: testCode1 } });
    assert.equal(expiredBooking?.status, 'EXPIRED');

    // Dates should now show 1 available unit again
    const availAfterExpiry = await getRemainingUnitsForDates({
      roomId: room.id,
      inventory: room.inventory,
      checkInIso,
      checkOutIso,
    });
    assert.equal(availAfterExpiry.availableUnits, room.inventory);

    // 2. Active confirmed booking blocks the last room on overlapping dates
    await prisma.booking.create({
      data: {
        bookingCode: testCode2,
        propertyId: room.propertyId,
        roomId: room.id,
        ratePlanId: plan.id,
        checkInDate: parseIsoDate(checkInIso),
        checkOutDate: parseIsoDate(checkOutIso),
        nights: 2,
        roomsCount: room.inventory,
        adults: 2,
        children: 0,
        guestName: 'Overlap Guard Test',
        guestEmail: 'overlap@test.in',
        guestPhone: '9000000002',
        nightlyRateInr: 3131,
        taxablePaise: 626200,
        gstRatePct: 5,
        cgstPaise: 15655,
        sgstPaise: 15655,
        gstPaise: 31310,
        roundOffPaise: -10,
        totalInr: 6575,
        payNowPercent: 100,
        amountDueNowInr: 6575,
        status: 'CONFIRMED',
      },
    });

    // Overlapping range 2027-07-11 -> 2027-07-13 must show 0 available units
    const availOverlap = await getRemainingUnitsForDates({
      roomId: room.id,
      inventory: room.inventory,
      checkInIso: '2027-07-11',
      checkOutIso: '2027-07-13',
    });
    assert.equal(availOverlap.availableUnits, 0);
  } finally {
    await prisma.booking.deleteMany({
      where: { bookingCode: { in: [testCode1, testCode2] } },
    });
    await prisma.$disconnect();
  }
});
