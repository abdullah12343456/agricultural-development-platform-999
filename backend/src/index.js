import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';

import authRouter from './routes/auth.js';
import initiativesRouter from './routes/initiatives.js';
import adminRouter from './routes/admin.js';
import notificationsRouter from './routes/notifications.js';
import agriProductsRouter from './routes/agriProducts.js';

const app = express();

app.use(cors({
  origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
  credentials: false
}));
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));

app.get('/health', (_req, res) => res.json({ ok: true }));

app.use('/auth', authRouter);
app.use('/initiatives', initiativesRouter);
app.use('/admin', adminRouter);
app.use('/notifications', notificationsRouter);
app.use('/agri-products', agriProductsRouter);

// 404
app.use((req, res) => {
  res.status(404).json({ message: 'Not Found' });
});

// error handler
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: 'Server error' });
});

const port = Number(process.env.PORT || 4000);
app.listen(port, () => {
  console.log(`API running on http://localhost:${port}`);
});
