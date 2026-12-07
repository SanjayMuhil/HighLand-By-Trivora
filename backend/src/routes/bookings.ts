import { Router } from 'express';
import { z } from 'zod';
import { generateBookingCode, getRemainingUnitsForDates, releaseExpiredHolds } from '../lib/bookings';
import { diffNights, getKolkataDateString, parseIsoDate } from '../lib/dates';
import { notifyBookingEvent } from '../lib/notifications';
import { calculateServerStayPrice, formatInrFromPaise, formatInrWhole } from '../lib/pricing';
import { prisma } from '../lib/prisma';
import { getPropertySettings } from '../lib/settings';
import { createSignedProofQuery } from '../lib/storage';
import { requireAuth } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

const quoteSchema = z.object({
  roomId: z.string().min(1),
  ratePlanId: z.string().min(1),
  checkInDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  checkOutDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  roomsCount: z.coerce.number().int().min(1).max(6).default(1),
});

router.post('/quote', async (req, res, next) => {
  try {
    const data = quoteSchema.parse(req.body);
    const settings = await getPropertySettings();

    const ratePlan = await prisma.ratePlan.findFirst({
      where: {
        OR: [
          { id: data.ratePlanId, roomId: data.roomId },
          { code: data.ratePlanId, roomId: data.roomId },
          { id: data.ratePlanId, room: { slug: data.roomId } },
          { code: data.ratePlanId, room: { slug: data.roomId } },
        ],
      },
      include: { room: true },
    });
    if (!ratePlan) {
      throw new AppError(404, 'Selected room or rate plan was not found.');
    }

    const nights = diffNights(data.checkInDate, data.checkOutDate);
    if (nights < 1 || nights > 30) {
      throw new AppError(400, 'Stay duration must be between 1 and 30 nights.');
    }

    const quote = calculateServerStayPrice({
      weekdayPriceInr: ratePlan.weekdayPriceInr,
      weekendPriceInr: ratePlan.weekendPriceInr,
      checkInIso: data.checkInDate,
      checkOutIso: data.checkOutDate,
      roomsCount: data.roomsCount,
      discountPct: 0,
      payNowPercent: settings.payNowPercent,
      gstRule: {
        gstLowSlabMaxInr: settings.gstLowSlabMaxInr,
        gstLowPct: settings.gstLowPct,
        gstHighPct: settings.gstHighPct,
      },
    });

    await releaseExpiredHolds();
    const avail = await getRemainingUnitsForDates({
      roomId: ratePlan.roomId,
      inventory: ratePlan.room.inventory,
      checkInIso: data.checkInDate,
      checkOutIso: data.checkOutDate,
    });

    res.json({
      room: {
        id: ratePlan.room.id,
        slug: ratePlan.room.slug,
        name: ratePlan.room.name,
        sizeLabel: ratePlan.room.sizeLabel,
        maxSleeps: ratePlan.room.maxSleeps,
        inventory: ratePlan.room.inventory,
      },
      ratePlan: {
        id: ratePlan.id,
        code: ratePlan.code,
        name: ratePlan.name,
        cancellationPolicy: ratePlan.cancellationPolicy,
      },
      availability: avail,
      quote,
    });
  } catch (err) {
    next(err);
  }
});

const createBookingSchema = z.object({
  roomId: z.string().min(1),
  ratePlanId: z.string().min(1),
  checkInDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  checkOutDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  roomsCount: z.coerce.number().int().min(1).max(6).default(1),
  adults: z.coerce.number().int().min(1).max(12),
  children: z.coerce.number().int().min(0).max(8).default(0),
  guestName: z.string().trim().min(2).max(100),
  guestEmail: z.string().trim().email().toLowerCase(),
  guestPhone: z.string().trim().min(8).max(20),
  guestGstNumber: z.string().trim().max(20).optional().nullable(),
  specialRequests: z.string().trim().max(600).optional().nullable(),
});

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const data = createBookingSchema.parse(req.body);
    const settings = await getPropertySettings();

    const todayIso = getKolkataDateString();
    if (data.checkInDate < todayIso) {
      throw new AppError(400, 'Check-in date cannot be in the past.');
    }
    const nights = diffNights(data.checkInDate, data.checkOutDate);
    if (nights < 1 || nights > 30) {
      throw new AppError(400, 'Stay duration must be between 1 and 30 nights.');
    }

    const checkIn = parseIsoDate(data.checkInDate);
    const checkOut = parseIsoDate(data.checkOutDate);

    const ratePlan = await prisma.ratePlan.findFirst({
      where: {
        OR: [
          { id: data.ratePlanId, roomId: data.roomId },
          { code: data.ratePlanId, roomId: data.roomId },
          { code: data.ratePlanId, room: { slug: data.roomId } },
        ],
      },
      include: { room: { include: { property: true } } },
    });

    if (!ratePlan) {
      throw new AppError(404, 'Selected room or rate plan was not found.');
    }

    const totalGuests = data.adults + data.children;
    if (totalGuests > ratePlan.room.maxSleeps * data.roomsCount) {
      throw new AppError(
        400,
        `Selected room accommodates up to ${ratePlan.room.maxSleeps} guests per room.`
      );
    }

    const price = calculateServerStayPrice({
      weekdayPriceInr: ratePlan.weekdayPriceInr,
      weekendPriceInr: ratePlan.weekendPriceInr,
      checkInIso: data.checkInDate,
      checkOutIso: data.checkOutDate,
      roomsCount: data.roomsCount,
      discountPct: 0,
      payNowPercent: settings.payNowPercent,
      gstRule: {
        gstLowSlabMaxInr: settings.gstLowSlabMaxInr,
        gstLowPct: settings.gstLowPct,
        gstHighPct: settings.gstHighPct,
      },
    });

    const holdExpiresAt = new Date(Date.now() + settings.holdMinutes * 60 * 1000);
    const bookingCode = generateBookingCode();

    const created = await prisma.$transaction(async (tx) => {
      // Lock the room row so two concurrent checkouts cannot book the same last unit
      await tx.$queryRaw`SELECT id FROM rooms WHERE id = ${ratePlan.room.id} FOR UPDATE`;
      await releaseExpiredHolds(tx);

      const avail = await getRemainingUnitsForDates({
        roomId: ratePlan.room.id,
        inventory: ratePlan.room.inventory,
        checkInIso: data.checkInDate,
        checkOutIso: data.checkOutDate,
        tx,
      });

      if (avail.isBlocked) {
        throw new AppError(409, 'Selected dates are blocked by the property.', 'DATES_BLOCKED');
      }
      if (avail.availableUnits < data.roomsCount) {
        throw new AppError(
          409,
          avail.availableUnits === 0
            ? 'No rooms of this type are available for the selected dates.'
            : `Only ${avail.availableUnits} room(s) available for the selected dates.`,
          'NO_INVENTORY'
        );
      }

      const booking = await tx.booking.create({
        data: {
          bookingCode,
          userId: req.user!.userId,
          propertyId: ratePlan.room.propertyId,
          roomId: ratePlan.room.id,
          ratePlanId: ratePlan.id,
          checkInDate: checkIn,
          checkOutDate: checkOut,
          nights,
          roomsCount: data.roomsCount,
          adults: data.adults,
          children: data.children,
          guestName: data.guestName,
          guestEmail: data.guestEmail,
          guestPhone: data.guestPhone,
          guestGstNumber: data.guestGstNumber ? data.guestGstNumber.toUpperCase() : null,
          specialRequests: data.specialRequests || null,
          nightlyRateInr: price.averageNightlyInr,
          discountPct: price.discountPct,
          taxablePaise: price.taxablePaise,
          gstRatePct: price.gstRatePct,
          cgstPaise: price.cgstPaise,
          sgstPaise: price.sgstPaise,
          gstPaise: price.gstPaise,
          roundOffPaise: price.roundOffPaise,
          totalInr: price.grandTotalInr,
          payNowPercent: price.payNowPercent,
          amountDueNowInr: price.amountDueNowInr,
          status: 'PENDING_PAYMENT',
          holdExpiresAt,
        },
        include: {
          room: true,
          ratePlan: true,
        },
      });

      await tx.payment.create({
        data: {
          bookingId: booking.id,
          amountInr: price.amountDueNowInr,
          method: 'UPI',
          upiId: settings.upiId,
          status: 'PENDING',
        },
      });

      await tx.auditLog.create({
        data: {
          userId: req.user!.userId,
          action: 'BOOKING_HOLD_CREATED',
          entityType: 'booking',
          entityId: booking.id,
          metadata: { bookingCode, totalInr: price.grandTotalInr },
          ipAddress: req.ip,
        },
      });

      return booking;
    });

    await notifyBookingEvent({
      bookingId: created.id,
      userId: req.user!.userId,
      guestEmail: created.guestEmail,
      guestName: created.guestName,
      bookingCode: created.bookingCode,
      event: 'PENDING_PAYMENT',
      subject: `Booking hold created: ${created.bookingCode} — ${ratePlan.room.name}`,
      summaryText: [
        `Status: PENDING_PAYMENT (hold valid for ${settings.holdMinutes} minutes)`,
        `Room: ${ratePlan.room.name} (${ratePlan.name})`,
        `Dates: ${data.checkInDate} to ${data.checkOutDate} (${nights} nights)`,
        `Taxable: ${formatInrFromPaise(price.taxablePaise)} | GST (${price.gstRatePct}%): ${formatInrFromPaise(price.gstPaise)} | Total: ${formatInrWhole(price.grandTotalInr)}`,
        `Amount Due Now (UPI ${settings.upiId}): ${formatInrWhole(price.amountDueNowInr)}`,
      ].join('\n'),
    });

    res.status(201).json({ booking: created, upiId: settings.upiId });
  } catch (err) {
    next(err);
  }
});

router.get('/my', requireAuth, async (req, res, next) => {
  try {
    await releaseExpiredHolds();
    const bookings = await prisma.booking.findMany({
      where: { userId: req.user!.userId },
      orderBy: { createdAt: 'desc' },
      include: {
        room: { include: { images: { orderBy: { sortOrder: 'asc' }, take: 1 } } },
        ratePlan: true,
        payments: { orderBy: { createdAt: 'desc' } },
        invoice: true,
        receipt: true,
        creditNote: true,
      },
    });

    const formatted = bookings.map((b) => ({
      ...b,
      checkInDate: b.checkInDate.toISOString().slice(0, 10),
      checkOutDate: b.checkOutDate.toISOString().slice(0, 10),
      payments: b.payments.map((p) => ({
        ...p,
        screenshotSignedUrl: p.screenshotPath
          ? `/api/payments/proof/${p.id}?${createSignedProofQuery(p.id)}`
          : null,
      })),
    }));

    res.json({ bookings: formatted });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    await releaseExpiredHolds();
    const bookingId = String(req.params.id);
    const booking = await prisma.booking.findFirst({
      where: {
        OR: [{ id: bookingId }, { bookingCode: bookingId }],
      },
      include: {
        property: true,
        room: { include: { images: { orderBy: { sortOrder: 'asc' } } } },
        ratePlan: true,
        payments: { orderBy: { createdAt: 'desc' } },
        invoice: true,
        receipt: true,
        creditNote: true,
      },
    });

    if (!booking) throw new AppError(404, 'Booking not found.');
    if (booking.userId !== req.user!.userId && req.user!.role !== 'ADMIN') {
      throw new AppError(403, 'You do not have permission to view this booking.');
    }

    const settings = await getPropertySettings();

    res.json({
      booking: {
        ...booking,
        checkInDate: booking.checkInDate.toISOString().slice(0, 10),
        checkOutDate: booking.checkOutDate.toISOString().slice(0, 10),
        payments: booking.payments.map((p) => ({
          ...p,
          screenshotSignedUrl: p.screenshotPath
            ? `/api/payments/proof/${p.id}?${createSignedProofQuery(p.id)}`
            : null,
        })),
      },
      paymentConfig: {
        upiId: settings.upiId,
        payeeName: settings.propertyName,
        bookingsPhone: settings.bookingsPhone,
        whatsappNumber: settings.whatsappNumber,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/cancel', requireAuth, async (req, res, next) => {
  try {
    const bookingId = String(req.params.id);
    const reason = z
      .object({ reason: z.string().trim().max(300).optional() })
      .parse(req.body ?? {}).reason;

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { invoice: true },
    });
    if (!booking) throw new AppError(404, 'Booking not found.');
    if (booking.userId !== req.user!.userId && req.user!.role !== 'ADMIN') {
      throw new AppError(403, 'Not authorized to cancel this booking.');
    }
    if (['CANCELLED', 'EXPIRED', 'CHECKED_IN', 'COMPLETED'].includes(booking.status)) {
      throw new AppError(400, `Cannot cancel a booking with status ${booking.status}.`);
    }

    const todayIso = getKolkataDateString();
    if (req.user!.role !== 'ADMIN' && booking.checkInDate.toISOString().slice(0, 10) <= todayIso) {
      throw new AppError(400, 'Online cancellation is unavailable on or after check-in date. Please call 9498497100.');
    }

    const updated = await prisma.$transaction(async (tx) => {
      const b = await tx.booking.update({
        where: { id: booking.id },
        data: { status: 'CANCELLED' },
      });

      if (booking.invoice) {
        const existingCn = await tx.creditNote.findUnique({ where: { bookingId: booking.id } });
        if (!existingCn) {
          const seqAgg = await tx.creditNote.aggregate({ _max: { seqNumber: true } });
          const nextSeq = (seqAgg._max.seqNumber ?? 0) + 1;
          await tx.creditNote.create({
            data: {
              creditNoteNumber: `HGB-CN-${String(nextSeq).padStart(4, '0')}`,
              seqNumber: nextSeq,
              invoiceId: booking.invoice.id,
              bookingId: booking.id,
              amountInr: booking.invoice.grandTotalInr,
              reason: reason || 'Cancelled after invoice generation',
            },
          });
        }
      }

      await tx.auditLog.create({
        data: {
          userId: req.user!.userId,
          action: 'BOOKING_CANCELLED',
          entityType: 'booking',
          entityId: booking.id,
          metadata: { reason: reason || 'User requested cancellation' },
          ipAddress: req.ip,
        },
      });

      return b;
    });

    await notifyBookingEvent({
      bookingId: booking.id,
      userId: booking.userId,
      guestEmail: booking.guestEmail,
      guestName: booking.guestName,
      bookingCode: booking.bookingCode,
      event: 'CANCELLED',
      subject: `Booking Cancelled: ${booking.bookingCode}`,
      summaryText: `Your booking ${booking.bookingCode} has been marked CANCELLED.${booking.invoice ? ' A Credit Note has been issued against your GST invoice.' : ''}`,
    });

    res.json({ booking: updated });
  } catch (err) {
    next(err);
  }
});

export default router;
