import express from 'express';
import { getPrisma } from '../db/prisma.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from "../middleware/requireRole.js";

const router = express.Router();

function parseIntSafe(v, def = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : def;
}

function isOwnerOrAdmin(user, initiative) {
  return user.role === 'ADMIN' || initiative.ownerId === user.id;
}

// Public list with filters
router.get('/public', async (req, res, next) => {
  try {
    const prisma = getPrisma();
    const q = (req.query.q || '').toString().trim();
    const type = (req.query.type || '').toString().trim();
    const sector = (req.query.sector || '').toString().trim();

    const where = { status: 'OPEN' };

    if (q) {
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { summary: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { location: { contains: q, mode: 'insensitive' } }
      ];
    }
    if (type) where.initiativeType = type;
    if (sector) where.sector = sector;

    const initiatives = await prisma.initiative.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        owner: { select: { id: true, name: true } },
        reviews: { select: { rating: true } },
        joins: { select: { id: true } }
      }
    });

    const mapped = initiatives.map((i) => {
      const count = i.reviews.length;
      const avg = count ? i.reviews.reduce((s, r) => s + r.rating, 0) / count : 0;
      return {
        id: i.id,
        title: i.title,
        summary: i.summary,
        location: i.location,
        durationM: i.durationM,
        participants: i.joins.length,
        status: i.status,
        initiativeType: i.initiativeType,
        sector: i.sector,
        impact: i.impact,
        createdAt: i.createdAt,
        owner: i.owner,
        ratingAvg: Number(avg.toFixed(2)),
        reviewsCount: count
      };
    });

    const allTypes = await prisma.initiative.findMany({
      where: { status: 'OPEN' },
      select: { initiativeType: true, sector: true }
    });

    const types = Array.from(new Set(allTypes.map((x) => x.initiativeType))).sort();
    const sectors = Array.from(new Set(allTypes.map((x) => x.sector))).sort();

    res.json({ initiatives: mapped, filters: { types, sectors } });
  } catch (e) {
    next(e);
  }
});

// Public details
router.get('/public/:id', async (req, res, next) => {
  try {
    const prisma = getPrisma();
    const id = req.params.id;

    const initiative = await prisma.initiative.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, name: true } },
        reviews: {
          orderBy: { createdAt: 'desc' },
          include: { user: { select: { id: true, name: true } } }
        },
        joins: { select: { id: true } }
      }
    });

    if (!initiative) return res.status(404).json({ message: 'Initiative not found' });

    const reviewsCount = initiative.reviews.length;
    const ratingAvg = reviewsCount
      ? initiative.reviews.reduce((s, r) => s + r.rating, 0) / reviewsCount
      : 0;

    res.json({
      initiative: {
        id: initiative.id,
        title: initiative.title,
        summary: initiative.summary,
        description: initiative.description,
        location: initiative.location,
        durationM: initiative.durationM,
        participants: initiative.joins.length,
        status: initiative.status,
        initiativeType: initiative.initiativeType,
        sector: initiative.sector,
        impact: initiative.impact,
        createdAt: initiative.createdAt,
        owner: initiative.owner
      },
      reviews: initiative.reviews.map((r) => ({
        id: r.id,
        rating: r.rating,
        comment: r.comment,
        createdAt: r.createdAt,
        user: r.user
      })),
      ratingAvg: Number(ratingAvg.toFixed(2)),
      reviewsCount
    });
  } catch (e) {
    next(e);
  }
});

// Protected: user dashboard initiatives
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const prisma = getPrisma();

    const created = await prisma.initiative.findMany({
      where: { ownerId: req.user.id },
      orderBy: { createdAt: 'desc' }
    });

    const joinedLinks = await prisma.initiativeJoin.findMany({
      where: { userId: req.user.id },
      include: { initiative: true },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      created,
      joined: joinedLinks.map((j) => j.initiative)
    });
  } catch (e) {
    next(e);
  }
});

// Create initiative
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const prisma = getPrisma();
    const {
      title,
      summary,
      description,
      location,
      durationM,
      initiativeType,
      sector,
      impact
    } = req.body || {};

    if (!title || typeof title !== 'string' || title.trim().length < 3) {
      return res.status(400).json({ message: 'Invalid title' });
    }

    const created = await prisma.initiative.create({
      data: {
        title: title.trim(),
        summary: (summary || '').toString().trim(),
        description: (description || '').toString().trim(),
        location: (location || '').toString().trim(),
        durationM: parseIntSafe(durationM, 0),
        initiativeType: (initiativeType || 'عام').toString().trim(),
        sector: (sector || 'عام').toString().trim(),
        impact: (impact || '').toString().trim(),
        ownerId: req.user.id
      }
    });

    // Notification
    await prisma.notification.create({
      data: {
        type: 'INITIATIVE_CREATED',
        title: `تم إنشاء مبادرة جديدة: ${created.title}`
      }
    });

    res.status(201).json({ initiative: created });
  } catch (e) {
    next(e);
  }
});

// Update initiative (owner or admin)
router.patch('/:id', requireAuth, async (req, res, next) => {
  try {
    const prisma = getPrisma();
    const id = req.params.id;

    const initiative = await prisma.initiative.findUnique({ where: { id } });
    if (!initiative) return res.status(404).json({ message: 'Initiative not found' });

    if (!isOwnerOrAdmin(req.user, initiative)) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const patch = {};
    const allowed = ['title', 'summary', 'description', 'location', 'durationM', 'status', 'initiativeType', 'sector', 'impact'];
    for (const k of allowed) {
      if (req.body && Object.prototype.hasOwnProperty.call(req.body, k)) {
        patch[k] = req.body[k];
      }
    }

    if (patch.title && typeof patch.title === 'string') patch.title = patch.title.trim();
    if (patch.summary && typeof patch.summary === 'string') patch.summary = patch.summary.trim();
    if (patch.description && typeof patch.description === 'string') patch.description = patch.description.trim();
    if (patch.location && typeof patch.location === 'string') patch.location = patch.location.trim();
    if (patch.initiativeType && typeof patch.initiativeType === 'string') patch.initiativeType = patch.initiativeType.trim();
    if (patch.sector && typeof patch.sector === 'string') patch.sector = patch.sector.trim();
    if (patch.impact && typeof patch.impact === 'string') patch.impact = patch.impact.trim();
    if (patch.durationM !== undefined) patch.durationM = parseIntSafe(patch.durationM, initiative.durationM);

    const updated = await prisma.initiative.update({ where: { id }, data: patch });

    await prisma.notification.create({
      data: { type: 'INITIATIVE_UPDATED', title: `تم تعديل مبادرة: ${updated.title}` }
    });

    res.json({ initiative: updated });
  } catch (e) {
    next(e);
  }
});

// Join initiative
router.post('/:id/join', requireAuth, async (req, res, next) => {
  try {
    const prisma = getPrisma();
    const id = req.params.id;

    const initiative = await prisma.initiative.findUnique({ where: { id } });
    if (!initiative) return res.status(404).json({ message: 'Initiative not found' });
    if (initiative.status !== 'OPEN') return res.status(400).json({ message: 'Initiative closed' });

    await prisma.initiativeJoin.create({
      data: { userId: req.user.id, initiativeId: id }
    }).catch((e) => {
      if (e.code === 'P2002') return null; // already joined
      throw e;
    });

    const count = await prisma.initiativeJoin.count({ where: { initiativeId: id } });
    await prisma.initiative.update({ where: { id }, data: { participants: count } });

    await prisma.notification.create({
      data: { type: 'INITIATIVE_JOIN', title: `تم انضمام مستخدم إلى مبادرة: ${initiative.title}` }
    });

    res.json({ ok: true, participants: count });
  } catch (e) {
    next(e);
  }
});

// Add or update review (upsert)
router.post('/:id/review', requireAuth, async (req, res, next) => {
  try {
    const prisma = getPrisma();
    const initiativeId = req.params.id;

    const { rating, comment } = req.body || {};
    const r = Number(rating);
    if (!Number.isFinite(r) || r < 1 || r > 5) return res.status(400).json({ message: 'Rating must be 1..5' });

    const initiative = await prisma.initiative.findUnique({ where: { id: initiativeId } });
    if (!initiative) return res.status(404).json({ message: 'Initiative not found' });

    const upserted = await prisma.initiativeReview.upsert({
      where: {
        userId_initiativeId: {
          userId: req.user.id,
          initiativeId
        }
      },
      update: {
        rating: r,
        comment: (comment || '').toString().trim()
      },
      create: {
        rating: r,
        comment: (comment || '').toString().trim(),
        userId: req.user.id,
        initiativeId
      }
    });

    await prisma.notification.create({
      data: { type: 'INITIATIVE_REVIEW', title: `تم إضافة/تحديث تقييم لمبادرة: ${initiative.title}` }
    });

    res.json({ review: upserted });
  } catch (e) {
    next(e);
  }
});

// Admin: all initiatives
router.get("/admin/all", requireAuth, requireRole("ADMIN"), async (_req, res, next) => {
  try {
    const prisma = getPrisma();
    const initiatives = await prisma.initiative.findMany({
      orderBy: { createdAt: "desc" },
      include: { owner: { select: { id: true, name: true, email: true } }, joins: { select: { id: true } }, reviews: { select: { rating: true } } }
    });
    const data = initiatives.map((i) => {
      const reviewsCount = i.reviews.length;
      const ratingAvg = reviewsCount ? i.reviews.reduce((s, r) => s + r.rating, 0) / reviewsCount : 0;
      return {
        id: i.id,
        title: i.title,
        summary: i.summary,
        location: i.location,
        status: i.status,
        initiativeType: i.initiativeType,
        sector: i.sector,
        createdAt: i.createdAt,
        owner: i.owner,
        participants: i.joins.length,
        ratingAvg: Number(ratingAvg.toFixed(2)),
        reviewsCount
      };
    });
    res.json({ initiatives: data });
  } catch (e) {
    next(e);
  }
});

export default router;
