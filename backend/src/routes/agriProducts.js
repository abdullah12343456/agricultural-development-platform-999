import express from 'express';
import { nanoid } from 'nanoid';
import { getPrisma } from '../db/prisma.js';
import { requireAuth } from '../middleware/requireAuth.js';

const router = express.Router();
let prepared = false;

function parseRating(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.max(1, Math.min(5, Math.round(n)));
}

function mapProductRow(row) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    imageUrl: row.imageUrl,
    description: row.description,
    marketPrice: row.marketPrice,
    quantityText: row.quantityText,
    annualProduction: row.annualProduction,
    annualTrade: row.annualTrade,
    annualProductionUnit: row.annualProductionUnit,
    annualTradeUnit: row.annualTradeUnit,
    featured: Boolean(row.featured),
    createdAt: row.createdAt,
    owner: row.ownerId ? { id: row.ownerId, name: row.ownerName || 'مستخدم المنصة' } : null,
    ratingAvg: Number(Number(row.ratingAvg || 0).toFixed(2)),
    reviewsCount: Number(row.reviewsCount || 0)
  };
}

async function ensurePrepared() {
  if (prepared) return;
  const prisma = getPrisma();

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

  await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "AgriProduct_featured_idx" ON "AgriProduct"("featured")`);
  await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "AgriProduct_category_idx" ON "AgriProduct"("category")`);
  await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "AgriProduct_ownerId_idx" ON "AgriProduct"("ownerId")`);
  await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "AgriProductReview_productId_idx" ON "AgriProductReview"("productId")`);
  await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "AgriProductReview_userId_idx" ON "AgriProductReview"("userId")`);
  await prisma.$executeRawUnsafe(`CREATE UNIQUE INDEX IF NOT EXISTS "AgriProductReview_userId_productId_key" ON "AgriProductReview"("userId","productId")`);

  const [{ count }] = await prisma.$queryRawUnsafe(`SELECT COUNT(*) as count FROM "AgriProduct"`);
  if (Number(count) === 0) {
    const users = await prisma.$queryRawUnsafe(`SELECT id, name FROM "User" ORDER BY "createdAt" ASC LIMIT 4`);
    if (users.length > 0) {
      const ownerId = users[0].id;
      const defaultProducts = [
        {
          id: nanoid(),
          name: 'القطن المصري',
          category: 'محاصيل استراتيجية',
          imageUrl: '/images/agri-cotton.jpg',
          description: 'القطن المصري من أشهر المحاصيل عالية الجودة، ويتميز بطول التيلة والنعومة والقيمة التصديرية العالية. يستخدم في صناعة الغزل والنسيج والملابس والمفروشات، ويمثل رمزًا تاريخيًا مهمًا للزراعة المصرية.',
          marketPrice: 'سعره يتغير حسب الجودة والرتبة والمزاد المحلي',
          quantityText: 'تتوافر كميات موسمية بحسب مواعيد الجني والتداول',
          annualProduction: '310000',
          annualTrade: '15106',
          annualProductionUnit: 'بالة تقريباً سنوياً',
          annualTradeUnit: 'طن أقمشة قطنية مُصدّرة في أول 4 شهور من موسم 2024/2025',
          featured: 1,
          ownerId
        },
        {
          id: nanoid(),
          name: 'القمح',
          category: 'حبوب',
          imageUrl: '/images/agri-wheat.jpg',
          description: 'القمح من أهم المحاصيل الغذائية في مصر ويدخل بشكل أساسي في إنتاج الخبز والدقيق ومنتجات غذائية كثيرة. لذلك يحظى باهتمام كبير في التوسع الرأسي وزيادة الإنتاجية وتحسين التقاوي ومواعيد الزراعة.',
          marketPrice: 'سعره المحلي يرتبط بموسم التوريد والأسعار الإرشادية الحكومية',
          quantityText: 'يتوفر بكميات كبيرة داخل السوق المحلي خلال موسم الحصاد والتوريد',
          annualProduction: '9300000',
          annualTrade: '13000000',
          annualProductionUnit: 'طن تقريباً سنوياً',
          annualTradeUnit: 'طن واردات / تداول لتغطية الاستهلاك في موسم 2025/2026',
          featured: 1,
          ownerId
        },
        {
          id: nanoid(),
          name: 'الموالح',
          category: 'فاكهة',
          imageUrl: '/images/agri-oranges.jpg',
          description: 'الموالح المصرية وعلى رأسها البرتقال من أهم محاصيل الفاكهة في مصر، وتتميز بجودة مرتفعة وقدرة كبيرة على التصدير لأسواق كثيرة حول العالم. كما تدخل في العصائر والتصنيع الغذائي وتحقق قيمة اقتصادية مهمة.',
          marketPrice: 'سعرها يختلف حسب الصنف والحجم وموسم التصدير',
          quantityText: 'متوفرة بكميات كبيرة في السوق المحلي والتصديري',
          annualProduction: '4000000',
          annualTrade: '1900000',
          annualProductionUnit: 'طن برتقال تقريباً سنوياً',
          annualTradeUnit: 'طن صادرات تقريباً في موسم 2025/2026',
          featured: 1,
          ownerId
        }
      ];

      for (const product of defaultProducts) {
        await prisma.$executeRawUnsafe(
          `INSERT INTO "AgriProduct" ("id","name","category","imageUrl","description","marketPrice","quantityText","annualProduction","annualTrade","annualProductionUnit","annualTradeUnit","featured","ownerId") VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
          product.id,
          product.name,
          product.category,
          product.imageUrl,
          product.description,
          product.marketPrice,
          product.quantityText,
          product.annualProduction,
          product.annualTrade,
          product.annualProductionUnit,
          product.annualTradeUnit,
          product.featured,
          product.ownerId
        );
      }

      const reviewSeeds = [
        { userId: users[0]?.id, productId: defaultProducts[0].id, rating: 5, comment: 'محصول مهم جداً وجودته معروفة عالمياً.' },
        { userId: users[1]?.id, productId: defaultProducts[1].id, rating: 5, comment: 'من أهم المحاصيل الاستراتيجية في مصر.' },
        { userId: users[2]?.id, productId: defaultProducts[2].id, rating: 4, comment: 'الموالح المصرية ممتازة جداً للتصدير.' },
        { userId: users[3]?.id || users[0]?.id, productId: defaultProducts[2].id, rating: 5, comment: 'البيانات منظمة والشكل جميل.' }
      ].filter((item) => item.userId);

      for (const review of reviewSeeds) {
        await prisma.$executeRawUnsafe(
          `INSERT OR IGNORE INTO "AgriProductReview" ("id","rating","comment","userId","productId") VALUES (?,?,?,?,?)`,
          nanoid(),
          review.rating,
          review.comment,
          review.userId,
          review.productId
        );
      }
    }
  }

  prepared = true;
}

async function fetchProducts(whereSql = '', params = []) {
  const prisma = getPrisma();
  const rows = await prisma.$queryRawUnsafe(
    `
      SELECT
        p."id",
        p."name",
        p."category",
        p."imageUrl",
        p."description",
        p."marketPrice",
        p."quantityText",
        p."annualProduction",
        p."annualTrade",
        p."annualProductionUnit",
        p."annualTradeUnit",
        p."featured",
        p."ownerId",
        p."createdAt",
        u."name" as ownerName,
        COALESCE(AVG(r."rating"), 0) as ratingAvg,
        COUNT(r."id") as reviewsCount
      FROM "AgriProduct" p
      LEFT JOIN "User" u ON u."id" = p."ownerId"
      LEFT JOIN "AgriProductReview" r ON r."productId" = p."id"
      ${whereSql}
      GROUP BY p."id"
      ORDER BY p."featured" DESC, p."createdAt" DESC
    `,
    ...params
  );
  return rows.map(mapProductRow);
}

router.get('/public', async (_req, res, next) => {
  try {
    await ensurePrepared();
    const products = await fetchProducts();
    res.json({ products });
  } catch (e) {
    next(e);
  }
});

router.get('/featured', async (_req, res, next) => {
  try {
    await ensurePrepared();
    const products = await fetchProducts('WHERE p."featured" = 1');
    res.json({ products });
  } catch (e) {
    next(e);
  }
});

router.get('/public/:id', async (req, res, next) => {
  try {
    await ensurePrepared();
    const prisma = getPrisma();
    const products = await fetchProducts('WHERE p."id" = ?', [req.params.id]);
    const product = products[0];
    if (!product) return res.status(404).json({ message: 'المنتج غير موجود' });

    const reviews = await prisma.$queryRawUnsafe(
      `
        SELECT r."id", r."rating", r."comment", r."createdAt", u."id" as userId, u."name" as userName
        FROM "AgriProductReview" r
        LEFT JOIN "User" u ON u."id" = r."userId"
        WHERE r."productId" = ?
        ORDER BY r."createdAt" DESC
      `,
      req.params.id
    );

    res.json({
      product,
      reviews: reviews.map((review) => ({
        id: review.id,
        rating: Number(review.rating),
        comment: review.comment,
        createdAt: review.createdAt,
        user: {
          id: review.userId,
          name: review.userName || 'مستخدم'
        }
      })),
      ratingAvg: product.ratingAvg,
      reviewsCount: product.reviewsCount
    });
  } catch (e) {
    next(e);
  }
});

router.post('/', requireAuth, async (req, res, next) => {
  try {
    await ensurePrepared();
    const prisma = getPrisma();
    const {
      name,
      category,
      imageUrl,
      description,
      marketPrice,
      quantityText,
      annualProduction,
      annualTrade,
      annualProductionUnit,
      annualTradeUnit,
      featured
    } = req.body || {};

    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return res.status(400).json({ message: 'اسم المنتج غير صالح' });
    }

    const id = nanoid();
    await prisma.$executeRawUnsafe(
      `INSERT INTO "AgriProduct" ("id","name","category","imageUrl","description","marketPrice","quantityText","annualProduction","annualTrade","annualProductionUnit","annualTradeUnit","featured","ownerId") VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      id,
      name.trim(),
      (category || 'محاصيل').toString().trim(),
      (imageUrl || '/images/agri-wheat.jpg').toString().trim(),
      (description || '').toString().trim(),
      (marketPrice || '').toString().trim(),
      (quantityText || '').toString().trim(),
      (annualProduction || '').toString().trim(),
      (annualTrade || '').toString().trim(),
      (annualProductionUnit || '').toString().trim(),
      (annualTradeUnit || '').toString().trim(),
      featured ? 1 : 0,
      req.user.id
    );

    await prisma.$executeRawUnsafe(
      `INSERT INTO "Notification" ("id","type","title","createdAt") VALUES (?,?,?,CURRENT_TIMESTAMP)`,
      nanoid(),
      'AGRI_PRODUCT_CREATED',
      `تمت إضافة منتج زراعي جديد: ${name.trim()}`
    );

    res.status(201).json({ ok: true, id });
  } catch (e) {
    next(e);
  }
});

router.post('/:id/review', requireAuth, async (req, res, next) => {
  try {
    await ensurePrepared();
    const prisma = getPrisma();
    const productId = req.params.id;
    const rating = parseRating(req.body?.rating);
    const comment = (req.body?.comment || '').toString().trim();

    const product = await prisma.$queryRawUnsafe(`SELECT "id", "name" FROM "AgriProduct" WHERE "id" = ? LIMIT 1`, productId);
    if (!product[0]) return res.status(404).json({ message: 'المنتج غير موجود' });
    if (!comment) return res.status(400).json({ message: 'اكتب تعليقك أولاً' });

    await prisma.$executeRawUnsafe(
      `
        INSERT INTO "AgriProductReview" ("id","rating","comment","userId","productId")
        VALUES (?,?,?,?,?)
        ON CONFLICT("userId","productId") DO UPDATE SET
          "rating"=excluded."rating",
          "comment"=excluded."comment"
      `,
      nanoid(),
      rating,
      comment,
      req.user.id,
      productId
    );

    await prisma.$executeRawUnsafe(
      `INSERT INTO "Notification" ("id","type","title","createdAt") VALUES (?,?,?,CURRENT_TIMESTAMP)`,
      nanoid(),
      'AGRI_PRODUCT_REVIEW',
      `تمت إضافة تقييم على المنتج: ${product[0].name}`
    );

    res.status(201).json({ ok: true });
  } catch (e) {
    next(e);
  }
});

export default router;
