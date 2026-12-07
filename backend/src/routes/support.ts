import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';

const router = Router();

router.get('/categories', async (_req, res, next) => {
  try {
    const categories = await prisma.helpCategory.findMany({
      orderBy: { sortOrder: 'asc' },
      include: {
        _count: { select: { articles: true } },
      },
    });

    res.json({
      items: categories.map((c) => ({
        id: c.id,
        slug: c.slug,
        name: c.name,
        description: c.description,
        icon: c.icon,
        articleCount: c._count.articles,
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/categories/:slug', async (req, res, next) => {
  try {
    const category = await prisma.helpCategory.findUnique({
      where: { slug: String(req.params.slug) },
      include: {
        articles: { orderBy: [{ isPopular: 'desc' }, { title: 'asc' }] },
      },
    });
    if (!category) throw new AppError(404, 'Help category not found.');
    res.json({ category });
  } catch (err) {
    next(err);
  }
});

router.get('/articles', async (req, res, next) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(30, Math.max(1, Number(req.query.limit) || 20));

    const where: Record<string, unknown> = {};
    if (category) where.category = { slug: category };
    if (q) {
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { summary: { contains: q, mode: 'insensitive' } },
        { contentMarkdown: { contains: q, mode: 'insensitive' } },
        { tags: { has: q.toLowerCase() } },
      ];
    }

    const [total, items] = await Promise.all([
      prisma.helpArticle.count({ where }),
      prisma.helpArticle.findMany({
        where,
        orderBy: [{ isPopular: 'desc' }, { title: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
        include: { category: { select: { slug: true, name: true } } },
      }),
    ]);

    res.json({
      items,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/articles/:slug', async (req, res, next) => {
  try {
    const article = await prisma.helpArticle.findUnique({
      where: { slug: String(req.params.slug) },
      include: { category: true },
    });
    if (!article) throw new AppError(404, 'Help article not found.');

    const related = await prisma.helpArticle.findMany({
      where: { categoryId: article.categoryId, NOT: { id: article.id } },
      take: 4,
      select: { id: true, slug: true, title: true, summary: true },
    });

    res.json({ article, related });
  } catch (err) {
    next(err);
  }
});

export default router;
