import { BookingStatus } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { releaseExpiredHolds } from '../lib/bookings';
import {
  formatCreditNoteNumber,
  formatInvoiceNumber,
  formatReceiptNumber,
  getFinancialYear,
  getKolkataDateString,
  parseIsoDate,
} from '../lib/dates';
import { notifyBookingEvent } from '../lib/notifications';
import {
  generatePaymentReceiptPdfBuffer,
  generateTaxInvoicePdfBuffer,
} from '../lib/pdf';
import { formatInrWhole } from '../lib/pricing';
import { prisma } from '../lib/prisma';
import { getPropertySettings, updatePropertySettings } from '../lib/settings';
import { createSignedProofQuery, savePrivateUpload } from '../lib/storage';
import { requireAdmin, requireAuth } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

// Strict server-side RBAC protection on every /api/admin/* route
router.use(requireAuth, requireAdmin);

router.get('/overview', async (_req, res, next) => {
  try {
    await releaseExpiredHolds();
    const todayIso = getKolkataDateString();
    const todayDate = parseIsoDate(todayIso);
    const monthPrefix = todayIso.slice(0, 7); // YYYY-MM
    const monthStart = parseIsoDate(`${monthPrefix}-01`);

    const [
      todayCheckIns,
      todayCheckOuts,
      pendingPayments,
      monthBookingsCount,
      monthConfirmedBookings,
      totalInventoryAgg,
      activeTonightAgg,
      recentBookings,
    ] = await Promise.all([
      prisma.booking.count({
        where: {
          checkInDate: todayDate,
          status: { in: ['CONFIRMED', 'CHECKED_IN'] },
        },
      }),
      prisma.booking.count({
        where: {
          checkOutDate: todayDate,
          status: { in: ['CONFIRMED', 'CHECKED_IN', 'COMPLETED'] },
        },
      }),
      prisma.booking.count({ where: { status: 'PAYMENT_SUBMITTED' } }),
      prisma.booking.count({ where: { createdAt: { gte: monthStart } } }),
      prisma.booking.findMany({
        where: {
          createdAt: { gte: monthStart },
          status: { in: ['CONFIRMED', 'CHECKED_IN', 'COMPLETED'] },
        },
        select: {
          totalInr: true,
          taxablePaise: true,
          cgstPaise: true,
          sgstPaise: true,
        },
      }),
      prisma.room.aggregate({ _sum: { inventory: true } }),
      prisma.booking.aggregate({
        where: {
          status: { in: ['CONFIRMED', 'CHECKED_IN'] },
          checkInDate: { lte: todayDate },
          checkOutDate: { gt: todayDate },
        },
        _sum: { roomsCount: true },
      }),
      prisma.booking.findMany({
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: {
          room: { select: { name: true } },
          ratePlan: { select: { name: true } },
          payments: { orderBy: { createdAt: 'desc' }, take: 1 },
        },
      }),
    ]);

    const revenueTotalInr = monthConfirmedBookings.reduce((s, b) => s + b.totalInr, 0);
    const taxablePaise = monthConfirmedBookings.reduce((s, b) => s + b.taxablePaise, 0);
    const cgstPaise = monthConfirmedBookings.reduce((s, b) => s + b.cgstPaise, 0);
    const sgstPaise = monthConfirmedBookings.reduce((s, b) => s + b.sgstPaise, 0);

    const totalRooms = Math.max(1, totalInventoryAgg._sum.inventory ?? 5);
    const occupiedTonight = activeTonightAgg._sum.roomsCount ?? 0;
    const occupancyPct = Math.min(100, Math.round((occupiedTonight / totalRooms) * 100));

    res.json({
      metrics: {
        todayCheckIns,
        todayCheckOuts,
        pendingPayments,
        monthBookingsCount,
        revenueTotalInr,
        taxablePaise,
        cgstPaise,
        sgstPaise,
        occupancyPct,
        occupiedTonight,
        totalRooms,
      },
      recentBookings: recentBookings.map((b) => ({
        ...b,
        checkInDate: b.checkInDate.toISOString().slice(0, 10),
        checkOutDate: b.checkOutDate.toISOString().slice(0, 10),
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/bookings', async (req, res, next) => {
  try {
    await releaseExpiredHolds();
    const status = typeof req.query.status === 'string' && req.query.status ? req.query.status : undefined;
    const roomId = typeof req.query.roomId === 'string' && req.query.roomId ? req.query.roomId : undefined;
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const from = typeof req.query.from === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.from) ? req.query.from : undefined;
    const to = typeof req.query.to === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.to) ? req.query.to : undefined;

    const where: Record<string, unknown> = {};
    if (status) where.status = status as BookingStatus;
    if (roomId) where.roomId = roomId;
    if (from || to) {
      where.checkInDate = {
        ...(from ? { gte: parseIsoDate(from) } : {}),
        ...(to ? { lte: parseIsoDate(to) } : {}),
      };
    }
    if (q) {
      where.OR = [
        { bookingCode: { contains: q, mode: 'insensitive' } },
        { guestName: { contains: q, mode: 'insensitive' } },
        { guestEmail: { contains: q, mode: 'insensitive' } },
        { guestPhone: { contains: q, mode: 'insensitive' } },
      ];
    }

    const bookings = await prisma.booking.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        room: { select: { id: true, name: true, slug: true } },
        ratePlan: { select: { id: true, name: true } },
        payments: { orderBy: { createdAt: 'desc' } },
        invoice: true,
        receipt: true,
        creditNote: true,
      },
    });

    res.json({
      bookings: bookings.map((b) => ({
        ...b,
        checkInDate: b.checkInDate.toISOString().slice(0, 10),
        checkOutDate: b.checkOutDate.toISOString().slice(0, 10),
        payments: b.payments.map((p) => ({
          ...p,
          screenshotSignedUrl: p.screenshotPath
            ? `/api/payments/proof/${p.id}?${createSignedProofQuery(p.id, 900)}`
            : null,
        })),
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/bookings/:id', async (req, res, next) => {
  try {
    await releaseExpiredHolds();
    const booking = await prisma.booking.findUnique({
      where: { id: String(req.params.id) },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        room: true,
        ratePlan: true,
        payments: { orderBy: { createdAt: 'desc' }, include: { reviewedBy: { select: { name: true } } } },
        invoice: true,
        receipt: true,
        creditNote: true,
        notifications: { orderBy: { createdAt: 'desc' } },
      },
    });

    if (!booking) throw new AppError(404, 'Booking not found.');

    res.json({
      booking: {
        ...booking,
        checkInDate: booking.checkInDate.toISOString().slice(0, 10),
        checkOutDate: booking.checkOutDate.toISOString().slice(0, 10),
        payments: booking.payments.map((p) => ({
          ...p,
          screenshotSignedUrl: p.screenshotPath
            ? `/api/payments/proof/${p.id}?${createSignedProofQuery(p.id, 900)}`
            : null,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/bookings/:id/confirm-payment', async (req, res, next) => {
  try {
    const bookingId = String(req.params.id);
    const settings = await getPropertySettings();

    const result = await prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: {
          room: true,
          ratePlan: true,
          payments: { orderBy: { createdAt: 'desc' } },
          invoice: true,
          receipt: true,
        },
      });
      if (!booking) throw new AppError(404, 'Booking not found.');

      const targetPayment =
        booking.payments.find((p) => p.status === 'SUBMITTED') || booking.payments[0];
      if (!targetPayment) {
        throw new AppError(400, 'No payment record found to confirm.');
      }

      const now = new Date();
      await tx.payment.update({
        where: { id: targetPayment.id },
        data: {
          status: 'CONFIRMED',
          reviewedById: req.user!.userId,
          reviewedAt: now,
          rejectReason: null,
        },
      });

      const updatedBooking = await tx.booking.update({
        where: { id: booking.id },
        data: { status: 'CONFIRMED', holdExpiresAt: null },
      });

      let invoice = booking.invoice;
      let receipt = booking.receipt;

      if (!invoice) {
        const fy = getFinancialYear(now);
        const invAgg = await tx.invoice.aggregate({
          where: { financialYear: fy },
          _max: { seqNumber: true },
        });
        const nextInvSeq = (invAgg._max.seqNumber ?? 0) + 1;
        const invoiceNumber = formatInvoiceNumber(fy, nextInvSeq);

        const cgstRateBps = Math.round((booking.gstRatePct * 100) / 2);
        const sgstRateBps = Math.round((booking.gstRatePct * 100) / 2);

        const invPdf = await generateTaxInvoicePdfBuffer({
          invoiceNumber,
          issuedAt: now,
          bookingCode: booking.bookingCode,
          propertyName: settings.propertyName,
          brandName: settings.brandName,
          address: settings.address,
          phone: settings.bookingsPhone,
          email: settings.email,
          gstin: settings.gstin,
          guestName: booking.guestName,
          guestPhone: booking.guestPhone,
          guestEmail: booking.guestEmail,
          guestGstNumber: booking.guestGstNumber,
          roomName: booking.room.name,
          ratePlanName: booking.ratePlan.name,
          checkInIso: booking.checkInDate.toISOString().slice(0, 10),
          checkOutIso: booking.checkOutDate.toISOString().slice(0, 10),
          nights: booking.nights,
          roomsCount: booking.roomsCount,
          adults: booking.adults,
          children: booking.children,
          nightlyRateInr: booking.nightlyRateInr,
          taxablePaise: booking.taxablePaise,
          cgstRateBps,
          cgstPaise: booking.cgstPaise,
          sgstRateBps,
          sgstPaise: booking.sgstPaise,
          roundOffPaise: booking.roundOffPaise,
          grandTotalInr: booking.totalInr,
          utr: targetPayment.utr || 'ADMIN_VERIFIED',
          verifiedBy: req.user!.name,
          verifiedAt: now,
        });

        const invPdfPath = await savePrivateUpload({
          folder: 'invoices',
          fileName: `${invoiceNumber.replace(/\//g, '-')}.pdf`,
          buffer: invPdf,
          contentType: 'application/pdf',
        });

        invoice = await tx.invoice.create({
          data: {
            invoiceNumber,
            financialYear: fy,
            seqNumber: nextInvSeq,
            bookingId: booking.id,
            pdfPath: invPdfPath,
            taxablePaise: booking.taxablePaise,
            cgstRateBps,
            cgstPaise: booking.cgstPaise,
            sgstRateBps,
            sgstPaise: booking.sgstPaise,
            roundOffPaise: booking.roundOffPaise,
            grandTotalInr: booking.totalInr,
            issuedAt: now,
          },
        });
      }

      if (!receipt) {
        const rcptAgg = await tx.receipt.aggregate({ _max: { seqNumber: true } });
        const nextRcptSeq = (rcptAgg._max.seqNumber ?? 0) + 1;
        const receiptNumber = formatReceiptNumber(nextRcptSeq);

        const rcptPdf = await generatePaymentReceiptPdfBuffer({
          receiptNumber,
          issuedAt: now,
          bookingCode: booking.bookingCode,
          propertyName: settings.propertyName,
          brandName: settings.brandName,
          address: settings.address,
          phone: settings.bookingsPhone,
          email: settings.email,
          guestName: booking.guestName,
          guestPhone: booking.guestPhone,
          guestEmail: booking.guestEmail,
          amountInr: targetPayment.amountInr,
          mode: targetPayment.method,
          utr: targetPayment.utr || 'VERIFIED',
          screenshotRef: targetPayment.screenshotOriginalName || targetPayment.id,
        });

        const rcptPdfPath = await savePrivateUpload({
          folder: 'receipts',
          fileName: `${receiptNumber}.pdf`,
          buffer: rcptPdf,
          contentType: 'application/pdf',
        });

        receipt = await tx.receipt.create({
          data: {
            receiptNumber,
            seqNumber: nextRcptSeq,
            bookingId: booking.id,
            paymentId: targetPayment.id,
            pdfPath: rcptPdfPath,
            amountInr: targetPayment.amountInr,
            mode: targetPayment.method,
            utr: targetPayment.utr || 'VERIFIED',
            issuedAt: now,
          },
        });
      }

      await tx.auditLog.create({
        data: {
          userId: req.user!.userId,
          action: 'PAYMENT_CONFIRMED_AND_INVOICED',
          entityType: 'booking',
          entityId: booking.id,
          metadata: {
            bookingCode: booking.bookingCode,
            invoiceNumber: invoice.invoiceNumber,
            receiptNumber: receipt.receiptNumber,
          },
          ipAddress: req.ip,
        },
      });

      return { booking: updatedBooking, invoice, receipt, rawBooking: booking };
    });

    await notifyBookingEvent({
      bookingId: result.booking.id,
      userId: result.rawBooking.userId,
      guestEmail: result.rawBooking.guestEmail,
      guestName: result.rawBooking.guestName,
      bookingCode: result.booking.bookingCode,
      event: 'CONFIRMED',
      subject: `Booking Confirmed: ${result.booking.bookingCode} (${result.invoice.invoiceNumber})`,
      summaryText: [
        `Your payment has been verified and your booking is CONFIRMED.`,
        `Invoice No: ${result.invoice.invoiceNumber} | Receipt No: ${result.receipt.receiptNumber}`,
        `Total: ${formatInrWhole(result.booking.totalInr)}`,
        `Download your GST Tax Invoice & Payment Receipt inside your dashboard.`,
      ].join('\n'),
    });

    res.json({ booking: result.booking, invoice: result.invoice, receipt: result.receipt });
  } catch (err) {
    next(err);
  }
});

router.post('/bookings/:id/reject-payment', async (req, res, next) => {
  try {
    const bookingId = String(req.params.id);
    const { reason } = z
      .object({ reason: z.string().trim().min(3, 'Rejection reason is required.').max(300) })
      .parse(req.body);

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { payments: { orderBy: { createdAt: 'desc' }, take: 1 } },
    });
    if (!booking) throw new AppError(404, 'Booking not found.');

    const updated = await prisma.$transaction(async (tx) => {
      if (booking.payments[0]) {
        await tx.payment.update({
          where: { id: booking.payments[0].id },
          data: {
            status: 'REJECTED',
            reviewedById: req.user!.userId,
            reviewedAt: new Date(),
            rejectReason: reason,
          },
        });
      }

      const b = await tx.booking.update({
        where: { id: booking.id },
        data: { status: 'PAYMENT_REJECTED' },
      });

      await tx.auditLog.create({
        data: {
          userId: req.user!.userId,
          action: 'PAYMENT_REJECTED',
          entityType: 'booking',
          entityId: booking.id,
          metadata: { reason },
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
      event: 'PAYMENT_REJECTED',
      subject: `Payment Rejected (Re-upload needed): ${booking.bookingCode}`,
      summaryText: `Your payment submission could not be verified: ${reason}\nPlease log into your dashboard to upload a valid UPI payment screenshot and UTR.`,
    });

    res.json({ booking: updated });
  } catch (err) {
    next(err);
  }
});

router.post('/bookings/:id/status', async (req, res, next) => {
  try {
    const bookingId = String(req.params.id);
    const body = z
      .object({
        status: z.enum(['CONFIRMED', 'CANCELLED', 'CHECKED_IN', 'COMPLETED']),
        reason: z.string().trim().max(300).optional(),
      })
      .parse(req.body);

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { invoice: true },
    });
    if (!booking) throw new AppError(404, 'Booking not found.');

    const updated = await prisma.$transaction(async (tx) => {
      const b = await tx.booking.update({
        where: { id: booking.id },
        data: { status: body.status },
      });

      if (body.status === 'CANCELLED' && booking.invoice) {
        const existingCn = await tx.creditNote.findUnique({ where: { bookingId: booking.id } });
        if (!existingCn) {
          const seqAgg = await tx.creditNote.aggregate({ _max: { seqNumber: true } });
          const nextSeq = (seqAgg._max.seqNumber ?? 0) + 1;
          await tx.creditNote.create({
            data: {
              creditNoteNumber: formatCreditNoteNumber(nextSeq),
              seqNumber: nextSeq,
              invoiceId: booking.invoice.id,
              bookingId: booking.id,
              amountInr: booking.invoice.grandTotalInr,
              reason: body.reason || 'Admin cancelled booking after invoicing',
            },
          });
        }
      }

      await tx.auditLog.create({
        data: {
          userId: req.user!.userId,
          action: `BOOKING_STATUS_${body.status}`,
          entityType: 'booking',
          entityId: booking.id,
          metadata: { status: body.status, reason: body.reason || null },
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
      event: body.status,
      subject: `Booking ${body.status}: ${booking.bookingCode}`,
      summaryText: `Booking ${booking.bookingCode} status updated to ${body.status}.${body.reason ? ` Note: ${body.reason}` : ''}`,
    });

    res.json({ booking: updated });
  } catch (err) {
    next(err);
  }
});

router.patch('/bookings/:id/notes', async (req, res, next) => {
  try {
    const { internalNotes } = z.object({ internalNotes: z.string().max(2000) }).parse(req.body);
    const updated = await prisma.booking.update({
      where: { id: String(req.params.id) },
      data: { internalNotes },
    });
    await prisma.auditLog.create({
      data: {
        userId: req.user!.userId,
        action: 'BOOKING_NOTE_UPDATED',
        entityType: 'booking',
        entityId: updated.id,
        ipAddress: req.ip,
      },
    });
    res.json({ booking: updated });
  } catch (err) {
    next(err);
  }
});

router.get('/customers', async (req, res, next) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const users = await prisma.user.findMany({
      where: {
        role: 'USER',
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: 'insensitive' } },
                { email: { contains: q, mode: 'insensitive' } },
                { phone: { contains: q, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: 'desc' },
      include: {
        bookings: {
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            status: true,
            totalInr: true,
            createdAt: true,
            checkInDate: true,
          },
        },
      },
    });

    res.json({
      customers: users.map((u) => {
        const spent = u.bookings
          .filter((b) => ['CONFIRMED', 'CHECKED_IN', 'COMPLETED'].includes(b.status))
          .reduce((s, b) => s + b.totalInr, 0);
        return {
          id: u.id,
          name: u.name,
          email: u.email,
          phone: u.phone,
          address: u.address,
          gstNumber: u.gstNumber,
          isDemo: u.isDemo,
          createdAt: u.createdAt,
          totalBookings: u.bookings.length,
          totalSpentInr: spent,
          lastBookingDate: u.bookings[0]?.createdAt ?? null,
        };
      }),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/customers/:id', async (req, res, next) => {
  try {
    const customer = await prisma.user.findUnique({
      where: { id: String(req.params.id) },
      include: {
        bookings: {
          orderBy: { createdAt: 'desc' },
          include: {
            room: { select: { name: true } },
            ratePlan: { select: { name: true } },
            invoice: true,
            receipt: true,
          },
        },
      },
    });
    if (!customer) throw new AppError(404, 'Customer not found.');
    res.json({
      customer: {
        ...customer,
        passwordHash: undefined,
        bookings: customer.bookings.map((b) => ({
          ...b,
          checkInDate: b.checkInDate.toISOString().slice(0, 10),
          checkOutDate: b.checkOutDate.toISOString().slice(0, 10),
        })),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/customers/:id', async (req, res, next) => {
  try {
    const { notes } = z.object({ notes: z.string().max(2000) }).parse(req.body);
    const updated = await prisma.user.update({
      where: { id: String(req.params.id) },
      data: { notes },
      select: { id: true, notes: true },
    });
    res.json({ customer: updated });
  } catch (err) {
    next(err);
  }
});

router.get('/rooms', async (_req, res, next) => {
  try {
    const rooms = await prisma.room.findMany({
      orderBy: { sortOrder: 'asc' },
      include: {
        images: { orderBy: { sortOrder: 'asc' } },
        ratePlans: { orderBy: { sortOrder: 'asc' } },
        blocks: { orderBy: { startDate: 'asc' } },
      },
    });
    res.json({
      rooms: rooms.map((r) => ({
        ...r,
        blocks: r.blocks.map((bl) => ({
          ...bl,
          startDate: bl.startDate.toISOString().slice(0, 10),
          endDate: bl.endDate.toISOString().slice(0, 10),
        })),
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/rooms/:id', async (req, res, next) => {
  try {
    const roomId = String(req.params.id);
    const body = z
      .object({
        description: z.string().trim().min(10).max(2000).optional(),
        inventory: z.coerce.number().int().min(0).max(50).optional(),
        photoUrls: z.array(z.string().min(1)).optional(),
        ratePlans: z
          .array(
            z.object({
              id: z.string().min(1),
              weekdayPriceInr: z.coerce.number().int().positive(),
              weekendPriceInr: z.coerce.number().int().positive(),
              originalPriceInr: z.coerce.number().int().positive().nullable().optional(),
              cancellationPolicy: z.string().trim().min(2).max(200),
              isRefundable: z.boolean().optional(),
            })
          )
          .optional(),
      })
      .parse(req.body);

    const updated = await prisma.$transaction(async (tx) => {
      const room = await tx.room.update({
        where: { id: roomId },
        data: {
          ...(body.description !== undefined ? { description: body.description } : {}),
          ...(body.inventory !== undefined ? { inventory: body.inventory } : {}),
        },
      });

      if (body.photoUrls && body.photoUrls.length > 0) {
        await tx.roomImage.deleteMany({ where: { roomId } });
        await tx.roomImage.createMany({
          data: body.photoUrls.map((url, idx) => ({
            roomId,
            url,
            alt: `HIGH GUESTHOUSE ${room.name}, Munnar`,
            sortOrder: idx,
          })),
        });
      }

      if (body.ratePlans) {
        for (const rp of body.ratePlans) {
          await tx.ratePlan.update({
            where: { id: rp.id },
            data: {
              weekdayPriceInr: rp.weekdayPriceInr,
              weekendPriceInr: rp.weekendPriceInr,
              originalPriceInr: rp.originalPriceInr ?? null,
              cancellationPolicy: rp.cancellationPolicy,
              ...(rp.isRefundable !== undefined ? { isRefundable: rp.isRefundable } : {}),
            },
          });
        }
      }

      await tx.auditLog.create({
        data: {
          userId: req.user!.userId,
          action: 'ROOM_UPDATED',
          entityType: 'room',
          entityId: roomId,
          ipAddress: req.ip,
        },
      });
      return room;
    });

    res.json({ room: updated });
  } catch (err) {
    next(err);
  }
});

router.post('/room-blocks', async (req, res, next) => {
  try {
    const body = z
      .object({
        roomId: z.string().min(1),
        startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        reason: z.string().trim().max(200).optional(),
      })
      .parse(req.body);

    if (body.endDate < body.startDate) {
      throw new AppError(400, 'End date must be on or after start date.');
    }

    const block = await prisma.roomBlock.create({
      data: {
        roomId: body.roomId,
        startDate: parseIsoDate(body.startDate),
        endDate: parseIsoDate(body.endDate),
        reason: body.reason || 'Blocked by admin',
        createdById: req.user!.userId,
      },
    });
    res.status(201).json({ block });
  } catch (err) {
    next(err);
  }
});

router.delete('/room-blocks/:id', async (req, res, next) => {
  try {
    await prisma.roomBlock.delete({ where: { id: String(req.params.id) } });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.get('/invoices', async (req, res, next) => {
  try {
    const month = typeof req.query.month === 'string' ? req.query.month.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    const where: Record<string, unknown> = {};
    if (/^\d{4}-\d{2}$/.test(month)) {
      const start = new Date(`${month}-01T00:00:00Z`);
      const nextMonth = new Date(start);
      nextMonth.setUTCMonth(nextMonth.getUTCMonth() + 1);
      where.issuedAt = { gte: start, lt: nextMonth };
    }
    if (q) {
      where.OR = [
        { invoiceNumber: { contains: q, mode: 'insensitive' } },
        { booking: { bookingCode: { contains: q, mode: 'insensitive' } } },
        { booking: { guestName: { contains: q, mode: 'insensitive' } } },
      ];
    }

    const invoices = await prisma.invoice.findMany({
      where,
      orderBy: { issuedAt: 'desc' },
      include: {
        booking: {
          include: {
            room: { select: { name: true } },
            ratePlan: { select: { name: true } },
            receipt: true,
            creditNote: true,
          },
        },
        creditNote: true,
      },
    });

    res.json({
      invoices: invoices.map((inv) => ({
        ...inv,
        booking: {
          ...inv.booking,
          checkInDate: inv.booking.checkInDate.toISOString().slice(0, 10),
          checkOutDate: inv.booking.checkOutDate.toISOString().slice(0, 10),
        },
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/reports', async (_req, res, next) => {
  try {
    const [bookings, totalInventoryAgg] = await Promise.all([
      prisma.booking.findMany({
        where: { status: { in: ['CONFIRMED', 'CHECKED_IN', 'COMPLETED'] } },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.room.aggregate({ _sum: { inventory: true } }),
    ]);

    const totalInventory = Math.max(1, totalInventoryAgg._sum.inventory ?? 5);
    const monthMap = new Map<
      string,
      {
        month: string;
        bookingsCount: number;
        nightsSold: number;
        taxablePaise: number;
        cgstPaise: number;
        sgstPaise: number;
        revenueInr: number;
      }
    >();

    for (const b of bookings) {
      const m = b.checkInDate.toISOString().slice(0, 7);
      const curr = monthMap.get(m) || {
        month: m,
        bookingsCount: 0,
        nightsSold: 0,
        taxablePaise: 0,
        cgstPaise: 0,
        sgstPaise: 0,
        revenueInr: 0,
      };
      curr.bookingsCount += 1;
      curr.nightsSold += b.nights * b.roomsCount;
      curr.taxablePaise += b.taxablePaise;
      curr.cgstPaise += b.cgstPaise;
      curr.sgstPaise += b.sgstPaise;
      curr.revenueInr += b.totalInr;
      monthMap.set(m, curr);
    }

    const monthly = Array.from(monthMap.values()).map((row) => ({
      ...row,
      occupancyPct: Math.min(100, Math.round((row.nightsSold / (totalInventory * 30)) * 100)),
    }));

    res.json({ monthly });
  } catch (err) {
    next(err);
  }
});

router.get('/reviews', async (_req, res, next) => {
  try {
    const reviews = await prisma.review.findMany({
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { name: true, email: true } } },
    });
    res.json({ reviews });
  } catch (err) {
    next(err);
  }
});

router.get('/settings', async (_req, res, next) => {
  try {
    const settings = await getPropertySettings();
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});

router.patch('/settings', async (req, res, next) => {
  try {
    const patch = z
      .object({
        propertyName: z.string().trim().min(2).max(120).optional(),
        address: z.string().trim().min(5).max(300).optional(),
        altAddress: z.string().trim().max(300).optional(),
        email: z.string().trim().email().optional(),
        bookingsPhone: z.string().trim().min(6).max(20).optional(),
        otherPhone: z.string().trim().min(6).max(20).optional(),
        whatsappNumber: z.string().trim().min(6).max(20).optional(),
        upiId: z.string().trim().min(3).max(100).optional(),
        gstin: z.string().trim().min(5).max(30).optional(),
        gstLowSlabMaxInr: z.coerce.number().int().positive().optional(),
        gstLowPct: z.coerce.number().int().min(0).max(28).optional(),
        gstHighPct: z.coerce.number().int().min(0).max(28).optional(),
        holdMinutes: z.coerce.number().int().min(5).max(1440).optional(),
        payNowPercent: z.coerce.number().int().min(1).max(100).optional(),
        weekendDealPercent: z.coerce.number().int().min(0).max(80).optional(),
        showOriginalPrice: z.boolean().optional(),
        notificationEmails: z.array(z.string().email()).optional(),
      })
      .parse(req.body);

    const updated = await updatePropertySettings(patch);
    await prisma.auditLog.create({
      data: {
        userId: req.user!.userId,
        action: 'SETTINGS_UPDATED',
        entityType: 'settings',
        entityId: 'high_guesthouse_settings',
        ipAddress: req.ip,
      },
    });
    res.json({ settings: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/demo-data', async (req, res, next) => {
  try {
    const [deletedBookings, deletedUsers] = await prisma.$transaction([
      prisma.booking.deleteMany({ where: { isDemo: true } }),
      prisma.user.deleteMany({ where: { isDemo: true, role: 'USER' } }),
    ]);

    await prisma.auditLog.create({
      data: {
        userId: req.user!.userId,
        action: 'DEMO_DATA_DELETED',
        entityType: 'system',
        entityId: 'demo',
        metadata: {
          bookingsDeleted: deletedBookings.count,
          usersDeleted: deletedUsers.count,
        },
        ipAddress: req.ip,
      },
    });

    res.json({
      ok: true,
      bookingsDeleted: deletedBookings.count,
      usersDeleted: deletedUsers.count,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
