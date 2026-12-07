import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { env } from '../config/env';

const PRIVATE_ROOT = path.resolve(process.cwd(), 'private_storage');

async function ensureDir(subDir: string): Promise<string> {
  const dir = path.join(PRIVATE_ROOT, subDir);
  await fs.mkdir(dir, { recursive: true });
  return dir;
}

export async function savePrivateUpload(params: {
  folder: 'proofs' | 'invoices' | 'receipts';
  fileName: string;
  buffer: Buffer;
  contentType: string;
}): Promise<string> {
  const safeName = params.fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const relativeKey = `${params.folder}/${safeName}`;

  if (
    env.STORAGE_PROVIDER === 'supabase' &&
    env.SUPABASE_URL &&
    env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    const uploadUrl = `${env.SUPABASE_URL.replace(/\/$/, '')}/storage/v1/object/${env.SUPABASE_STORAGE_BUCKET}/${relativeKey}`;
    const res = await fetch(uploadUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
        'Content-Type': params.contentType,
        'x-upsert': 'true',
      },
      body: new Uint8Array(params.buffer),
    });
    if (!res.ok) {
      throw new Error(`Supabase private storage upload failed (${res.status})`);
    }
    return `supabase://${env.SUPABASE_STORAGE_BUCKET}/${relativeKey}`;
  }

  const dir = await ensureDir(params.folder);
  const fullPath = path.join(dir, safeName);
  await fs.writeFile(fullPath, params.buffer);
  return relativeKey;
}

export async function readPrivateFileBuffer(storedPath: string): Promise<Buffer> {
  if (storedPath.startsWith('supabase://') && env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY) {
    const withoutScheme = storedPath.replace('supabase://', '');
    const slashIdx = withoutScheme.indexOf('/');
    const bucket = withoutScheme.slice(0, slashIdx);
    const objectKey = withoutScheme.slice(slashIdx + 1);
    const dlUrl = `${env.SUPABASE_URL.replace(/\/$/, '')}/storage/v1/object/authenticated/${bucket}/${objectKey}`;
    const res = await fetch(dlUrl, {
      headers: { Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` },
    });
    if (!res.ok) throw new Error(`Unable to read Supabase object (${res.status})`);
    return Buffer.from(await res.arrayBuffer());
  }

  const safeResolved = path.resolve(PRIVATE_ROOT, storedPath);
  if (!safeResolved.startsWith(PRIVATE_ROOT)) {
    throw new Error('Invalid storage path');
  }
  return fs.readFile(safeResolved);
}

/**
 * Generates short-lived HMAC-signed query parameters for private file downloads / previews.
 */
export function createSignedProofQuery(paymentId: string, ttlSeconds = 300): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = `${paymentId}:${exp}`;
  const sig = crypto.createHmac('sha256', env.JWT_SECRET).update(payload).digest('hex');
  return `exp=${exp}&sig=${sig}`;
}

export function verifySignedProofQuery(paymentId: string, expStr: string, sigStr: string): boolean {
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
    return false;
  }
  const expected = crypto
    .createHmac('sha256', env.JWT_SECRET)
    .update(`${paymentId}:${exp}`)
    .digest('hex');

  const a = Buffer.from(sigStr);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
