import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const items = await prisma.wishlist.findMany({
      where: { userId: req.user!.userId },
      orderBy: { createdAt: 'desc' },
      include: {
        room: {
          include: {
            images: { take: 1, orderBy: { sortOrder: 'asc' } },
            ratePlans: { orderBy: { sortOrder: 'asc' }, take: 1 },
          },
        },
      },
    });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.post('/toggle', requireAuth, async (req, res, next) => {
  try {
    const { roomId } = z.object({ roomId: z.string().min(1) }).parse(req.body);
    const room = await prisma.room.findFirst({
      where: { OR: [{ id: roomId }, { slug: roomId }] },
      select: { id: true },
    });
    if (!room) throw new AppError(404, 'Room not found.');

    const existing = await prisma.wishlist.findUnique({
      where: {
        userId_roomId: {
          userId: req.user!.userId,
          roomId: room.id,
        },
      },
    });

    if (existing) {
      await prisma.wishlist.delete({ where: { id: existing.id } });
      res.json({ saved: false, roomId: room.id });
      return;
    }

    await prisma.wishlist.create({
      data: {
        userId: req.user!.userId,
        roomId: room.id,
      },
    });

    res.json({ saved: true, roomId: room.id });
  } catch (err) {
    next(err);
  }
});

export default router;
