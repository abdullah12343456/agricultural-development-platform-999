import express from 'express';
import { getPrisma } from '../db/prisma.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';

const router = express.Router();

router.get('/', requireAuth, async (_req, res, next) => {
  try {
    const prisma = getPrisma();
    const notifications = await prisma.notification.findMany({
      orderBy: { createdAt: 'desc' },
      take: 30
    });
    res.json({ notifications });
  } catch (e) {
    next(e);
  }
});

// Optional: admin can create a custom notification
router.post('/', requireAuth, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const prisma = getPrisma();
    const { type, title } = req.body || {};
    if (!type || !title) return res.status(400).json({ message: 'type and title are required' });
    const created = await prisma.notification.create({
      data: { type: String(type), title: String(title) }
    });
    res.status(201).json({ notification: created });
  } catch (e) {
    next(e);
  }
});

export default router;
