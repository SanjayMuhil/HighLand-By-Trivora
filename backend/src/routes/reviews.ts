import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAdmin, requireAuth } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

function scoreLabel(score: number): string {
  if (score >= 9.5) return 'Exceptional';
  if (score >= 9.0) return 'Wonderful';
  if (score >= 8.5) return 'Excellent';
  if (score >= 8.0) return 'Very good';
  return 'Good';
}

router.get('/property/:slug', async (req, res, next) => {
  try {
    const property = await prisma.property.findUnique({
      where: { slug: String(req.params.slug) },
      select: { id: true },
    });
    if (!property) throw new AppError(404, 'Property not found.');

    const query = z
      .object({
        minRating: z.coerce.number().min(1).max(10).optional(),
        travelerType: z.string().optional(),
        withPhotos: z.enum(['true', 'false']).optional(),
        sort: z.enum(['relevant', 'newest', 'highest', 'lowest']).default('relevant'),
        page: z.coerce.number().int().min(1).default(1),
        limit: z.coerce.number().int().min(1).max(50).default(6),
      })
      .parse(req.query);

    const where: Record<string, unknown> = {
      propertyId: property.id,
      isPublished: true,
    };

    if (query.minRating) where.overallScore = { gte: query.minRating };
    if (query.travelerType) where.travelerType = query.travelerType;
    if (query.withPhotos === 'true') where.photos = { isEmpty: false };

    let orderBy: Record<string, 'asc' | 'desc'>[] = [
      { overallScore: 'desc' },
      { createdAt: 'desc' },
    ];
    if (query.sort === 'newest') orderBy = [{ createdAt: 'desc' }];
    if (query.sort === 'highest') orderBy = [{ overallScore: 'desc' }, { createdAt: 'desc' }];
    if (query.sort === 'lowest') orderBy = [{ overallScore: 'asc' }, { createdAt: 'desc' }];

    const [total, reviews] = await Promise.all([
      prisma.review.count({ where }),
      prisma.review.findMany({
        where,
        orderBy,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        include: { user: { select: { name: true } } },
      }),
    ]);

    res.json({
      items: reviews.map((r) => ({
        id: r.id,
        overallScore: r.overallScore,
        scoreLabel: scoreLabel(r.overallScore),
        cleanlinessScore: r.cleanlinessScore,
        staffScore: r.staffScore,
        amenitiesScore: r.amenitiesScore,
        conditionScore: r.conditionScore,
        travelerType: r.travelerType,
        reviewerName: r.user.name,
        likedTags: r.likedTags,
        comment: r.comment,
        photos: r.photos,
        stayedLabel: r.stayedLabel,
        isSample: r.isSample,
        managerName: r.managerName,
        managerResponse: r.managerResponse,
        managerRespondedAt: r.managerRespondedAt,
        createdAt: r.createdAt,
      })),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/reply', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const body = z.object({ response: z.string().trim().min(3).max(800) }).parse(req.body);
    const updated = await prisma.review.update({
      where: { id: String(req.params.id) },
      data: {
        managerName: req.user!.name,
        managerResponse: body.response,
        managerRespondedAt: new Date(),
      },
    });
    res.json({ review: updated });
  } catch (err) {
    next(err);
  }
});

export default router;
