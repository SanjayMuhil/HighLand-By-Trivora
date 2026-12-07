// SECURITY WARNING: Demo role-by-email authentication is NOT secure
// and MUST be replaced with real server-side authentication before going live.

import { IS_DEMO_MODE, SHOW_DEMO_HINT, SITE_CONFIG } from '@/src/config';
import { User } from '@/lib/types';

export const ADMIN_DEMO_EMAIL = 'highland@admin.com';
export const DEMO_USER_EMAIL = 'highland@gmail.com';
export const DEMO_SESSION_KEY = 'hbt_demo_session_v1';
export const DEMO_AUTH_HINT_TEXT =
  'Demo mode: use highland@admin.com for admin, any other email for a user.';

export function shouldShowDemoHint(): boolean {
  return IS_DEMO_MODE && SHOW_DEMO_HINT;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(email));
}

export function resolveDemoRole(email: string): 'USER' | 'ADMIN' {
  return normalizeEmail(email) === ADMIN_DEMO_EMAIL ? 'ADMIN' : 'USER';
}

export function deriveDisplayName(email: string, explicitName?: string): string {
  if (explicitName && explicitName.trim().length >= 2) {
    return explicitName.trim();
  }
  const clean = normalizeEmail(email);
  if (clean === ADMIN_DEMO_EMAIL) return `${SITE_CONFIG.propertyName} Admin`;
  if (clean === DEMO_USER_EMAIL) return 'Demo User';
  const localPart = clean.split('@')[0] || 'Guest';
  return localPart
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function isAdminUser(user: Pick<User, 'role'> | null | undefined): boolean {
  return user?.role === 'ADMIN';
}

export function canOpenAdminDashboard(user: Pick<User, 'role'> | null | undefined): boolean {
  return isAdminUser(user);
}
