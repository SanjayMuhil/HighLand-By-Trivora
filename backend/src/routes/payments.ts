import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import { z } from 'zod';
import { releaseExpiredHolds } from '../lib/bookings';
import { notifyBookingEvent } from '../lib/notifications';
import { formatInrWhole } from '../lib/pricing';
import { prisma } from '../lib/prisma';
import { getPropertySettings } from '../lib/settings';
import { readPrivateFileBuffer, savePrivateUpload, verifySignedProofQuery } from '../lib/storage';
import { optionalAuth, requireAuth } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many payment upload attempts. Please wait a few minutes.' },
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIMES.has(file.mimetype.toLowerCase())) {
      cb(new AppError(400, 'Screenshot must be a JPG, PNG, or WebP image.'));
      return;
    }
    cb(null, true);
  },
});

function hasValidImageMagicBytes(buf: Buffer, mime: string): boolean {
  if (buf.length < 12) return false;
  if (mime === 'image/png') {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mime === 'image/jpeg' || mime === 'image/jpg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === 'image/webp') {
    return buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP';
  }
  return false;
}

router.post(
  '/bookings/:id/proof',
  requireAuth,
  uploadLimiter,
  upload.single('screenshot'),
  async (req, res, next) => {
    try {
      const bookingId = String(req.params.id);
      const { utr } = z
        .object({
          utr: z
            .string()
            .trim()
            .min(6, 'Please enter a valid UPI Transaction ID (UTR).')
            .max(64),
        })
        .parse(req.body);

      if (!req.file) {
        throw new AppError(400, 'Payment screenshot (JPG, PNG, or WebP, max 5 MB) is required.');
      }

      const mime = req.file.mimetype.toLowerCase();
      if (!hasValidImageMagicBytes(req.file.buffer, mime)) {
        throw new AppError(400, 'Uploaded file content does not match a valid JPG, PNG, or WebP image.');
      }

      await releaseExpiredHolds();

      const booking = await prisma.booking.findUnique({
        where: { id: bookingId },
        include: { room: true, payments: { orderBy: { createdAt: 'desc' }, take: 1 } },
      });

      if (!booking) throw new AppError(404, 'Booking not found.');
      if (booking.userId !== req.user!.userId && req.user!.role !== 'ADMIN') {
        throw new AppError(403, 'Not authorized to upload proof for this booking.');
      }
      if (booking.status === 'EXPIRED') {
        throw new AppError(409, 'Booking hold has expired. Please start a fresh reservation.');
      }
      if (!['PENDING_PAYMENT', 'PAYMENT_REJECTED'].includes(booking.status)) {
        throw new AppError(409, `Payment proof cannot be submitted while status is ${booking.status}.`);
      }

      const ext = mime.includes('png') ? 'png' : mime.includes('webp') ? 'webp' : 'jpg';
      const settings = await getPropertySettings();
      const storedPath = await savePrivateUpload({
        folder: 'proofs',
        fileName: `${booking.bookingCode}-${Date.now()}.${ext}`,
        buffer: req.file.buffer,
        contentType: mime,
      });

      const result = await prisma.$transaction(async (tx) => {
        const payment = await tx.payment.create({
          data: {
            bookingId: booking.id,
            amountInr: booking.amountDueNowInr,
            method: 'UPI',
            upiId: settings.upiId,
            utr,
            screenshotPath: storedPath,
            screenshotMime: mime,
            screenshotOriginalName: req.file!.originalname,
            status: 'SUBMITTED',
          },
        });

        const updatedBooking = await tx.booking.update({
          where: { id: booking.id },
          data: {
            status: 'PAYMENT_SUBMITTED',
            holdExpiresAt: null,
          },
        });

        await tx.auditLog.create({
          data: {
            userId: req.user!.userId,
            action: 'PAYMENT_PROOF_SUBMITTED',
            entityType: 'payment',
            entityId: payment.id,
            metadata: { bookingCode: booking.bookingCode, utr },
            ipAddress: req.ip,
          },
        });

        return { payment, booking: updatedBooking };
      });

      await notifyBookingEvent({
        bookingId: booking.id,
        userId: booking.userId,
        guestEmail: booking.guestEmail,
        guestName: booking.guestName,
        bookingCode: booking.bookingCode,
        event: 'PAYMENT_SUBMITTED',
        subject: `Payment submitted for review: ${booking.bookingCode}`,
        summaryText: [
          `Your payment proof is under review. We will confirm shortly.`,
          `Booking ID: ${booking.bookingCode}`,
          `Room: ${booking.room.name}`,
          `Amount: ${formatInrWhole(booking.amountDueNowInr)}`,
          `UTR: ${utr}`,
        ].join('\n'),
      });

      res.status(201).json({
        message: 'Your payment is under review. We will confirm shortly.',
        booking: result.booking,
        payment: result.payment,
      });
    } catch (err) {
      next(err);
    }
  }
);

router.get('/proof/:paymentId', optionalAuth, async (req, res, next) => {
  try {
    const paymentId = String(req.params.paymentId);
    const exp = typeof req.query.exp === 'string' ? req.query.exp : '';
    const sig = typeof req.query.sig === 'string' ? req.query.sig : '';

    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: { booking: { select: { userId: true } } },
    });

    if (!payment || !payment.screenshotPath) {
      throw new AppError(404, 'Payment screenshot not found.');
    }

    const signedOk = Boolean(exp && sig && verifySignedProofQuery(payment.id, exp, sig));
    const userOk = Boolean(
      req.user && (req.user.role === 'ADMIN' || payment.booking.userId === req.user.userId)
    );

    if (!signedOk && !userOk) {
      throw new AppError(403, 'Unauthorized access to payment proof.');
    }

    const buffer = await readPrivateFileBuffer(payment.screenshotPath);
    res.setHeader('Content-Type', payment.screenshotMime || 'image/jpeg');
    res.setHeader('Cache-Control', 'private, no-store, max-age=0');
    res.send(buffer);
  } catch (err) {
    next(err);
  }
});

export default router;
