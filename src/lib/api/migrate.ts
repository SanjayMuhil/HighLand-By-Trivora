import { SITE_CONFIG } from '@/src/config';
import { HIGHLAND_ROOMS } from '@/src/data/rooms';
import {
  DEMO_STAFF_ACCOUNTS,
  resolveDemoRole,
} from '@/src/lib/auth';
import {
  DEFAULT_ROLE_PERMISSIONS,
  normalizeRolePermissionMatrix,
} from '@/src/lib/permissions';
import { today } from '@/src/utils/dateAndPrice';
import { buildSeededReviews } from './seed';
import {
  DemoDbState,
  DemoParkingSlot,
  DemoReviewRecord,
  DemoRoomRecord,
} from './types';

const ROOM_NUMBERS: Record<string, string> = {
  'standard-garden-view': '101',
  'superior-garden-view': '102',
  deluxe: '103',
  'club-king-bed': '104',
  'superior-mountain-view': '105',
};

function defaultParkingSlots(count: number): DemoParkingSlot[] {
  return Array.from({ length: Math.max(1, count) }, (_, i) => ({
    slotCode: `P${i + 1}`,
    status: 'FREE',
    roomNumber: null,
    guestName: null,
    vehicleNumber: null,
    assignedAt: null,
    assignedBy: null,
  }));
}

/**
 * Safely upgrades a v1 (or partially populated) DemoDbState to schema v2
 * without losing any user-created bookings, customers, invoices, or reviews.
 */
export function migrateDemoDbToV2(raw: DemoDbState): { db: DemoDbState; migrated: boolean } {
  if (raw.version >= 2 && Array.isArray(raw.parkingSlots) && raw.settings?.rolePermissions) {
    return { db: raw, migrated: false };
  }

  const todayIso = today();
  const customers = (raw.customers || []).map((c) => {
    const rawRole = String(c.role || 'CUSTOMER');
    const role =
      rawRole === 'USER'
        ? resolveDemoRole(c.email)
        : rawRole === 'SUPER_ADMIN' ||
          rawRole === 'ADMIN' ||
          rawRole === 'HOSPITALITY' ||
          rawRole === 'SECURITY' ||
          rawRole === 'CUSTOMER'
        ? rawRole
        : resolveDemoRole(c.email);
    return {
      ...c,
      role,
      status: c.status || 'ACTIVE',
    };
  });

  // Ensure seeded staff accounts are present
  for (const staff of DEMO_STAFF_ACCOUNTS) {
    if (!customers.some((c) => c.email === staff.email)) {
      customers.unshift({
        id: `cust-staff-${staff.role.toLowerCase()}`,
        email: staff.email,
        name: staff.name,
        phone: staff.phone,
        address: SITE_CONFIG.address,
        gstNumber: null,
        role: staff.role,
        status: 'ACTIVE',
        isDemo: true,
        createdAt: `${todayIso}T09:00:00+05:30`,
      });
    }
  }

  const rooms: DemoRoomRecord[] = (raw.rooms || []).map((room, idx) => {
    const fallbackStatic = HIGHLAND_ROOMS.find((r) => r.id === room.id);
    return {
      ...room,
      roomNumber: room.roomNumber || ROOM_NUMBERS[room.id] || String(101 + idx),
      bathroomCount: room.bathroomCount || fallbackStatic?.bathroomCount || 1,
      amenities: room.amenities || {
        wifi: true,
        ac: true,
        parking: true,
        restaurant: true,
        breakfast: true,
        airportTransfer: true,
        disabledAccess: true,
      },
      showOnWebsite: room.showOnWebsite ?? true,
      cleaningStatus: room.cleaningStatus || 'CLEAN',
      needsCleaningSince: room.needsCleaningSince ?? null,
      cleanedBy: room.cleanedBy ?? 'Housekeeping',
      cleanedAt: room.cleanedAt ?? null,
    };
  });

  const roomNumberById = new Map(rooms.map((r) => [r.id, r.roomNumber]));
  const checkOutHour = raw.settings?.checkOutHour || SITE_CONFIG.checkOutTime;

  const bookings = (raw.bookings || []).map((b) => {
    const paidByDefault =
      b.status === 'CONFIRMED' || b.status === 'CHECKED_IN' || b.status === 'COMPLETED'
        ? b.totalInr
        : 0;
    return {
      ...b,
      assignedRoomNumber: b.assignedRoomNumber || roomNumberById.get(b.roomId) || '101',
      checkOutAt: b.checkOutAt || `${b.checkOutDate}T${checkOutHour}:00+05:30`,
      checkedInAt: b.checkedInAt ?? (b.status === 'CHECKED_IN' || b.status === 'COMPLETED' ? `${b.checkInDate}T12:15:00+05:30` : null),
      checkedOutAt: b.checkedOutAt ?? (b.status === 'COMPLETED' ? `${b.checkOutDate}T10:45:00+05:30` : null),
      amountPaidInr: typeof b.amountPaidInr === 'number' ? b.amountPaidInr : paidByDefault,
      cancelReason: b.cancelReason ?? null,
    };
  });

  const seededReviews = buildSeededReviews(todayIso);
  const existingReviews: DemoReviewRecord[] = (raw.reviews || []).map((r) => ({
    id: r.id,
    authorEmail: r.authorEmail || 'guest@example.com',
    authorName: r.authorName,
    starRating: r.starRating || Math.max(1, Math.min(5, Math.round((r.overallScore || 9) / 2))),
    overallScore: r.overallScore || 9,
    cleanliness: r.cleanliness || r.overallScore || 9,
    staff: r.staff || r.overallScore || 9,
    amenities: r.amenities || r.overallScore || 8.8,
    condition: r.condition || r.overallScore || 9,
    title: r.title,
    comment: r.comment,
    travelerType: r.travelerType || 'Family',
    stayLabel: r.stayLabel || todayIso,
    roomId: r.roomId,
    roomName: r.roomName,
    photos: r.photos || [],
    isVerifiedStay: r.isVerifiedStay ?? Boolean(r.isSample),
    verifiedLabel: r.verifiedLabel || (r.isSample ? 'Verified stay' : 'Guest'),
    hidden: Boolean(r.hidden),
    managerReply: r.managerReply ?? null,
    createdAt: r.createdAt || `${todayIso}T10:00:00+05:30`,
    updatedAt: r.updatedAt,
    isSample: Boolean(r.isSample),
  }));

  const mergedReviews =
    existingReviews.length >= 4
      ? existingReviews
      : [
          ...existingReviews,
          ...seededReviews.filter((sr) => !existingReviews.some((er) => er.id === sr.id)),
        ];

  const migratedDb: DemoDbState = {
    version: 2,
    customers,
    rooms,
    roomBlocks: raw.roomBlocks || [],
    bookings,
    payments: raw.payments || [],
    invoices: raw.invoices || [],
    receipts: raw.receipts || [],
    notifications: raw.notifications || [],
    reviews: mergedReviews,
    savedByAccount: raw.savedByAccount || { guest: [] },
    parkingSlots: raw.parkingSlots?.length
      ? raw.parkingSlots
      : defaultParkingSlots(raw.settings?.parkingSlotsCount || SITE_CONFIG.parkingSlots),
    visitors: raw.visitors || [],
    cleaningLogs: raw.cleaningLogs || [],
    cleaningChecklist: raw.cleaningChecklist || [],
    reportedIssues: raw.reportedIssues || [],
    auditLogs: raw.auditLogs || [
      {
        id: 'aud-migrated-v2',
        actorEmail: 'super@highland.com',
        actorName: 'Super Admin',
        actorRole: 'SUPER_ADMIN',
        action: 'SCHEMA_MIGRATE',
        targetType: 'DATABASE',
        targetId: 'v2',
        summary: 'Safely migrated existing demo database from v1 to v2.',
        createdAt: new Date().toISOString(),
      },
    ],
    alarmState: raw.alarmState || {
      soundEnabled: false,
      snoozedUntilByBookingId: {},
      dismissedByBookingId: {},
    },
    settings: {
      ...raw.settings,
      propertyName: SITE_CONFIG.propertyName,
      address: SITE_CONFIG.address,
      upiPayeeName: undefined as unknown as never, // not part of DemoSettingsRecord
      checkOutHour: raw.settings?.checkOutHour || SITE_CONFIG.checkOutTime,
      alarmSnoozeMinutes: raw.settings?.alarmSnoozeMinutes ?? SITE_CONFIG.alarmSnoozeMinutes,
      parkingSlotsCount: raw.settings?.parkingSlotsCount ?? SITE_CONFIG.parkingSlots,
      rolePermissions: normalizeRolePermissionMatrix(
        raw.settings?.rolePermissions || DEFAULT_ROLE_PERMISSIONS
      ),
    } as DemoDbState['settings'],
    invoiceSeqByFy: raw.invoiceSeqByFy || {},
    receiptSeq: raw.receiptSeq || 0,
  };

  // Strip stray helper property if present
  if ('upiPayeeName' in migratedDb.settings) {
    delete (migratedDb.settings as unknown as Record<string, unknown>).upiPayeeName;
  }

  return { db: migratedDb, migrated: true };
}
