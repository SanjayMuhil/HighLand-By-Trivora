import { User, UserRole } from '@/lib/types';

export type PermissionKey =
  | 'admin.overview'
  | 'admin.bookings'
  | 'admin.customers'
  | 'admin.rooms'
  | 'admin.invoices'
  | 'admin.reports'
  | 'admin.reviews'
  | 'admin.settings'
  | 'admin.users'
  | 'housekeeping.panel'
  | 'security.panel'
  | 'customer.dashboard';

export type RolePermissionMatrix = Record<UserRole, PermissionKey[]>;

export const PERMISSION_DEFINITIONS: Array<{
  key: PermissionKey;
  label: string;
  description: string;
}> = [
  { key: 'admin.overview', label: 'Admin Overview & Room Board', description: 'Live 101–105 board, check-out timers, and quick actions' },
  { key: 'admin.bookings', label: 'Manage Bookings & Payments', description: 'Book rooms, verify UPI proofs, extend stays, check-out, cancel' },
  { key: 'admin.customers', label: 'Customer Directory & CSV', description: 'View customer profiles, stay history, and export CSV' },
  { key: 'admin.rooms', label: 'Edit Rooms, Rates & Photos', description: 'Modify room specs, rates, amenities, visibility, and gallery photos' },
  { key: 'admin.invoices', label: 'GST Invoices & Receipts', description: 'View, print, export GST invoices, and issue supplementary bills' },
  { key: 'admin.reports', label: 'Monthly GST Reports', description: 'View and download monthly GST breakdown reports' },
  { key: 'admin.reviews', label: 'Moderate Guest Reviews', description: 'Hide or delete inappropriate reviews across website sections' },
  { key: 'admin.settings', label: 'Property & Alarm Settings', description: 'Edit check-out hour, GST rates, UPI ID, snooze, and parking count' },
  { key: 'admin.users', label: 'Users, Roles & Reset Demo', description: 'Create/disable accounts, edit permissions, view audit log, reset demo' },
  { key: 'housekeeping.panel', label: 'Housekeeping Dashboard', description: 'View cleaning queue, mark rooms cleaned, checklist, and report issues' },
  { key: 'security.panel', label: 'Security Dashboard', description: 'Manage parking slots P1–P10, visitors, in-house departures, incidents' },
  { key: 'customer.dashboard', label: 'Guest Dashboard', description: 'View own bookings, upload payment screenshots, saved list, reviews' },
];

export const DEFAULT_ROLE_PERMISSIONS: RolePermissionMatrix = {
  SUPER_ADMIN: [
    'admin.overview',
    'admin.bookings',
    'admin.customers',
    'admin.rooms',
    'admin.invoices',
    'admin.reports',
    'admin.reviews',
    'admin.settings',
    'admin.users',
    'housekeeping.panel',
    'security.panel',
  ],
  ADMIN: [
    'admin.overview',
    'admin.bookings',
    'admin.customers',
    'admin.rooms',
    'admin.invoices',
    'admin.reports',
    'admin.reviews',
    'admin.settings',
    'housekeeping.panel',
    'security.panel',
  ],
  HOSPITALITY: ['housekeeping.panel'],
  SECURITY: ['security.panel'],
  CUSTOMER: ['customer.dashboard'],
};

export function normalizeRolePermissionMatrix(
  raw?: Partial<Record<UserRole, PermissionKey[]>> | null
): RolePermissionMatrix {
  const base: RolePermissionMatrix = {
    SUPER_ADMIN: [...DEFAULT_ROLE_PERMISSIONS.SUPER_ADMIN],
    ADMIN: [...(raw?.ADMIN ?? DEFAULT_ROLE_PERMISSIONS.ADMIN)],
    HOSPITALITY: [...(raw?.HOSPITALITY ?? DEFAULT_ROLE_PERMISSIONS.HOSPITALITY)],
    SECURITY: [...(raw?.SECURITY ?? DEFAULT_ROLE_PERMISSIONS.SECURITY)],
    CUSTOMER: [...(raw?.CUSTOMER ?? DEFAULT_ROLE_PERMISSIONS.CUSTOMER)],
  };

  if (raw?.SUPER_ADMIN) {
    const merged = new Set<PermissionKey>([...raw.SUPER_ADMIN, 'admin.users', 'admin.overview', 'admin.settings']);
    base.SUPER_ADMIN = Array.from(merged);
  }
  return base;
}

export function hasPermission(
  user: Pick<User, 'role' | 'status'> | null | undefined,
  perm: PermissionKey,
  matrix?: RolePermissionMatrix | null
): boolean {
  if (!user || user.status === 'INACTIVE') return false;
  if (user.role === 'SUPER_ADMIN') return true;
  const effective = matrix || DEFAULT_ROLE_PERMISSIONS;
  return (effective[user.role] || []).includes(perm);
}

export function getDefaultRouteForRole(role: UserRole): string {
  switch (role) {
    case 'SUPER_ADMIN':
    case 'ADMIN':
      return '/admin';
    case 'HOSPITALITY':
      return '/staff/housekeeping';
    case 'SECURITY':
      return '/staff/security';
    case 'CUSTOMER':
    default:
      return '/dashboard';
  }
}

export function canAccessAdminArea(user: Pick<User, 'role' | 'status'> | null | undefined): boolean {
  if (!user || user.status === 'INACTIVE') return false;
  return user.role === 'SUPER_ADMIN' || user.role === 'ADMIN';
}

export function roleDisplayLabel(role: UserRole): string {
  switch (role) {
    case 'SUPER_ADMIN':
      return 'Super Admin';
    case 'ADMIN':
      return 'Admin';
    case 'HOSPITALITY':
      return 'Housekeeping';
    case 'SECURITY':
      return 'Security';
    case 'CUSTOMER':
    default:
      return 'Customer';
  }
}
