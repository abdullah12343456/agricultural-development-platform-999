import express from 'express';
import { getPrisma } from '../db/prisma.js';
import { hashPassword, verifyPassword, makeOpaqueToken, sha256 } from '../utils/crypto.js';
import { signAccessToken } from '../utils/jwt.js';

const router = express.Router();

function bad(res, message, details) {
  return res.status(400).json({ message, ...(details ? { details } : {}) });
}

function parseRefreshDays() {
  const days = Number(process.env.JWT_REFRESH_EXPIRES_IN_DAYS || 30);
  return Number.isFinite(days) && days > 0 ? days : 30;
}

router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {};
    if (!name || typeof name !== 'string' || name.trim().length < 2) return bad(res, 'Invalid name');
    if (!email || typeof email !== 'string' || !email.includes('@')) return bad(res, 'Invalid email');
    if (!password || typeof password !== 'string' || password.length < 6) return bad(res, 'Password must be at least 6 chars');

    const prisma = getPrisma();
    const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (existing) return bad(res, 'Email already exists');

    const isAdmin = (process.env.ADMIN_EMAIL || '').toLowerCase() === email.toLowerCase();
    const passwordHash = await hashPassword(password);

    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: email.toLowerCase(),
        passwordHash,
        role: isAdmin ? 'ADMIN' : 'USER'
      },
      select: { id: true, name: true, email: true, role: true, isActive: true, createdAt: true }
    });

    res.status(201).json({ user });
  } catch (e) {
    next(e);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || typeof email !== 'string') return bad(res, 'Invalid email');
    if (!password || typeof password !== 'string') return bad(res, 'Invalid password');

    const prisma = getPrisma();
    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (!user || !user.isActive) return res.status(401).json({ message: 'Invalid credentials' });

    const ok = await verifyPassword(password, user.passwordHash);
    if (!ok) return res.status(401).json({ message: 'Invalid credentials' });

    const accessToken = signAccessToken({ sub: user.id, role: user.role });

    const refreshToken = makeOpaqueToken();
    const tokenHash = sha256(refreshToken);
    const days = parseRefreshDays();
    const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

    await prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt
      }
    });

    res.json({
      accessToken,
      refreshToken,
      user: { id: user.id, name: user.name, email: user.email, role: user.role }
    });
  } catch (e) {
    next(e);
  }
});

router.post('/refresh', async (req, res, next) => {
  try {
    const { refreshToken } = req.body || {};
    if (!refreshToken || typeof refreshToken !== 'string') return bad(res, 'Invalid refreshToken');

    const prisma = getPrisma();
    const tokenHash = sha256(refreshToken);
    const stored = await prisma.refreshToken.findFirst({
      where: { tokenHash },
      include: { user: { select: { id: true, role: true, isActive: true } } }
    });

    if (!stored) return res.status(401).json({ message: 'Invalid refresh token' });
    if (stored.revokedAt) return res.status(401).json({ message: 'Refresh token revoked' });
    if (stored.expiresAt.getTime() < Date.now()) return res.status(401).json({ message: 'Refresh token expired' });
    if (!stored.user.isActive) return res.status(401).json({ message: 'Unauthorized' });

    const accessToken = signAccessToken({ sub: stored.user.id, role: stored.user.role });
    res.json({ accessToken });
  } catch (e) {
    next(e);
  }
});

router.post('/logout', async (req, res, next) => {
  try {
    const { refreshToken } = req.body || {};
    if (!refreshToken || typeof refreshToken !== 'string') return bad(res, 'Invalid refreshToken');

    const prisma = getPrisma();
    const tokenHash = sha256(refreshToken);
    await prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() }
    });

    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

export default router;
