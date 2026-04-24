import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/utils/crypto.js';

const prisma = new PrismaClient();

async function upsertUser({ name, email, password, role = 'USER' }) {
  const lower = email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email: lower } });
  if (existing) return existing;
  return prisma.user.create({
    data: {
      name,
      email: lower,
      passwordHash: await hashPassword(password),
      role,
      isActive: true
    }
  });
}

async function main() {
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@agri.local').toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'admin123';

  const admin = await upsertUser({ name: 'مشرف المنصة', email: adminEmail, password: adminPassword, role: 'ADMIN' });

  // Demo users
  const users = await Promise.all([
    upsertUser({ name: 'أحمد المصري', email: 'ahmed@example.com', password: 'password123' }),
    upsertUser({ name: 'منة الله', email: 'menna@example.com', password: 'password123' }),
    upsertUser({ name: 'كريم عبد الله', email: 'karim@example.com', password: 'password123' }),
    upsertUser({ name: 'سارة حسن', email: 'sara@example.com', password: 'password123' }),
    upsertUser({ name: 'محمود علي', email: 'mahmoud@example.com', password: 'password123' })
  ]);

  const existing = await prisma.initiative.count();
  if (existing === 0) {
    const initiatives = await prisma.initiative.createMany({
      data: [
        {
          title: 'مبادرة الخير',
          summary: 'مبادرة لدعم المزارعين الصغار وتوفير مستلزمات زراعية بأسعار مخفضة.',
          description:
            'هدفنا نكون سند للمزارعين الصغار في القرى عن طريق توفير بذور وأسمدة موثوقة، مع إرشاد زراعي مبسط. ' +
            'بنشتغل مع متطوعين وخبراء زراعة علشان نضمن أفضل نتيجة، ونقيس الأثر بعد كل دورة دعم.',
          location: 'المنيا',
          durationM: 90,
          initiativeType: 'دعم مجتمعي',
          sector: 'الزراعة',
          impact: 'رفع إنتاجية المحاصيل وتحسين دخل الأسر',
          ownerId: admin.id
        },
        {
          title: 'مبادرة الإحسان',
          summary: 'حملات توعية للري الحديث وترشيد استهلاك المياه في الأراضي الزراعية.',
          description:
            'ورش عمل تطبيقية للري بالتنقيط والري المحوري، مع زيارات ميدانية لأمثلة ناجحة. ' +
            'المبادرة بتستهدف تقليل فاقد المياه، وتحسين جودة التربة، وزيادة العائد للمزارع.',
          location: 'الفيوم',
          durationM: 120,
          initiativeType: 'توعية',
          sector: 'الاستدامة',
          impact: 'ترشيد المياه وتقليل الهدر',
          ownerId: admin.id
        },
        {
          title: 'مبادرة شباب المستقبل',
          summary: 'تدريب شباب القرى على الزراعة الحديثة وريادة الأعمال الزراعية.',
          description:
            'برنامج تدريبي مكثف (محاضرات + تطبيق عملي) عن الزراعة الذكية، البيوت المحمية، التسويق الزراعي، ' +
            'وكيفية إطلاق مشروع صغير من الصفر. بنوفر مواد تدريبية وشهادات مشاركة.',
          location: 'الشرقية',
          durationM: 150,
          initiativeType: 'تدريب',
          sector: 'التنمية',
          impact: 'تأهيل شباب قادر على تطوير القطاع الزراعي',
          ownerId: admin.id
        },
        {
          title: 'مبادرة مصر الأمل',
          summary: 'حملة تشجير وتجميل مداخل القرى والطرق الزراعية.',
          description:
            'بنزرع أشجار ظل ونباتات زينة على مداخل القرى والطرق الزراعية بالتنسيق مع الأهالي. ' +
            'المبادرة بتحسن جودة الهواء وبتقلل آثار التصحر، وكمان بتضيف لمسة جمال للبيئة.',
          location: 'القليوبية',
          durationM: 60,
          initiativeType: 'تشجير',
          sector: 'البيئة',
          impact: 'زيادة الغطاء الأخضر وتحسين جودة الهواء',
          ownerId: admin.id
        },
        {
          title: 'حملة تدوير المخلفات الزراعية',
          summary: 'تحويل المخلفات الزراعية إلى سماد عضوي بدل الحرق.',
          description:
            'بنساعد المزارعين يجمعوا المخلفات الزراعية ويفرزوا النوعيات المختلفة، وبعد كده بنعملها كومبوست عالي الجودة. ' +
            'ده بيحافظ على الهواء من التلوث وبيحسن خصوبة التربة.',
          location: 'الدقهلية',
          durationM: 180,
          initiativeType: 'تدوير',
          sector: 'الاستدامة',
          impact: 'تقليل التلوث وتحسين خصوبة التربة',
          ownerId: admin.id
        },
        {
          title: 'مبادرة حماية النحل',
          summary: 'حماية خلايا النحل ودعم المربين وتوعية بمخاطر المبيدات.',
          description:
            'النحل عنصر أساسي في تلقيح النباتات. المبادرة بتقدم إرشادات لتقليل استخدام المبيدات الضارة، ' +
            'وتوفير بدائل آمنة، ودعم مربّي النحل بتجهيزات بسيطة.',
          location: 'أسيوط',
          durationM: 75,
          initiativeType: 'حماية الحياة البرية',
          sector: 'البيئة',
          impact: 'رفع معدلات التلقيح وزيادة الإنتاج',
          ownerId: admin.id
        },
        {
          title: 'مبادرة نقطة مياه',
          summary: 'تركيب نقاط ري بالتنقيط للمزارع الصغيرة في المناطق الأكثر احتياجًا.',
          description:
            'بننفذ نقاط ري بالتنقيط منخفضة التكلفة للمزارع الصغيرة علشان نقلل الهدر ونزود كفاءة الاستخدام. ' +
            'بنبدأ بمعاينة الأرض وتحديد الاحتياج، وبعدين تنفيذ وتجربة وتشغيل.',
          location: 'بني سويف',
          durationM: 110,
          initiativeType: 'تنفيذ ميداني',
          sector: 'الزراعة',
          impact: 'خفض استهلاك المياه وزيادة الإنتاجية',
          ownerId: admin.id
        },
        {
          title: 'مبادرة الشتلة',
          summary: 'توزيع شتلات مجانية وتشجيع الزراعة المنزلية.',
          description:
            'بنوزع شتلات (ريحان، نعناع، طماطم، فلفل) ونشرح طريقة العناية البسيطة. الهدف إن كل بيت يزرع جزء صغير ' +
            'ويستفيد غذائيًا، وكمان يشارك في زيادة المساحات الخضراء.',
          location: 'الجيزة',
          durationM: 45,
          initiativeType: 'مجتمعية',
          sector: 'التنمية',
          impact: 'تعزيز الزراعة المنزلية وتحسين الوعي',
          ownerId: users[1].id
        }
      ]
    });

    // Fetch IDs for reviews/joins
    const all = await prisma.initiative.findMany({ orderBy: { createdAt: 'asc' } });
    const byTitle = Object.fromEntries(all.map(i => [i.title, i]));

    const comments = [
      { u: users[0], t: 'مبادرة الخير', r: 5, c: 'شغل ممتاز.. ربنا يبارك لكم 👏' },
      { u: users[1], t: 'مبادرة الخير', r: 4, c: 'عاش ولاد مصر.. مبادرة محترمة جدًا.' },
      { u: users[2], t: 'مبادرة مصر الأمل', r: 5, c: 'مصر بيكم أقوى وأجمل والله ❤️' },
      { u: users[3], t: 'مبادرة الإحسان', r: 4, c: 'هل ينفع أساهم بمعدات ري؟' },
      { u: users[4], t: 'مبادرة شباب المستقبل', r: 5, c: 'فكرة جامدة.. ازاي اقدر انضم لمبادرة؟' },
      { u: users[0], t: 'حملة تدوير المخلفات الزراعية', r: 5, c: 'دي أهم مبادرة.. بلاش حرق مخلفات تاني.' },
      { u: users[2], t: 'مبادرة نقطة مياه', r: 4, c: 'حلوة جدًا.. يا ريت تتوسعوا في القرى.' },
      { u: users[3], t: 'مبادرة الشتلة', r: 5, c: 'حسيت فعلاً إني قادر أزرع في البيت.. شكراً 💚' }
    ];

    for (const x of comments) {
      const init = byTitle[x.t];
      if (!init) continue;
      await prisma.initiativeReview.upsert({
        where: { userId_initiativeId: { userId: x.u.id, initiativeId: init.id } },
        update: { rating: x.r, comment: x.c },
        create: { userId: x.u.id, initiativeId: init.id, rating: x.r, comment: x.c }
      });
    }

    // Join some initiatives
    const joins = [
      [users[0], 'مبادرة الخير'],
      [users[1], 'مبادرة الخير'],
      [users[2], 'مبادرة مصر الأمل'],
      [users[3], 'مبادرة الإحسان'],
      [users[4], 'مبادرة شباب المستقبل'],
      [users[0], 'حملة تدوير المخلفات الزراعية'],
      [users[2], 'مبادرة نقطة مياه']
    ];
    for (const [u, title] of joins) {
      const init = byTitle[title];
      if (!init) continue;
      await prisma.initiativeJoin.upsert({
        where: { userId_initiativeId: { userId: u.id, initiativeId: init.id } },
        update: {},
        create: { userId: u.id, initiativeId: init.id }
      });
    }

    // Update participants = count of joins
    for (const i of all) {
      const count = await prisma.initiativeJoin.count({ where: { initiativeId: i.id } });
      await prisma.initiative.update({ where: { id: i.id }, data: { participants: count } });
    }
  }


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
  await prisma.$executeRawUnsafe(`CREATE UNIQUE INDEX IF NOT EXISTS "AgriProductReview_userId_productId_key" ON "AgriProductReview"("userId","productId")`);

  const productCountRows = await prisma.$queryRawUnsafe(`SELECT COUNT(*) as count FROM "AgriProduct"`);
  const existingProducts = Number(productCountRows[0]?.count || 0);
  if (existingProducts === 0) {
    const defaultProducts = [
      {
        id: `agri_${Date.now()}_1`,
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
        ownerId: admin.id
      },
      {
        id: `agri_${Date.now()}_2`,
        name: 'القمح',
        category: 'حبوب',
        imageUrl: '/images/agri-wheat.jpg',
        description: 'القمح من أهم المحاصيل الغذائية في مصر ويدخل بشكل أساسي في إنتاج الخبز والدقيق ومنتجات غذائية كثيرة. لذلك يحظى باهتمام كبير في التوسع الرأسي وزيادة الإنتاجية وتحسين التقاوي ومواعيد الزراعة.',
        marketPrice: 'سعره المحلي يرتبط بموسم التوريد والأسعار الإرشادية الحكومية',
        quantityText: 'يتوفر بكميات كبيرة داخل السوق المحلي خلال موسم الحصاد والتوريد',
        annualProduction: '9300000',
        annualTrade: '13000000',
        annualProductionUnit: 'طن تقريباً سنوياً',
        annualTradeUnit: 'طن واردات/تداول لتغطية الاستهلاك في موسم 2025/2026',
        featured: 1,
        ownerId: admin.id
      },
      {
        id: `agri_${Date.now()}_3`,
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
        ownerId: admin.id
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
  }


  await prisma.notification.create({
    data: { type: 'SEED', title: 'تم تجهيز بيانات تجريبية غنية للمشروع' }
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
    console.log('Seed completed');
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
