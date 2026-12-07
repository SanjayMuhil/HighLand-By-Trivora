import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(16),
  JWT_EXPIRES_IN: z.string().default('7d'),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
  FRONTEND_URL: z.string().default('http://localhost:3000'),
  ADMIN_EMAIL: z.string().email().default('trivoraleisure@gmail.com'),
  ADMIN_PASSWORD: z.string().min(8).default('Admin@Trivora2026'),
  SMTP_HOST: z.string().default(''),
  SMTP_PORT: z.coerce.number().int().default(587),
  SMTP_SECURE: z
    .string()
    .default('false')
    .transform((v) => v === 'true'),
  SMTP_USER: z.string().default(''),
  SMTP_PASS: z.string().default(''),
  EMAIL_FROM: z.string().default('HighLand By Trivora <trivoraleisure@gmail.com>'),
  UPI_ID: z.string().default('trivoraleisure@okicici'),
  GSTIN: z.string().default('32AABCH0000A1Z5'),
  BOOKING_HOLD_MINUTES: z.coerce.number().int().positive().default(30),
  PAY_NOW_PERCENT: z.coerce.number().int().min(1).max(100).default(100),
  WEEKEND_DEAL_PERCENT: z.coerce.number().int().min(0).max(80).default(0),
  GST_LOW_SLAB_MAX_INR: z.coerce.number().int().positive().default(7500),
  GST_LOW_PCT: z.coerce.number().int().nonnegative().default(5),
  GST_HIGH_PCT: z.coerce.number().int().nonnegative().default(18),
  STORAGE_PROVIDER: z.enum(['local', 'supabase', 'blob']).default('local'),
  SUPABASE_URL: z.string().default(''),
  SUPABASE_SERVICE_ROLE_KEY: z.string().default(''),
  SUPABASE_STORAGE_BUCKET: z.string().default('payment-proofs'),
  BLOB_READ_WRITE_TOKEN: z.string().default(''),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid backend environment variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
