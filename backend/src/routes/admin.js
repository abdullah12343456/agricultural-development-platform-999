import express from 'express';
import { getPrisma } from '../db/prisma.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';

const router = express.Router();
const adminOnly = [requireAuth, requireRole('ADMIN')];

function toBool(v) {
  return v === true || v === 1 || v === '1' || v === 'true';
}

async function ensureAgriTables(prisma) {
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "AgriProduct" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "name" TEXT NOT NULL,
      "category" TEXT NOT NULL,
      "imageUrl" TEXT NOT NULL,
      "description" TEXT NOT NULL,
      "marketPrice" TEXT NOT NULL,
      "quantityText" TEXT NOT NULL,
      "annualProduction" TEXT NOT NULL,
      "annualTrade" TEXT NOT NULL,
      "annualProductionUnit" TEXT NOT NULL DEFAULT '',
      "annualTradeUnit" TEXT NOT NULL DEFAULT '',
      "featured" BOOLEAN NOT NULL DEFAULT false,
      "ownerId" TEXT NOT NULL,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "AgriProduct_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
    )
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "AgriProductReview" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "rating" INTEGER NOT NULL,
      "comment" TEXT NOT NULL,
      "userId" TEXT NOT NULL,
      "productId" TEXT NOT NULL,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "AgriProductReview_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
      CONSTRAINT "AgriProductReview_productId_fkey" FOREIGN KEY ("productId") REFERENCES "AgriProduct" ("id") ON DELETE CASCADE ON UPDATE CASCADE
    )
  `);
}

async function createNotification(type, title) {
  const prisma = getPrisma();
  await prisma.notification.create({ data: { type, title } }).catch(() => null);
}

router.get('/overview', ...adminOnly, async (_req, res, next) => {
  try {
    const prisma = getPrisma();
    await ensureAgriTables(prisma);

    const [users, initiatives, notifications, productRows, initiativeReviewRows, productReviewRows] = await Promise.all([
      prisma.user.count(),
      prisma.initiative.count(),
      prisma.notification.findMany({ orderBy: { createdAt: 'desc' }, take: 15 }),
      prisma.$queryRawUnsafe(`SELECT COUNT(*) as count FROM "AgriProduct"`),
      prisma.initiativeReview.count(),
      prisma.$queryRawUnsafe(`SELECT COUNT(*) as count FROM "AgriProductReview"`)
    ]);

    res.json({
      stats: {
        users,
        initiatives,
        products: Number(productRows[0]?.count || 0),
        reviews: initiativeReviewRows + Number(productReviewRows[0]?.count || 0),
        notifications: notifications.length
      },
      notifications
    });
  } catch (e) {
    next(e);
  }
});

router.get('/users', ...adminOnly, async (_req, res, next) => {
  try {
    const prisma = getPrisma();
    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: { id: true, name: true, email: true, role: true, isActive: true, createdAt: true }
    });
    res.json({ users });
  } catch (e) {
    next(e);
  }
});

router.patch('/users/:id/status', ...adminOnly, async (req, res, next) => {
  try {
    const prisma = getPrisma();
    const { isActive } = req.body || {};
    if (typeof isActive !== 'boolean') return res.status(400).json({ message: 'isActive must be boolean' });

    const updated = await prisma.user.update({
      where: { id: req.params.id },
      data: { isActive },
      select: { id: true, name: true, email: true, role: true, isActive: true }
    });

    await createNotification('USER_STATUS', `تم ${isActive ? 'تفعيل' : 'تعطيل'} المستخدم: ${updated.email}`);
    res.json({ user: updated });
  } catch (e) {
    next(e);
  }
});

router.get('/products', ...adminOnly, async (_req, res, next) => {
  try {
    const prisma = getPrisma();
    await ensureAgriTables(prisma);
    const products = await prisma.$queryRawUnsafe(`
      SELECT p.*, u."name" as ownerName, u."email" as ownerEmail,
        COALESCE(AVG(r."rating"), 0) as ratingAvg,
        COUNT(r."id") as reviewsCount
      FROM "AgriProduct" p
      LEFT JOIN "User" u ON u."id" = p."ownerId"
      LEFT JOIN "AgriProductReview" r ON r."productId" = p."id"
      GROUP BY p."id"
      ORDER BY p."createdAt" DESC
    `);
    res.json({
      products: products.map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        imageUrl: p.imageUrl,
        description: p.description,
        marketPrice: p.marketPrice,
        quantityText: p.quantityText,
        annualProduction: p.annualProduction,
        annualTrade: p.annualTrade,
        annualProductionUnit: p.annualProductionUnit,
        annualTradeUnit: p.annualTradeUnit,
        featured: Boolean(p.featured),
        createdAt: p.createdAt,
        owner: { name: p.ownerName || 'غير معروف', email: p.ownerEmail || '-' },
        ratingAvg: Number(Number(p.ratingAvg || 0).toFixed(2)),
        reviewsCount: Number(p.reviewsCount || 0)
      }))
    });
  } catch (e) {
    next(e);
  }
});

router.patch('/products/:id', ...adminOnly, async (req, res, next) => {
  try {
    const prisma = getPrisma();
    await ensureAgriTables(prisma);
    const allowed = ['name', 'category', 'imageUrl', 'description', 'marketPrice', 'quantityText', 'annualProduction', 'annualTrade', 'annualProductionUnit', 'annualTradeUnit', 'featured'];
    const currentRows = await prisma.$queryRawUnsafe(`SELECT * FROM "AgriProduct" WHERE "id" = ? LIMIT 1`, req.params.id);
    if (!currentRows[0]) return res.status(404).json({ message: 'المنتج غير موجود' });
    const current = currentRows[0];
    const data = {};
    for (const key of allowed) {
      if (Object.prototype.hasOwnProperty.call(req.body || {}, key)) data[key] = key === 'featured' ? (toBool(req.body[key]) ? 1 : 0) : String(req.body[key] ?? '').trim();
    }
    const nextData = { ...current, ...data };
    await prisma.$executeRawUnsafe(
      `UPDATE "AgriProduct" SET "name"=?, "category"=?, "imageUrl"=?, "description"=?, "marketPrice"=?, "quantityText"=?, "annualProduction"=?, "annualTrade"=?, "annualProductionUnit"=?, "annualTradeUnit"=?, "featured"=? WHERE "id"=?`,
      nextData.name,
      nextData.category,
      nextData.imageUrl,
      nextData.description,
      nextData.marketPrice,
      nextData.quantityText,
      nextData.annualProduction,
      nextData.annualTrade,
      nextData.annualProductionUnit,
      nextData.annualTradeUnit,
      toBool(nextData.featured) ? 1 : 0,
      req.params.id
    );
    await createNotification('AGRI_PRODUCT_UPDATED', `تم تعديل المنتج: ${nextData.name}`);
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

router.delete('/products/:id', ...adminOnly, async (req, res, next) => {
  try {
    const prisma = getPrisma();
    await ensureAgriTables(prisma);
    await prisma.$executeRawUnsafe(`DELETE FROM "AgriProductReview" WHERE "productId" = ?`, req.params.id);
    await prisma.$executeRawUnsafe(`DELETE FROM "AgriProduct" WHERE "id" = ?`, req.params.id);
    await createNotification('AGRI_PRODUCT_DELETED', 'تم حذف منتج زراعي من لوحة التحكم');
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

router.patch('/initiatives/:id/status', ...adminOnly, async (req, res, next) => {
  try {
    const prisma = getPrisma();
    const status = req.body?.status === 'CLOSED' ? 'CLOSED' : 'OPEN';
    const initiative = await prisma.initiative.update({ where: { id: req.params.id }, data: { status } });
    await createNotification('INITIATIVE_STATUS', `تم تغيير حالة المبادرة: ${initiative.title}`);
    res.json({ initiative });
  } catch (e) {
    next(e);
  }
});

router.get('/reviews', ...adminOnly, async (_req, res, next) => {
  try {
    const prisma = getPrisma();
    await ensureAgriTables(prisma);
    const initiativeReviews = await prisma.initiativeReview.findMany({
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { id: true, name: true, email: true } }, initiative: { select: { id: true, title: true } } }
    });
    const productReviews = await prisma.$queryRawUnsafe(`
      SELECT r."id", r."rating", r."comment", r."createdAt",
             u."id" as userId, u."name" as userName, u."email" as userEmail,
             p."id" as productId, p."name" as productName
      FROM "AgriProductReview" r
      LEFT JOIN "User" u ON u."id" = r."userId"
      LEFT JOIN "AgriProduct" p ON p."id" = r."productId"
      ORDER BY r."createdAt" DESC
    `);

    res.json({
      reviews: [
        ...initiativeReviews.map((r) => ({
          id: r.id,
          type: 'initiative',
          targetId: r.initiativeId,
          targetTitle: r.initiative?.title || 'مبادرة',
          rating: r.rating,
          comment: r.comment,
          createdAt: r.createdAt,
          user: r.user
        })),
        ...productReviews.map((r) => ({
          id: r.id,
          type: 'product',
          targetId: r.productId,
          targetTitle: r.productName || 'منتج',
          rating: Number(r.rating),
          comment: r.comment,
          createdAt: r.createdAt,
          user: { id: r.userId, name: r.userName || 'مستخدم', email: r.userEmail || '-' }
        }))
      ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    });
  } catch (e) {
    next(e);
  }
});

router.delete('/reviews/:type/:id', ...adminOnly, async (req, res, next) => {
  try {
    const prisma = getPrisma();
    const table = req.params.type === 'product' ? 'AgriProductReview' : 'InitiativeReview';
    if (table === 'AgriProductReview') await ensureAgriTables(prisma);
    await prisma.$executeRawUnsafe(`DELETE FROM "${table}" WHERE "id" = ?`, req.params.id);
    await createNotification('REVIEW_DELETED', 'تم حذف تعليق/تقييم من لوحة التحكم');
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

router.get('/initiatives/all', ...adminOnly, async (_req, res, next) => {
  try {
    const prisma = getPrisma();
    const initiatives = await prisma.initiative.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        owner: { select: { id: true, name: true, email: true } },
        joins: { select: { id: true } },
        reviews: { select: { rating: true } }
      }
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
