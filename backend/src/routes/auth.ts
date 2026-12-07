import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { env } from '../config/env';
import { sendEmail } from '../lib/mailer';
import { prisma } from '../lib/prisma';
import {
  clearAuthCookie,
  requireAuth,
  setAuthCookie,
  signAuthToken,
} from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again in 15 minutes.' },
});

const emailSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.').toLowerCase(),
});

const registerSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(80),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(128),
  phone: z.string().trim().max(20).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1, 'Password is required.'),
});

const resetPasswordSchema = z.object({
  token: z.string().min(16),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(128),
});

router.post('/check-email', authLimiter, async (req, res, next) => {
  try {
    const { email } = emailSchema.parse(req.body);
    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true, name: true },
    });
    res.json({
      exists: Boolean(existing),
      firstName: existing ? existing.name.split(' ')[0] : null,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/register', authLimiter, async (req, res, next) => {
  try {
    const data = registerSchema.parse(req.body);

    // Public sign-up with ADMIN_EMAIL is always rejected
    if (data.email === env.ADMIN_EMAIL.toLowerCase()) {
      throw new AppError(403, 'This email is reserved for administration and cannot sign up publicly.');
    }

    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) {
      throw new AppError(409, 'An account with this email already exists. Please sign in.');
    }

    const passwordHash = await bcrypt.hash(data.password, 12);
    const user = await prisma.user.create({
      data: {
        email: data.email,
        name: data.name,
        phone: data.phone || null,
        passwordHash,
        role: 'USER',
      },
      select: { id: true, email: true, name: true, phone: true, address: true, gstNumber: true, role: true },
    });

    const token = signAuthToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });
    setAuthCookie(res, token);

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'USER_REGISTERED',
        entityType: 'user',
        entityId: user.id,
        ipAddress: req.ip,
      },
    });

    res.status(201).json({ user });
  } catch (err) {
    next(err);
  }
});

router.post('/login', authLimiter, async (req, res, next) => {
  try {
    const data = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: data.email } });
    if (!user) {
      throw new AppError(401, 'Invalid email or password.');
    }

    const valid = await bcrypt.compare(data.password, user.passwordHash);
    if (!valid) {
      throw new AppError(401, 'Invalid email or password.');
    }

    const token = signAuthToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });
    setAuthCookie(res, token);

    res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        address: user.address,
        gstNumber: user.gstNumber,
        role: user.role,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        address: true,
        gstNumber: true,
        role: true,
        createdAt: true,
      },
    });
    if (!user) {
      clearAuthCookie(res);
      throw new AppError(401, 'Account not found.');
    }
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

router.patch('/profile', requireAuth, async (req, res, next) => {
  try {
    const body = z
      .object({
        name: z.string().trim().min(2).max(80),
        phone: z.string().trim().max(20).optional().nullable(),
        address: z.string().trim().max(300).optional().nullable(),
        gstNumber: z.string().trim().max(20).optional().nullable(),
      })
      .parse(req.body);

    const user = await prisma.user.update({
      where: { id: req.user!.userId },
      data: {
        name: body.name,
        phone: body.phone ?? null,
        address: body.address ?? null,
        gstNumber: body.gstNumber ? body.gstNumber.toUpperCase() : null,
      },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        address: true,
        gstNumber: true,
        role: true,
      },
    });

    res.json({ user });
  } catch (err) {
    next(err);
  }
});

router.post('/change-password', requireAuth, async (req, res, next) => {
  try {
    const body = z
      .object({
        currentPassword: z.string().min(1),
        newPassword: z.string().min(8, 'New password must be at least 8 characters.').max(128),
      })
      .parse(req.body);

    const user = await prisma.user.findUnique({ where: { id: req.user!.userId } });
    if (!user) throw new AppError(404, 'Account not found.');

    const ok = await bcrypt.compare(body.currentPassword, user.passwordHash);
    if (!ok) throw new AppError(400, 'Current password is incorrect.');

    const passwordHash = await bcrypt.hash(body.newPassword, 12);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    res.json({ ok: true, message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
});

router.post('/forgot-password', authLimiter, async (req, res, next) => {
  try {
    const { email } = emailSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email } });

    if (user) {
      const rawToken = crypto.randomBytes(24).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

      await prisma.user.update({
        where: { id: user.id },
        data: { resetTokenHash: tokenHash, resetTokenExpiresAt: expiresAt },
      });

      const resetLink = `${env.FRONTEND_URL.replace(/\/$/, '')}/reset-password?token=${rawToken}`;
      await sendEmail({
        to: user.email,
        subject: 'Reset your HighLand By Trivora password',
        text: `Use this link within 60 minutes to reset your password: ${resetLink}`,
        html: `<p>Use this link within 60 minutes to reset your password:</p><p><a href="${resetLink}">${resetLink}</a></p>`,
      }).catch(() => {});
    }

    res.json({
      message: 'If an account matches that email address, a password reset link has been sent.',
    });
  } catch (err) {
    next(err);
  }
});

router.post('/reset-password', authLimiter, async (req, res, next) => {
  try {
    const data = resetPasswordSchema.parse(req.body);
    const tokenHash = crypto.createHash('sha256').update(data.token).digest('hex');

    const user = await prisma.user.findFirst({
      where: {
        resetTokenHash: tokenHash,
        resetTokenExpiresAt: { gt: new Date() },
      },
    });

    if (!user) {
      throw new AppError(400, 'Reset link is invalid or has expired.');
    }

    const passwordHash = await bcrypt.hash(data.password, 12);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash, resetTokenHash: null, resetTokenExpiresAt: null },
    });

    res.json({ ok: true, message: 'Password updated cleanly. You may now sign in.' });
  } catch (err) {
    next(err);
  }
});

export default router;
