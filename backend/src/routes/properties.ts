import { Router } from 'express';
import { getRemainingUnitsForDates, releaseExpiredHolds } from '../lib/bookings';
import { diffNights, getKolkataDateString } from '../lib/dates';
import { calculateServerStayPrice } from '../lib/pricing';
import { prisma } from '../lib/prisma';
import { getPropertySettings } from '../lib/settings';
import { AppError } from '../middleware/errorHandler';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    const properties = await prisma.property.findMany({
      include: {
        images: { orderBy: { sortOrder: 'asc' } },
        rooms: {
          orderBy: { sortOrder: 'asc' },
          include: {
            images: { orderBy: { sortOrder: 'asc' } },
            ratePlans: { orderBy: { sortOrder: 'asc' } },
          },
        },
      },
    });
    res.json({ items: properties });
  } catch (err) {
    next(err);
  }
});

router.get('/:slug', async (req, res, next) => {
  try {
    const slug = String(req.params.slug);
    const property = await prisma.property.findUnique({
      where: { slug },
      include: {
        images: { orderBy: { sortOrder: 'asc' } },
        rooms: {
          orderBy: { sortOrder: 'asc' },
          include: {
            images: { orderBy: { sortOrder: 'asc' } },
            ratePlans: { orderBy: { sortOrder: 'asc' } },
          },
        },
      },
    });

    if (!property) {
      throw new AppError(404, 'Property not found.');
    }

    await releaseExpiredHolds();
    const settings = await getPropertySettings();

    const checkIn =
      typeof req.query.checkIn === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.checkIn)
        ? req.query.checkIn
        : getKolkataDateString();
    const defaultCoDate = new Date(Date.now() + 6 * 86_400_000).toISOString().slice(0, 10);
    const checkOut =
      typeof req.query.checkOut === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(req.query.checkOut) &&
      req.query.checkOut > checkIn
        ? req.query.checkOut
        : defaultCoDate;

    const nights = Math.max(1, diffNights(checkIn, checkOut));

    const roomsWithAvailability = await Promise.all(
      property.rooms.map(async (room) => {
        const avail = await getRemainingUnitsForDates({
          roomId: room.id,
          inventory: room.inventory,
          checkInIso: checkIn,
          checkOutIso: checkOut,
        });

        const plans = room.ratePlans.map((plan) => ({
          ...plan,
          quote: calculateServerStayPrice({
            weekdayPriceInr: plan.weekdayPriceInr,
            weekendPriceInr: plan.weekendPriceInr,
            checkInIso: checkIn,
            checkOutIso: checkOut,
            roomsCount: 1,
            payNowPercent: settings.payNowPercent,
            gstRule: {
              gstLowSlabMaxInr: settings.gstLowSlabMaxInr,
              gstLowPct: settings.gstLowPct,
              gstHighPct: settings.gstHighPct,
            },
          }),
        }));

        return {
          ...room,
          availableUnits: avail.availableUnits,
          isBlocked: avail.isBlocked,
          ratePlans: plans,
        };
      })
    );

    res.json({
      property,
      rooms: roomsWithAvailability,
      queryDates: { checkIn, checkOut, nights },
      settings: {
        showOriginalPrice: settings.showOriginalPrice,
        weekendDealPercent: settings.weekendDealPercent,
        payNowPercent: settings.payNowPercent,
        upiId: settings.upiId,
        gstLowSlabMaxInr: settings.gstLowSlabMaxInr,
        gstLowPct: settings.gstLowPct,
        gstHighPct: settings.gstHighPct,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
