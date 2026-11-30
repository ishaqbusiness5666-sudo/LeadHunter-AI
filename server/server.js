import 'dotenv/config';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';

import { connectDB } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import searchRoutes from './routes/searchRoutes.js';
import leadRoutes from './routes/leadRoutes.js';
import analyzerRoutes from './routes/analyzerRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import exportRoutes from './routes/exportRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

app.set('trust proxy', 1);
app.use(helmet());
app.use(
  cors({
    origin: [CLIENT_URL, 'http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
    exposedHeaders: ['Content-Disposition', 'X-Excluded-Count'],
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 600,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests. Please try again later.' },
});
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many authentication attempts. Please try again later.' },
});

app.get('/api/health', (_req, res) => {
  const demoData =
    process.env.ALLOW_DEMO_DATA === 'true' ||
    (process.env.NODE_ENV !== 'production' && process.env.ALLOW_DEMO_DATA !== 'false');
  res.json({ status: 'ok', demoData });
});

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/search', apiLimiter, searchRoutes);
app.use('/api/leads', apiLimiter, leadRoutes);
app.use('/api/analyzer', apiLimiter, analyzerRoutes);
app.use('/api/ai', apiLimiter, aiRoutes);
app.use('/api/export', apiLimiter, exportRoutes);
app.use('/api/dashboard', apiLimiter, dashboardRoutes);

app.use(notFound);
app.use(errorHandler);

export const start = async () => {
  await connectDB();
  const server = app.listen(PORT, () =>
    console.log(`LeadHunter AI API listening on port ${PORT}`)
  );
  return server;
};

const isDirectRun =
  process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];

if (isDirectRun) {
  start().catch((err) => {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  });
}

export default app;
