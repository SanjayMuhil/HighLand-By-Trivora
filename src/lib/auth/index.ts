// SECURITY WARNING: Demo role-by-email / staff-name authentication is NOT secure
// and MUST be replaced with real server-side authentication before going live.

import { IS_DEMO_MODE, SHOW_DEMO_HINT } from '@/src/config';
import { User, UserRole } from '@/lib/types';

export const SUPER_ADMIN_DEMO_EMAIL = 'super@highland.com';
export const ADMIN_DEMO_EMAIL = 'highland@admin.com';
export const HOSPITALITY_DEMO_EMAIL = 'housekeeping@highland.com';
export const SECURITY_DEMO_EMAIL = 'security@highland.com';
export const DEMO_USER_EMAIL = 'highland@gmail.com';
export const DEMO_SESSION_KEY = 'hbt_demo_session_v1';

export const DEMO_STAFF_ACCOUNTS: Array<{
  email: string;
  name: string;
  aliases: string[];
  role: UserRole;
  phone: string;
}> = [
  {
    email: SUPER_ADMIN_DEMO_EMAIL,
    name: 'Super Admin',
    aliases: ['super admin', 'superadmin', 'super'],
    role: 'SUPER_ADMIN',
    phone: '+91 94984 97100',
  },
  {
    email: ADMIN_DEMO_EMAIL,
    name: 'Admin',
    aliases: ['admin', 'highland admin', 'manager'],
    role: 'ADMIN',
    phone: '+91 94984 97100',
  },
  {
    email: HOSPITALITY_DEMO_EMAIL,
    name: 'Housekeeping',
    aliases: ['housekeeping', 'hospitality', 'staff housekeeping'],
    role: 'HOSPITALITY',
    phone: '+91 90031 30080',
  },
  {
    email: SECURITY_DEMO_EMAIL,
    name: 'Security',
    aliases: ['security', 'gatekeeper', 'security desk'],
    role: 'SECURITY',
    phone: '+91 90031 30080',
  },
];

export const DEMO_AUTH_HINT_TEXT =
  'Demo mode: Sign in with a staff email or name, or any email for a guest account.';

export function shouldShowDemoHint(): boolean {
  return IS_DEMO_MODE && SHOW_DEMO_HINT;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(email));
}

export function resolveDemoRole(email: string): UserRole {
  const clean = normalizeEmail(email);
  if (clean === SUPER_ADMIN_DEMO_EMAIL) return 'SUPER_ADMIN';
  if (clean === ADMIN_DEMO_EMAIL) return 'ADMIN';
  if (clean === HOSPITALITY_DEMO_EMAIL) return 'HOSPITALITY';
  if (clean === SECURITY_DEMO_EMAIL) return 'SECURITY';
  return 'CUSTOMER';
}

export function deriveDisplayName(email: string, explicitName?: string): string {
  if (explicitName && explicitName.trim().length >= 2) {
    return explicitName.trim();
  }
  const clean = normalizeEmail(email);
  const staff = DEMO_STAFF_ACCOUNTS.find((s) => s.email === clean);
  if (staff) return staff.name;
  if (clean === DEMO_USER_EMAIL) return 'Demo User';
  const localPart = clean.split('@')[0] || 'Guest';
  return localPart
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function isAdminUser(user: Pick<User, 'role'> | null | undefined): boolean {
  return user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';
}

export function canOpenAdminDashboard(user: Pick<User, 'role'> | null | undefined): boolean {
  return isAdminUser(user);
}
