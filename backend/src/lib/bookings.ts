import crypto from 'crypto';
import { BookingStatus, Prisma } from '@prisma/client';
import { getKolkataDateString, parseIsoDate } from './dates';
import { prisma } from './prisma';

export const ACTIVE_OCCUPANCY_STATUSES: BookingStatus[] = [
  'PENDING_PAYMENT',
  'PAYMENT_SUBMITTED',
  'CONFIRMED',
  'CHECKED_IN',
];

/**
 * Automatically expires unpaid PENDING_PAYMENT holds whose holdExpiresAt has passed.
 */
export async function releaseExpiredHolds(
  tx: Prisma.TransactionClient | typeof prisma = prisma
): Promise<number> {
  const result = await tx.booking.updateMany({
    where: {
      status: 'PENDING_PAYMENT',
      holdExpiresAt: { lt: new Date() },
    },
    data: { status: 'EXPIRED' },
  });
  return result.count;
}

/**
 * Checks remaining availability for a room over [checkInIso, checkOutIso).
 * Note: Caller should acquire `SELECT id FROM rooms WHERE id = $1 FOR UPDATE` inside tx for concurrency safety.
 */
export async function getRemainingUnitsForDates(params: {
  roomId: string;
  inventory: number;
  checkInIso: string;
  checkOutIso: string;
  tx?: Prisma.TransactionClient | typeof prisma;
}): Promise<{ availableUnits: number; isBlocked: boolean }> {
  const db = params.tx ?? prisma;
  const checkIn = parseIsoDate(params.checkInIso);
  const checkOut = parseIsoDate(params.checkOutIso);

  // Blocked date range overlaps [checkIn, checkOut) if startDate < checkOut AND endDate >= checkIn
  const blocked = await db.roomBlock.findFirst({
    where: {
      roomId: params.roomId,
      startDate: { lt: checkOut },
      endDate: { gte: checkIn },
    },
    select: { id: true },
  });

  if (blocked) {
    return { availableUnits: 0, isBlocked: true };
  }

  const overlapping = await db.booking.aggregate({
    where: {
      roomId: params.roomId,
      status: { in: ACTIVE_OCCUPANCY_STATUSES },
      checkInDate: { lt: checkOut },
      checkOutDate: { gt: checkIn },
    },
    _sum: { roomsCount: true },
  });

  const used = overlapping._sum.roomsCount ?? 0;
  return {
    availableUnits: Math.max(0, params.inventory - used),
    isBlocked: false,
  };
}

/**
 * Generates booking ID in format HGB-YYMMDD-XXXX.
 */
export function generateBookingCode(date: Date = new Date()): string {
  const stamp = getKolkataDateString(date).replace(/-/g, '').slice(2); // YYMMDD
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase(); // 4 hex chars
  return `HGB-${stamp}-${suffix}`;
}
