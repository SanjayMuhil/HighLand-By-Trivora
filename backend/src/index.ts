import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { env } from './config/env';
import { releaseExpiredHolds } from './lib/bookings';
import { errorHandler } from './middleware/errorHandler';
import adminRoutes from './routes/admin';
import authRoutes from './routes/auth';
import bookingRoutes from './routes/bookings';
import invoiceRoutes from './routes/invoices';
import paymentRoutes from './routes/payments';
import propertyRoutes from './routes/properties';
import reviewRoutes from './routes/reviews';
import siteRoutes from './routes/site';
import supportRoutes from './routes/support';
import wishlistRoutes from './routes/wishlists';

const app = express();

app.set('trust proxy', 1);
app.use(helmet());

const allowedOrigins = env.CORS_ORIGIN.split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Origin not allowed by CORS'));
      }
    },
    credentials: true,
  })
);

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 400,
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());
app.use('/api', apiLimiter);

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'highland-by-trivora-api',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/properties', propertyRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/wishlists', wishlistRoutes);
app.use('/api/support', supportRoutes);
app.use('/api/site', siteRoutes);

app.use(errorHandler);

const holdSweepTimer = setInterval(() => {
  releaseExpiredHolds().catch((err) => console.error('Hold sweep error:', err));
}, 60_000);
holdSweepTimer.unref();

if (require.main === module) {
  app.listen(env.PORT, () => {
    console.info(`HighLand By Trivora API running on http://localhost:${env.PORT}`);
  });
}

export default app;
