import { Router } from 'express';
import {
  generatePaymentReceiptPdfBuffer,
  generateTaxInvoicePdfBuffer,
} from '../lib/pdf';
import { prisma } from '../lib/prisma';
import { getPropertySettings } from '../lib/settings';
import { readPrivateFileBuffer } from '../lib/storage';
import { requireAuth } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

router.get('/my', requireAuth, async (req, res, next) => {
  try {
    const invoices = await prisma.invoice.findMany({
      where: { booking: { userId: req.user!.userId } },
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

router.get('/:id/pdf', requireAuth, async (req, res, next) => {
  try {
    const invoice = await prisma.invoice.findUnique({
      where: { id: String(req.params.id) },
      include: {
        booking: {
          include: {
            room: true,
            ratePlan: true,
            payments: {
              where: { status: 'CONFIRMED' },
              orderBy: { reviewedAt: 'desc' },
              include: { reviewedBy: { select: { name: true } } },
              take: 1,
            },
          },
        },
      },
    });

    if (!invoice) throw new AppError(404, 'Invoice not found.');
    if (invoice.booking.userId !== req.user!.userId && req.user!.role !== 'ADMIN') {
      throw new AppError(403, 'Unauthorized to download this invoice.');
    }

    let pdfBuffer: Buffer;
    try {
      pdfBuffer = await readPrivateFileBuffer(invoice.pdfPath);
    } catch {
      const settings = await getPropertySettings();
      const confirmedPay = invoice.booking.payments[0];
      pdfBuffer = await generateTaxInvoicePdfBuffer({
        invoiceNumber: invoice.invoiceNumber,
        issuedAt: invoice.issuedAt,
        bookingCode: invoice.booking.bookingCode,
        propertyName: settings.propertyName,
        brandName: settings.brandName,
        address: settings.address,
        phone: settings.bookingsPhone,
        email: settings.email,
        gstin: settings.gstin,
        guestName: invoice.booking.guestName,
        guestPhone: invoice.booking.guestPhone,
        guestEmail: invoice.booking.guestEmail,
        guestGstNumber: invoice.booking.guestGstNumber,
        roomName: invoice.booking.room.name,
        ratePlanName: invoice.booking.ratePlan.name,
        checkInIso: invoice.booking.checkInDate.toISOString().slice(0, 10),
        checkOutIso: invoice.booking.checkOutDate.toISOString().slice(0, 10),
        nights: invoice.booking.nights,
        roomsCount: invoice.booking.roomsCount,
        adults: invoice.booking.adults,
        children: invoice.booking.children,
        nightlyRateInr: invoice.booking.nightlyRateInr,
        taxablePaise: invoice.taxablePaise,
        cgstRateBps: invoice.cgstRateBps,
        cgstPaise: invoice.cgstPaise,
        sgstRateBps: invoice.sgstRateBps,
        sgstPaise: invoice.sgstPaise,
        roundOffPaise: invoice.roundOffPaise,
        grandTotalInr: invoice.grandTotalInr,
        utr: confirmedPay?.utr || 'VERIFIED',
        verifiedBy: confirmedPay?.reviewedBy?.name || 'Admin',
        verifiedAt: confirmedPay?.reviewedAt || invoice.issuedAt,
      });
    }

    const safeFile = invoice.invoiceNumber.replace(/\//g, '-');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="TaxInvoice-${safeFile}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
});

router.get('/receipt/:id/pdf', requireAuth, async (req, res, next) => {
  try {
    const receipt = await prisma.receipt.findUnique({
      where: { id: String(req.params.id) },
      include: {
        booking: true,
        payment: true,
      },
    });

    if (!receipt) throw new AppError(404, 'Receipt not found.');
    if (receipt.booking.userId !== req.user!.userId && req.user!.role !== 'ADMIN') {
      throw new AppError(403, 'Unauthorized to download this receipt.');
    }

    let pdfBuffer: Buffer;
    try {
      pdfBuffer = await readPrivateFileBuffer(receipt.pdfPath);
    } catch {
      const settings = await getPropertySettings();
      pdfBuffer = await generatePaymentReceiptPdfBuffer({
        receiptNumber: receipt.receiptNumber,
        issuedAt: receipt.issuedAt,
        bookingCode: receipt.booking.bookingCode,
        propertyName: settings.propertyName,
        brandName: settings.brandName,
        address: settings.address,
        phone: settings.bookingsPhone,
        email: settings.email,
        guestName: receipt.booking.guestName,
        guestPhone: receipt.booking.guestPhone,
        guestEmail: receipt.booking.guestEmail,
        amountInr: receipt.amountInr,
        mode: receipt.mode,
        utr: receipt.utr,
        screenshotRef: receipt.payment.screenshotOriginalName || receipt.payment.id,
      });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="Receipt-${receipt.receiptNumber}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
});

export default router;
