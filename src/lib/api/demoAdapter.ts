import { User } from '@/lib/types';
import {
  ADMIN_DEMO_EMAIL,
  DEMO_STAFF_ACCOUNTS,
  deriveDisplayName,
  isAdminUser,
  isValidEmail,
  normalizeEmail,
  resolveDemoRole,
} from '@/src/lib/auth';
import {
  hasPermission,
  normalizeRolePermissionMatrix,
  PermissionKey,
} from '@/src/lib/permissions';
import { addDays, calculateGstQuote, diffNights, getFinancialYearLabel, today } from '@/src/utils/dateAndPrice';
import { migrateDemoDbToV2 } from './migrate';
import {
  compressPaymentScreenshotFile,
  compressReviewPhotoFile,
  compressRoomPhotoFile,
} from './screenshots';
import { createSeededDemoDb } from './seed';
import {
  clearAllDemoStorage,
  getMediaDataUrl,
  readStoredDb,
  readStoredSession,
  saveMediaDataUrl,
  writeStoredDb,
  writeStoredSession,
} from './storage';
import {
  AdminCustomerRow,
  AdminOverviewData,
  AdminReportRow,
  BookingStatus,
  DemoBookingRecord,
  DemoBookingView,
  DemoCustomerRecord,
  DemoDbState,
  DemoInvoiceRecord,
  DemoInvoiceView,
  DemoIssueRecord,
  DemoNotificationRecord,
  DemoPaymentRecord,
  DemoReceiptRecord,
  DemoReviewRecord,
  DemoRoomRecord,
  HighlandApiClient,
  RoomBoardItem,
} from './types';

const ACTIVE_OCCUPANCY_STATUSES = new Set<BookingStatus>([
  'PENDING_PAYMENT',
  'PAYMENT_SUBMITTED',
  'CONFIRMED',
  'CHECKED_IN',
]);

function uid(prefix: string): string {
  const rnd = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rnd}`;
}

async function ensureDb(): Promise<DemoDbState> {
  const raw = readStoredDb();
  if (!raw) {
    const fresh = await createSeededDemoDb();
    writeStoredDb(fresh);
    return fresh;
  }
  const { db, migrated } = migrateDemoDbToV2(raw);
  if (migrated) {
    writeStoredDb(db);
  }
  return db;
}

function expireStaleHoldsInPlace(db: DemoDbState): boolean {
  const nowMs = Date.now();
  let changed = false;
  for (const booking of db.bookings) {
    if (
      booking.status === 'PENDING_PAYMENT' &&
      booking.holdExpiresAt &&
      new Date(booking.holdExpiresAt).getTime() < nowMs
    ) {
      booking.status = 'EXPIRED';
      booking.updatedAt = new Date(nowMs).toISOString();
      changed = true;
    }
  }
  return changed;
}

function findRoomAndPlan(db: DemoDbState, roomIdOrSlug: string, ratePlanIdOrCode: string) {
  const room = db.rooms.find(
    (r) => r.id === roomIdOrSlug || r.slug === roomIdOrSlug || r.roomNumber === roomIdOrSlug
  );
  if (!room) {
    throw new Error('Selected room type was not found.');
  }
  const plan = room.ratePlans.find(
    (p) => p.id === ratePlanIdOrCode || p.code === ratePlanIdOrCode
  );
  if (!plan) {
    throw new Error('Selected rate plan was not found.');
  }
  return { room, plan };
}

function checkAvailability(
  db: DemoDbState,
  room: DemoRoomRecord,
  checkInIso: string,
  checkOutIso: string
): { availableUnits: number; isBlocked: boolean } {
  const blocked = db.roomBlocks.some(
    (b) => b.roomId === room.id && b.startDate < checkOutIso && b.endDate >= checkInIso
  );
  if (blocked) {
    return { availableUnits: 0, isBlocked: true };
  }

  let usedUnits = 0;
  for (const booking of db.bookings) {
    if (
      booking.roomId === room.id &&
      ACTIVE_OCCUPANCY_STATUSES.has(booking.status) &&
      booking.checkInDate < checkOutIso &&
      booking.checkOutDate > checkInIso
    ) {
      usedUnits += booking.roomsCount;
    }
  }

  return {
    availableUnits: Math.max(0, room.inventory - usedUnits),
    isBlocked: false,
  };
}

function hydrateBooking(db: DemoDbState, booking: DemoBookingRecord): DemoBookingView {
  const room = db.rooms.find((r) => r.id === booking.roomId);
  const plan = room?.ratePlans.find((p) => p.id === booking.ratePlanId);
  const customer = db.customers.find((c) => c.id === booking.userId);
  const payments = db.payments
    .filter((p) => p.bookingId === booking.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const invoice = db.invoices.find((inv) => inv.bookingId === booking.id) ?? null;
  const receipt = db.receipts.find((rcp) => rcp.bookingId === booking.id) ?? null;
  const amountPaid =
    typeof booking.amountPaidInr === 'number'
      ? booking.amountPaidInr
      : booking.status === 'CONFIRMED' || booking.status === 'CHECKED_IN' || booking.status === 'COMPLETED'
      ? booking.totalInr
      : 0;

  return {
    ...booking,
    amountPaidInr: amountPaid,
    balanceDueInr: Math.max(0, booking.totalInr - amountPaid),
    room: {
      id: room?.id ?? booking.roomId,
      roomNumber: room?.roomNumber ?? booking.assignedRoomNumber ?? '101',
      slug: room?.slug ?? booking.roomSlug,
      name: room?.name ?? booking.roomName,
      bedType: room?.bedType ?? 'Double Bed',
      sizeLabel: room?.sizeLabel ?? '12 m² / 129 ft²',
      images: room?.images ?? [],
    },
    ratePlan: {
      id: plan?.id ?? booking.ratePlanId,
      code: plan?.code ?? booking.ratePlanCode,
      name: plan?.name ?? booking.ratePlanName,
      cancellationPolicy: plan?.cancellationPolicy ?? 'Non-refundable',
    },
    user: {
      id: customer?.id ?? booking.userId,
      name: customer?.name ?? booking.guestName,
      email: customer?.email ?? booking.guestEmail,
      phone: customer?.phone ?? booking.guestPhone,
      isDemo: customer?.isDemo ?? true,
    },
    payments,
    invoice,
    receipt,
  };
}

function hydrateInvoice(db: DemoDbState, inv: DemoInvoiceRecord): DemoInvoiceView | null {
  const booking = db.bookings.find((b) => b.id === inv.bookingId);
  if (!booking) return null;
  const customer = db.customers.find((c) => c.id === booking.userId);
  const receipt = db.receipts.find((r) => r.bookingId === booking.id) ?? null;
  const room = db.rooms.find((r) => r.id === booking.roomId);

  return {
    ...inv,
    booking: {
      ...booking,
      room: {
        id: room?.id ?? booking.roomId,
        roomNumber: room?.roomNumber ?? booking.assignedRoomNumber ?? '101',
        slug: room?.slug ?? booking.roomSlug,
        name: room?.name ?? booking.roomName,
      },
      receipt,
      user: {
        id: customer?.id ?? booking.userId,
        name: customer?.name ?? booking.guestName,
        email: customer?.email ?? booking.guestEmail,
      },
    },
  };
}

function toAuthUser(customer: DemoCustomerRecord): User {
  return {
    id: customer.id,
    email: customer.email,
    name: customer.name,
    phone: customer.phone ?? null,
    address: customer.address ?? null,
    gstNumber: customer.gstNumber ?? null,
    role: customer.role || resolveDemoRole(customer.email),
    status: customer.status || 'ACTIVE',
  };
}

function requireSessionCustomer(db: DemoDbState): DemoCustomerRecord {
  const session = readStoredSession();
  if (!session) {
    throw new Error('Please sign in to continue.');
  }
  const found =
    db.customers.find((c) => c.id === session.userId) ||
    db.customers.find((c) => c.email === normalizeEmail(session.email));
  if (!found) {
    throw new Error('Your session has expired. Please sign in again.');
  }
  if (found.status === 'INACTIVE') {
    throw new Error('This account has been deactivated. Contact Super Admin.');
  }
  return found;
}

function requirePermission(
  db: DemoDbState,
  perm: PermissionKey
): DemoCustomerRecord {
  const customer = requireSessionCustomer(db);
  const matrix = normalizeRolePermissionMatrix(db.settings.rolePermissions);
  if (!hasPermission(customer, perm, matrix)) {
    throw new Error('You do not have permission for this action.');
  }
  return customer;
}

function requireAdminCustomer(db: DemoDbState): DemoCustomerRecord {
  const customer = requireSessionCustomer(db);
  if (!isAdminUser(customer)) {
    throw new Error('Admin access is required for this action.');
  }
  return customer;
}

function appendAudit(
  db: DemoDbState,
  actor: DemoCustomerRecord,
  action: string,
  targetType: string,
  targetId: string,
  summary: string
) {
  db.auditLogs.unshift({
    id: uid('aud'),
    actorEmail: actor.email,
    actorName: actor.name,
    actorRole: actor.role,
    action,
    targetType,
    targetId,
    summary,
    createdAt: new Date().toISOString(),
  });
  if (db.auditLogs.length > 200) {
    db.auditLogs = db.auditLogs.slice(0, 200);
  }
}

function addNotification(
  db: DemoDbState,
  params: Omit<DemoNotificationRecord, 'id' | 'read' | 'createdAt'>
) {
  db.notifications.unshift({
    ...params,
    id: uid('notif'),
    read: false,
    createdAt: new Date().toISOString(),
  });
}

function generateBookingCode(): string {
  const stamp = today().replace(/-/g, '').slice(2);
  const suffix = Math.random().toString(16).slice(2, 6).toUpperCase().padEnd(4, 'A');
  return `HGB-${stamp}-${suffix}`;
}

function issueInvoiceAndReceiptForBooking(
  db: DemoDbState,
  booking: DemoBookingRecord,
  payment: DemoPaymentRecord,
  customTaxablePaise?: number,
  customTotalInr?: number,
  customGst?: { cgstPaise: number; sgstPaise: number; roundOffPaise: number }
): { invoice: DemoInvoiceRecord; receipt: DemoReceiptRecord } {
  const now = new Date();
  const nowIso = now.toISOString();
  const fy = getFinancialYearLabel(now);
  const nextSeq = (db.invoiceSeqByFy[fy] || 0) + 1;
  db.invoiceSeqByFy[fy] = nextSeq;
  const seq4 = String(nextSeq).padStart(4, '0');

  const invoice: DemoInvoiceRecord = {
    id: uid('inv'),
    invoiceNumber: `HGB/${fy}/${seq4}`,
    financialYear: fy,
    seqNumber: nextSeq,
    bookingId: booking.id,
    sacCode: db.settings.sacCode || '996311',
    taxablePaise: customTaxablePaise ?? booking.taxablePaise,
    cgstRateBps: Math.round((booking.gstRatePct * 100) / 2),
    cgstPaise: customGst?.cgstPaise ?? booking.cgstPaise,
    sgstRateBps: Math.round((booking.gstRatePct * 100) / 2),
    sgstPaise: customGst?.sgstPaise ?? booking.sgstPaise,
    roundOffPaise: customGst?.roundOffPaise ?? booking.roundOffPaise,
    grandTotalInr: customTotalInr ?? booking.totalInr,
    issuedAt: nowIso,
  };
  db.invoices.unshift(invoice);

  const nextRcp = db.receiptSeq + 1;
  db.receiptSeq = nextRcp;
  const receipt = {
    id: uid('rcp'),
    receiptNumber: `RCP/${fy}/${seq4}`,
    seqNumber: nextRcp,
    bookingId: booking.id,
    paymentId: payment.id,
    amountInr: payment.amountInr,
    mode: payment.method,
    utr: payment.utr || `${payment.method}-PAID`,
    issuedAt: nowIso,
  };
  db.receipts.unshift(receipt);
  return { invoice, receipt };
}

function buildRoomBoard(db: DemoDbState): RoomBoardItem[] {
  const nowMs = Date.now();
  const todayIso = today();

  return [...db.rooms]
    .sort((a, b) => a.roomNumber.localeCompare(b.roomNumber))
    .map((room) => {
      const checkedInBooking = db.bookings.find(
        (b) => b.roomId === room.id && b.status === 'CHECKED_IN'
      );
      const upcomingBooking = db.bookings
        .filter(
          (b) =>
            b.roomId === room.id &&
            b.status === 'CONFIRMED' &&
            b.checkInDate >= todayIso
        )
        .sort((a, b) => a.checkInDate.localeCompare(b.checkInDate))[0];

      const activeView = checkedInBooking ? hydrateBooking(db, checkedInBooking) : null;
      const upcomingView = upcomingBooking ? hydrateBooking(db, upcomingBooking) : null;
      const parkingSlot =
        db.parkingSlots.find((p) => p.status === 'OCCUPIED' && p.roomNumber === room.roomNumber) || null;

      let boardStatus: RoomBoardItem['boardStatus'] = 'AVAILABLE';
      if (checkedInBooking) boardStatus = 'BOOKED';
      else if (room.cleaningStatus === 'CLEANING') boardStatus = 'CLEANING';

      let isCheckOutSoon = false;
      let isTimedOut = false;
      if (checkedInBooking) {
        const diffMs = new Date(checkedInBooking.checkOutAt).getTime() - nowMs;
        if (diffMs <= 0) {
          isTimedOut = true;
        } else if (diffMs < 60 * 60 * 1000) {
          isCheckOutSoon = true;
        }
      }

      return {
        room: { ...room },
        boardStatus,
        activeBooking: activeView,
        upcomingBooking: upcomingView,
        parkingSlot,
        isCheckOutSoon,
        isTimedOut,
      };
    });
}

function findAccountByIdentifier(db: DemoDbState, identifier: string): DemoCustomerRecord | null {
  const clean = normalizeEmail(identifier);
  if (!clean) return null;

  if (clean.includes('@')) {
    return db.customers.find((c) => c.email === clean) || null;
  }

  // Staff lookup by exact name or staff alias (non-customers only)
  const staffMatch = db.customers.find(
    (c) =>
      c.role !== 'CUSTOMER' &&
      (c.name.toLowerCase() === clean ||
        c.role.toLowerCase() === clean ||
        c.email.split('@')[0] === clean)
  );
  if (staffMatch) return staffMatch;

  const staticAlias = DEMO_STAFF_ACCOUNTS.find(
    (s) => s.name.toLowerCase() === clean || s.aliases.includes(clean)
  );
  if (staticAlias) {
    return db.customers.find((c) => c.email === staticAlias.email) || null;
  }

  return null;
}

export const demoApiAdapter: HighlandApiClient = {
  auth: {
    async getSession() {
      const db = await ensureDb();
      const session = readStoredSession();
      if (!session) return { user: null };
      const customer =
        db.customers.find((c) => c.id === session.userId) ||
        db.customers.find((c) => c.email === normalizeEmail(session.email));
      if (!customer || customer.status === 'INACTIVE') {
        return { user: null };
      }
      return { user: toAuthUser(customer) };
    },

    async checkEmail(identifier) {
      const clean = normalizeEmail(identifier);
      const db = await ensureDb();
      const isEmailInput = clean.includes('@');

      if (!isEmailInput) {
        const staff = findAccountByIdentifier(db, clean);
        if (!staff) {
          throw new Error('No staff account with this name');
        }
        return {
          exists: true,
          firstName: staff.name,
          resolvedEmail: staff.email,
          isStaffLookup: true,
        };
      }

      if (!isValidEmail(clean)) {
        throw new Error('Please enter a valid email address or staff name.');
      }

      const existing = db.customers.find((c) => c.email === clean);
      return {
        exists: Boolean(existing),
        firstName: existing ? existing.name : null,
        resolvedEmail: existing ? existing.email : clean,
        isStaffLookup: Boolean(existing && existing.role !== 'CUSTOMER'),
      };
    },

    async login({ email, name }) {
      const db = await ensureDb();
      const rawInput = normalizeEmail(email);
      let customer = findAccountByIdentifier(db, rawInput);

      if (!rawInput.includes('@')) {
        if (!customer) {
          throw new Error('No staff account with this name');
        }
      } else {
        if (!isValidEmail(rawInput)) {
          throw new Error('Please enter a valid email address.');
        }
        if (!customer) {
          const role = resolveDemoRole(rawInput);
          customer = {
            id: uid('cust'),
            email: rawInput,
            name: deriveDisplayName(rawInput, name),
            phone: null,
            address: null,
            gstNumber: null,
            role,
            status: 'ACTIVE',
            isDemo: true,
            createdAt: new Date().toISOString(),
          };
          db.customers.push(customer);
          writeStoredDb(db);
        }
      }

      if (customer.status === 'INACTIVE') {
        throw new Error('This account has been deactivated. Contact Super Admin.');
      }

      writeStoredSession({ userId: customer.id, email: customer.email });
      return { user: toAuthUser(customer) };
    },

    async register({ email, name, phone }) {
      const clean = normalizeEmail(email);
      if (!isValidEmail(clean)) {
        throw new Error('Please enter a valid email address.');
      }
      const db = await ensureDb();
      const role = resolveDemoRole(clean);
      const existing = db.customers.find((c) => c.email === clean);
      if (existing) {
        if (existing.status === 'INACTIVE') {
          throw new Error('This account has been deactivated. Contact Super Admin.');
        }
        if (name && name.trim().length >= 2) existing.name = name.trim();
        if (phone !== undefined) existing.phone = phone.trim() || existing.phone;
        writeStoredDb(db);
        writeStoredSession({ userId: existing.id, email: existing.email });
        return { user: toAuthUser(existing) };
      }

      const created: DemoCustomerRecord = {
        id: uid('cust'),
        email: clean,
        name: deriveDisplayName(clean, name),
        phone: phone?.trim() || null,
        address: null,
        gstNumber: null,
        role,
        status: 'ACTIVE',
        isDemo: true,
        createdAt: new Date().toISOString(),
      };
      db.customers.push(created);
      writeStoredDb(db);
      writeStoredSession({ userId: created.id, email: created.email });
      return { user: toAuthUser(created) };
    },

    async logout() {
      writeStoredSession(null);
    },

    async forgotPassword(email) {
      const clean = normalizeEmail(email);
      if (!clean) {
        throw new Error('Please enter your email or staff name.');
      }
      return {
        message: 'Demo mode: any password works for sign-in with your email or staff name.',
      };
    },

    async updateProfile({ name, phone, address, gstNumber }) {
      const db = await ensureDb();
      const customer = requireSessionCustomer(db);
      if (name.trim().length < 2) {
        throw new Error('Name must be at least 2 characters.');
      }
      customer.name = name.trim();
      customer.phone = phone?.trim() || null;
      customer.address = address?.trim() || null;
      customer.gstNumber = gstNumber?.trim() ? gstNumber.trim().toUpperCase() : null;
      writeStoredDb(db);
      return { user: toAuthUser(customer) };
    },

    async changePassword() {
      return {
        message: 'Demo mode: password preference noted (any password is accepted during demo sign-in).',
      };
    },
  },

  site: {
    async getPublicSettings() {
      const db = await ensureDb();
      return { ...db.settings };
    },
  },

  saved: {
    async list() {
      const db = await ensureDb();
      const session = readStoredSession();
      const key = session ? normalizeEmail(session.email) : 'guest';
      return { slugs: [...(db.savedByAccount[key] || [])] };
    },

    async toggle(slug) {
      const db = await ensureDb();
      const session = readStoredSession();
      const key = session ? normalizeEmail(session.email) : 'guest';
      const current = db.savedByAccount[key] || [];
      const exists = current.includes(slug);
      const next = exists ? current.filter((s) => s !== slug) : [...current, slug];
      db.savedByAccount[key] = next;
      writeStoredDb(db);
      return { saved: !exists, slugs: [...next] };
    },
  },

  reviews: {
    async listPublic() {
      const db = await ensureDb();
      const visible = db.reviews
        .filter((r) => !r.hidden)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return { reviews: visible };
    },

    async create(params) {
      const db = await ensureDb();
      const customer = requireSessionCustomer(db);
      const cleanComment = params.comment.trim();
      if (cleanComment.length < 20 || cleanComment.length > 1000) {
        throw new Error('Review comment must be between 20 and 1000 characters.');
      }

      const photoKeys: string[] = [];
      for (const file of (params.files || []).slice(0, 3)) {
        const compressed = await compressReviewPhotoFile(file);
        const key = `rev_img_${uid('media')}`;
        await saveMediaDataUrl(key, compressed);
        photoKeys.push(`media:${key}`);
      }

      const overallScore = Number(((params.starRating * 2 + (params.cleanliness + params.staff + params.amenities + params.condition) / 4) / 2).toFixed(1));
      const hasVerifiedBooking = db.bookings.some(
        (b) =>
          (b.userId === customer.id || b.guestEmail === customer.email) &&
          ['CONFIRMED', 'CHECKED_IN', 'COMPLETED'].includes(b.status)
      );
      const room = params.roomId ? db.rooms.find((r) => r.id === params.roomId) : undefined;

      const created: DemoReviewRecord = {
        id: uid('rev'),
        authorEmail: customer.email,
        authorName: customer.name,
        starRating: Math.min(5, Math.max(1, params.starRating)),
        overallScore: Math.min(10, Math.max(2, overallScore)),
        cleanliness: params.cleanliness,
        staff: params.staff,
        amenities: params.amenities,
        condition: params.condition,
        title: params.title?.trim() || undefined,
        comment: cleanComment,
        travelerType: params.travelerType,
        stayLabel: params.stayLabel || today(),
        roomId: room?.id,
        roomName: room?.name,
        photos: photoKeys,
        isVerifiedStay: hasVerifiedBooking,
        verifiedLabel: hasVerifiedBooking ? 'Verified stay' : 'Guest',
        hidden: false,
        managerReply: null,
        createdAt: new Date().toISOString(),
        isSample: false,
      };
      db.reviews.unshift(created);
      writeStoredDb(db);
      return { review: created };
    },

    async update(id, params) {
      const db = await ensureDb();
      const customer = requireSessionCustomer(db);
      const rev = db.reviews.find((r) => r.id === id);
      if (!rev) throw new Error('Review not found.');
      if (rev.authorEmail !== customer.email && !isAdminUser(customer)) {
        throw new Error('You can only edit your own reviews.');
      }
      const cleanComment = params.comment.trim();
      if (cleanComment.length < 20 || cleanComment.length > 1000) {
        throw new Error('Review comment must be between 20 and 1000 characters.');
      }
      const overallScore = Number(((params.starRating * 2 + (params.cleanliness + params.staff + params.amenities + params.condition) / 4) / 2).toFixed(1));
      rev.starRating = Math.min(5, Math.max(1, params.starRating));
      rev.overallScore = Math.min(10, Math.max(2, overallScore));
      rev.cleanliness = params.cleanliness;
      rev.staff = params.staff;
      rev.amenities = params.amenities;
      rev.condition = params.condition;
      rev.title = params.title?.trim() || undefined;
      rev.comment = cleanComment;
      rev.travelerType = params.travelerType;
      rev.stayLabel = params.stayLabel;
      rev.updatedAt = new Date().toISOString();
      writeStoredDb(db);
      return { review: rev };
    },

    async deleteOwn(id) {
      const db = await ensureDb();
      const customer = requireSessionCustomer(db);
      const rev = db.reviews.find((r) => r.id === id);
      if (!rev) throw new Error('Review not found.');
      if (rev.authorEmail !== customer.email && !isAdminUser(customer)) {
        throw new Error('You can only delete your own reviews.');
      }
      db.reviews = db.reviews.filter((r) => r.id !== id);
      writeStoredDb(db);
    },
  },

  rooms: {
    async getPropertyDetails({ checkIn, checkOut, includeHidden }) {
      const db = await ensureDb();
      if (expireStaleHoldsInPlace(db)) {
        writeStoredDb(db);
      }

      const rooms = db.rooms
        .filter((r) => includeHidden || r.showOnWebsite)
        .map((r) => {
          const avail =
            checkIn && checkOut && checkOut > checkIn
              ? checkAvailability(db, r, checkIn, checkOut)
              : { availableUnits: r.inventory, isBlocked: false };
          return {
            id: r.id,
            roomNumber: r.roomNumber,
            slug: r.slug,
            name: r.name,
            sizeMetricLabel: r.sizeMetricLabel,
            sizeSqFtLabel: r.sizeSqFtLabel,
            sizeLabel: r.sizeLabel,
            bedType: r.bedType,
            maxSleeps: r.maxSleeps,
            inventory: r.inventory,
            bathroomCount: r.bathroomCount,
            description: r.description,
            availableUnits: avail.availableUnits,
            isBlocked: avail.isBlocked,
            showOnWebsite: r.showOnWebsite,
            amenities: { ...r.amenities },
            images: [...r.images],
            ratePlans: r.ratePlans.map((p) => ({ ...p })),
          };
        });

      return { rooms, settings: { ...db.settings } };
    },
  },

  bookings: {
    async quote({ roomId, ratePlanId, checkInDate, checkOutDate, roomsCount }) {
      const db = await ensureDb();
      if (expireStaleHoldsInPlace(db)) {
        writeStoredDb(db);
      }

      const { room, plan } = findRoomAndPlan(db, roomId, ratePlanId);
      const nights = diffNights(checkInDate, checkOutDate);
      if (nights < 1 || nights > 30) {
        throw new Error('Stay duration must be between 1 and 30 nights.');
      }

      const availability = checkAvailability(db, room, checkInDate, checkOutDate);
      const q = calculateGstQuote({
        nightlyRateInr: plan.weekdayPriceInr,
        weekendRateInr: plan.weekendPriceInr,
        checkInIso: checkInDate,
        checkOutIso: checkOutDate,
        roomsCount,
        gstConfig: {
          lowSlabMaxNightlyInr: db.settings.gstLowSlabMaxInr,
          lowRatePct: db.settings.gstLowPct,
          highRatePct: db.settings.gstHighPct,
        },
      });

      const taxablePaise = Math.round(q.taxableValueInr * 100);
      const cgstPaise = Math.round(q.cgstAmount * 100);
      const sgstPaise = Math.round(q.sgstAmount * 100);
      const gstPaise = Math.round(q.gstAmount * 100);
      const roundOffPaise = Math.round(q.roundOffAmount * 100);

      return {
        room: {
          id: room.id,
          roomNumber: room.roomNumber,
          slug: room.slug,
          name: room.name,
          sizeLabel: room.sizeLabel,
          maxSleeps: room.maxSleeps,
          inventory: room.inventory,
        },
        ratePlan: {
          id: plan.id,
          code: plan.code,
          name: plan.name,
          cancellationPolicy: plan.cancellationPolicy,
        },
        availability,
        quote: {
          nights: q.nights,
          roomsCount,
          averageNightlyInr: Math.round(q.taxableValueInr / (q.nights * roomsCount)),
          roomSubtotalPaise: taxablePaise,
          discountPct: 0,
          discountPaise: 0,
          taxablePaise,
          gstRatePct: q.gstPercent,
          cgstRateBps: Math.round(q.cgstPercent * 100),
          sgstRateBps: Math.round(q.sgstPercent * 100),
          cgstPaise,
          sgstPaise,
          gstPaise,
          totalBeforeRoundPaise: taxablePaise + gstPaise,
          roundOffPaise,
          grandTotalInr: q.grandTotalInr,
          payNowPercent: db.settings.payNowPercent,
          amountDueNowInr: Math.round((q.grandTotalInr * db.settings.payNowPercent) / 100),
        },
      };
    },

    async create(params) {
      const db = await ensureDb();
      const customer = requireSessionCustomer(db);
      expireStaleHoldsInPlace(db);

      if (params.checkInDate < today()) {
        throw new Error('Check-in date cannot be in the past.');
      }
      const nights = diffNights(params.checkInDate, params.checkOutDate);
      if (nights < 1 || nights > 30) {
        throw new Error('Stay duration must be between 1 and 30 nights.');
      }

      const { room, plan } = findRoomAndPlan(db, params.roomId, params.ratePlanId);
      const totalGuests = params.adults + params.children;
      if (totalGuests > room.maxSleeps * params.roomsCount) {
        throw new Error(`Selected room accommodates up to ${room.maxSleeps} guests per room.`);
      }

      const avail = checkAvailability(db, room, params.checkInDate, params.checkOutDate);
      if (avail.isBlocked || avail.availableUnits < params.roomsCount) {
        throw new Error('This room is not available for the selected dates.');
      }

      const q = calculateGstQuote({
        nightlyRateInr: plan.weekdayPriceInr,
        weekendRateInr: plan.weekendPriceInr,
        checkInIso: params.checkInDate,
        checkOutIso: params.checkOutDate,
        roomsCount: params.roomsCount,
        gstConfig: {
          lowSlabMaxNightlyInr: db.settings.gstLowSlabMaxInr,
          lowRatePct: db.settings.gstLowPct,
          highRatePct: db.settings.gstHighPct,
        },
      });

      const taxablePaise = Math.round(q.taxableValueInr * 100);
      const cgstPaise = Math.round(q.cgstAmount * 100);
      const sgstPaise = Math.round(q.sgstAmount * 100);
      const gstPaise = Math.round(q.gstAmount * 100);
      const roundOffPaise = Math.round(q.roundOffAmount * 100);
      const nowIso = new Date().toISOString();
      const holdExpiresAt = new Date(Date.now() + db.settings.holdMinutes * 60 * 1000).toISOString();

      const booking: DemoBookingRecord = {
        id: uid('bk'),
        bookingCode: generateBookingCode(),
        userId: customer.id,
        roomId: room.id,
        assignedRoomNumber: room.roomNumber,
        roomSlug: room.slug,
        roomName: room.name,
        ratePlanId: plan.id,
        ratePlanCode: plan.code,
        ratePlanName: plan.name,
        checkInDate: params.checkInDate,
        checkOutDate: params.checkOutDate,
        checkOutAt: `${params.checkOutDate}T${db.settings.checkOutHour || '11:00'}:00+05:30`,
        checkedInAt: null,
        checkedOutAt: null,
        nights: q.nights,
        roomsCount: params.roomsCount,
        adults: params.adults,
        children: params.children,
        guestName: params.guestName.trim(),
        guestEmail: normalizeEmail(params.guestEmail),
        guestPhone: params.guestPhone.trim(),
        guestGstNumber: params.guestGstNumber?.trim()
          ? params.guestGstNumber.trim().toUpperCase()
          : null,
        specialRequests: params.specialRequests?.trim() || null,
        nightlyRateInr: Math.round(q.taxableValueInr / (q.nights * params.roomsCount)),
        taxablePaise,
        gstRatePct: q.gstPercent,
        cgstPaise,
        sgstPaise,
        gstPaise,
        roundOffPaise,
        totalInr: q.grandTotalInr,
        amountPaidInr: 0,
        payNowPercent: db.settings.payNowPercent,
        amountDueNowInr: Math.round((q.grandTotalInr * db.settings.payNowPercent) / 100),
        status: 'PENDING_PAYMENT',
        holdExpiresAt,
        internalNotes: null,
        cancelReason: null,
        isDemo: true,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      db.bookings.unshift(booking);
      addNotification(db, {
        bookingId: booking.id,
        bookingCode: booking.bookingCode,
        audience: 'ADMIN',
        recipientEmail: ADMIN_DEMO_EMAIL,
        title: 'New booking hold created',
        message: `${booking.guestName} reserved ${booking.roomName} (${booking.bookingCode}). Awaiting UPI screenshot.`,
      });
      addNotification(db, {
        bookingId: booking.id,
        bookingCode: booking.bookingCode,
        audience: 'USER',
        recipientEmail: customer.email,
        title: 'Reservation hold created',
        message: `${booking.bookingCode} is held for ${db.settings.holdMinutes} minutes. Complete UPI payment to confirm.`,
      });

      writeStoredDb(db);
      return { booking: hydrateBooking(db, booking) };
    },

    async listMy() {
      const db = await ensureDb();
      const customer = requireSessionCustomer(db);
      if (expireStaleHoldsInPlace(db)) {
        writeStoredDb(db);
      }
      const mine = db.bookings
        .filter((b) => b.userId === customer.id || b.guestEmail === customer.email)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((b) => hydrateBooking(db, b));
      return { bookings: mine };
    },

    async getById(id) {
      const db = await ensureDb();
      const customer = requireSessionCustomer(db);
      if (expireStaleHoldsInPlace(db)) {
        writeStoredDb(db);
      }
      const booking = db.bookings.find((b) => b.id === id || b.bookingCode === id);
      if (!booking) throw new Error('Booking not found.');
      const adminOk = isAdminUser(customer);
      if (!adminOk && booking.userId !== customer.id && booking.guestEmail !== customer.email) {
        throw new Error('You do not have permission to view this booking.');
      }
      return { booking: hydrateBooking(db, booking) };
    },

    async cancel(id) {
      const db = await ensureDb();
      const customer = requireSessionCustomer(db);
      const booking = db.bookings.find((b) => b.id === id);
      if (!booking) throw new Error('Booking not found.');
      const adminOk = isAdminUser(customer);
      if (!adminOk && booking.userId !== customer.id) {
        throw new Error('You do not have permission to cancel this booking.');
      }
      if (!['PENDING_PAYMENT', 'PAYMENT_SUBMITTED', 'PAYMENT_REJECTED', 'CONFIRMED'].includes(booking.status)) {
        throw new Error(`Cannot cancel a booking with status ${booking.status}.`);
      }
      booking.status = 'CANCELLED';
      booking.cancelReason = adminOk ? 'Cancelled by Admin' : 'Cancelled by Guest';
      booking.updatedAt = new Date().toISOString();
      addNotification(db, {
        bookingId: booking.id,
        bookingCode: booking.bookingCode,
        audience: 'ADMIN',
        recipientEmail: ADMIN_DEMO_EMAIL,
        title: 'Booking cancelled by guest',
        message: `${booking.bookingCode} (${booking.guestName}) was cancelled.`,
      });
      writeStoredDb(db);
      return { booking: hydrateBooking(db, booking) };
    },
  },

  payments: {
    async submitProof({ bookingId, utr, file }) {
      const db = await ensureDb();
      const customer = requireSessionCustomer(db);
      if (expireStaleHoldsInPlace(db)) {
        writeStoredDb(db);
      }

      const booking = db.bookings.find((b) => b.id === bookingId);
      if (!booking) throw new Error('Booking not found.');
      if (booking.userId !== customer.id && !isAdminUser(customer)) {
        throw new Error('Not authorized to upload proof for this booking.');
      }
      if (booking.status === 'EXPIRED') {
        throw new Error('Booking hold expired. Please create a fresh reservation.');
      }
      if (!['PENDING_PAYMENT', 'PAYMENT_REJECTED'].includes(booking.status)) {
        throw new Error(`Payment proof cannot be uploaded while status is ${booking.status}.`);
      }
      const cleanUtr = utr.trim();
      if (cleanUtr.length < 6) {
        throw new Error('Please enter a valid UPI transaction reference (min 6 characters).');
      }

      const compressedDataUrl = await compressPaymentScreenshotFile(file, 1000);
      const paymentId = uid('pay');
      const mediaKey = `shot_${paymentId}`;
      await saveMediaDataUrl(mediaKey, compressedDataUrl);

      const nowIso = new Date().toISOString();
      const payment: DemoPaymentRecord = {
        id: paymentId,
        bookingId: booking.id,
        amountInr: booking.amountDueNowInr,
        method: 'UPI',
        upiId: db.settings.upiId,
        utr: cleanUtr,
        mediaKey,
        screenshotMime: 'image/jpeg',
        screenshotOriginalName: file.name,
        status: 'SUBMITTED',
        rejectReason: null,
        reviewedAt: null,
        createdAt: nowIso,
      };
      db.payments.unshift(payment);
      booking.status = 'PAYMENT_SUBMITTED';
      booking.holdExpiresAt = null;
      booking.updatedAt = nowIso;

      addNotification(db, {
        bookingId: booking.id,
        bookingCode: booking.bookingCode,
        audience: 'ADMIN',
        recipientEmail: ADMIN_DEMO_EMAIL,
        title: 'Payment screenshot submitted',
        message: `${booking.guestName} submitted UTR ${cleanUtr} for ${booking.bookingCode}.`,
      });
      addNotification(db, {
        bookingId: booking.id,
        bookingCode: booking.bookingCode,
        audience: 'USER',
        recipientEmail: customer.email,
        title: 'Payment proof under review',
        message: `We received UTR ${cleanUtr} for ${booking.bookingCode}. Your payment is under review.`,
      });

      writeStoredDb(db);
      return { bookingStatus: booking.status, payment };
    },

    async getProofUrl(mediaKey) {
      if (mediaKey.startsWith('/')) return mediaKey;
      const cleanKey = mediaKey.startsWith('media:') ? mediaKey.slice(6) : mediaKey;
      return getMediaDataUrl(cleanKey);
    },
  },

  invoices: {
    async listMy() {
      const db = await ensureDb();
      const customer = requireSessionCustomer(db);
      const myBookingIds = new Set(
        db.bookings
          .filter((b) => b.userId === customer.id || b.guestEmail === customer.email)
          .map((b) => b.id)
      );
      const list = db.invoices
        .filter((inv) => myBookingIds.has(inv.bookingId))
        .map((inv) => hydrateInvoice(db, inv))
        .filter((v): v is DemoInvoiceView => Boolean(v))
        .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));
      return { invoices: list };
    },

    async getInvoiceDetail(invoiceId) {
      const db = await ensureDb();
      const customer = requireSessionCustomer(db);
      const inv = db.invoices.find((i) => i.id === invoiceId);
      if (!inv) return null;
      const view = hydrateInvoice(db, inv);
      if (!view) return null;
      if (!isAdminUser(customer) && view.booking.userId !== customer.id) return null;
      return view;
    },

    async getReceiptDetail(receiptId) {
      const db = await ensureDb();
      const customer = requireSessionCustomer(db);
      const receipt = db.receipts.find((r) => r.id === receiptId || r.bookingId === receiptId);
      if (!receipt) return null;
      const booking = db.bookings.find((b) => b.id === receipt.bookingId);
      if (!booking) return null;
      if (!isAdminUser(customer) && booking.userId !== customer.id) return null;
      return {
        receipt,
        booking: hydrateBooking(db, booking),
        settings: { ...db.settings },
      };
    },
  },

  notifications: {
    async listMy() {
      const db = await ensureDb();
      const customer = requireSessionCustomer(db);
      const adminOk = isAdminUser(customer);
      const items = db.notifications
        .filter((n) => (adminOk ? n.audience === 'ADMIN' : n.audience === 'USER' && n.recipientEmail === customer.email))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return { notifications: items };
    },

    async markRead(id) {
      const db = await ensureDb();
      const customer = requireSessionCustomer(db);
      const item = db.notifications.find((n) => n.id === id);
      if (item && (isAdminUser(customer) || item.recipientEmail === customer.email)) {
        item.read = true;
        writeStoredDb(db);
      }
    },

    async markAllRead() {
      const db = await ensureDb();
      const customer = requireSessionCustomer(db);
      const adminOk = isAdminUser(customer);
      let changed = false;
      for (const n of db.notifications) {
        if ((adminOk ? n.audience === 'ADMIN' : n.audience === 'USER' && n.recipientEmail === customer.email) && !n.read) {
          n.read = true;
          changed = true;
        }
      }
      if (changed) writeStoredDb(db);
    },
  },

  alarm: {
    async getState() {
      const db = await ensureDb();
      return { ...db.alarmState };
    },

    async setSoundEnabled(enabled) {
      const db = await ensureDb();
      requirePermission(db, 'admin.overview');
      db.alarmState.soundEnabled = enabled;
      writeStoredDb(db);
      return { ...db.alarmState };
    },

    async snoozeBooking(bookingId, minutes) {
      const db = await ensureDb();
      const actor = requirePermission(db, 'admin.overview');
      const mins = minutes ?? db.settings.alarmSnoozeMinutes ?? 10;
      const snoozeUntil = new Date(Date.now() + mins * 60 * 1000).toISOString();
      db.alarmState.snoozedUntilByBookingId[bookingId] = snoozeUntil;
      appendAudit(db, actor, 'ALARM_SNOOZE', 'BOOKING', bookingId, `Snoozed check-out alarm for ${mins} min.`);
      writeStoredDb(db);
      return { ...db.alarmState };
    },

    async dismissBooking(bookingId, checkOutAt) {
      const db = await ensureDb();
      const actor = requirePermission(db, 'admin.overview');
      db.alarmState.dismissedByBookingId[bookingId] = checkOutAt;
      appendAudit(db, actor, 'ALARM_STOP', 'BOOKING', bookingId, 'Stopped overdue check-out alarm.');
      writeStoredDb(db);
      return { ...db.alarmState };
    },
  },

  admin: {
    async getOverview(): Promise<AdminOverviewData> {
      const db = await ensureDb();
      requirePermission(db, 'admin.overview');
      if (expireStaleHoldsInPlace(db)) {
        writeStoredDb(db);
      }
      const todayIso = today();
      const monthPrefix = todayIso.slice(0, 7);

      const todayCheckInsCount = db.bookings.filter(
        (b) => b.checkInDate === todayIso && ['CONFIRMED', 'CHECKED_IN'].includes(b.status)
      ).length;
      const todayCheckOutsCount = db.bookings.filter(
        (b) => b.checkOutDate === todayIso && ['CHECKED_IN', 'COMPLETED'].includes(b.status)
      ).length;
      const pendingPaymentReviewsCount = db.bookings.filter(
        (b) => b.status === 'PAYMENT_SUBMITTED'
      ).length;

      const revenueStatuses = new Set<BookingStatus>(['CONFIRMED', 'CHECKED_IN', 'COMPLETED']);
      const monthBookings = db.bookings.filter((b) => b.createdAt.startsWith(monthPrefix));
      const monthRevenueBookings = monthBookings.filter((b) => revenueStatuses.has(b.status));

      const monthRevenueInr = monthRevenueBookings.reduce((s, b) => s + b.totalInr, 0);
      const monthTaxablePaise = monthRevenueBookings.reduce((s, b) => s + b.taxablePaise, 0);
      const monthGstPaise = monthRevenueBookings.reduce((s, b) => s + b.gstPaise, 0);

      const roomBoard = buildRoomBoard(db);
      const totalInventory = db.rooms.reduce((s, r) => s + r.inventory, 0);
      const bookedUnitsToday = roomBoard.filter((rb) => rb.boardStatus === 'BOOKED').length;
      const occupancyPct =
        totalInventory > 0 ? Math.min(100, Math.round((bookedUnitsToday / totalInventory) * 100)) : 0;

      const recentBookings = [...db.bookings]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 8)
        .map((b) => hydrateBooking(db, b));

      return {
        metrics: {
          todayCheckInsCount,
          todayCheckOutsCount,
          pendingPaymentReviewsCount,
          monthBookingsCount: monthBookings.length,
          monthRevenueInr,
          monthTaxablePaise,
          monthGstPaise,
          occupancyPct,
          bookedUnitsToday,
          totalInventory,
        },
        recentBookings,
        roomBoard,
      };
    },

    async listBookings(params) {
      const db = await ensureDb();
      requirePermission(db, 'admin.bookings');
      if (expireStaleHoldsInPlace(db)) {
        writeStoredDb(db);
      }

      const status = params?.status && params.status !== 'ALL' ? params.status : null;
      const q = params?.q?.trim().toLowerCase() || '';

      const filtered = db.bookings
        .filter((b) => {
          if (status && b.status !== status) return false;
          if (!q) return true;
          const payMatch = db.payments.some(
            (p) => p.bookingId === b.id && p.utr?.toLowerCase().includes(q)
          );
          return (
            b.bookingCode.toLowerCase().includes(q) ||
            b.guestName.toLowerCase().includes(q) ||
            b.guestEmail.toLowerCase().includes(q) ||
            b.guestPhone.toLowerCase().includes(q) ||
            b.roomName.toLowerCase().includes(q) ||
            (b.assignedRoomNumber || '').toLowerCase().includes(q) ||
            payMatch
          );
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((b) => hydrateBooking(db, b));

      return { bookings: filtered };
    },

    async getBookingDetail(id) {
      const db = await ensureDb();
      requirePermission(db, 'admin.bookings');
      const booking = db.bookings.find((b) => b.id === id || b.bookingCode === id);
      if (!booking) throw new Error('Booking not found.');
      const notifications = db.notifications
        .filter((n) => n.bookingId === booking.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return { booking: hydrateBooking(db, booking), notifications };
    },

    async createWalkInBooking(params) {
      const db = await ensureDb();
      const actor = requirePermission(db, 'admin.bookings');
      const { room, plan } = findRoomAndPlan(db, params.roomId, params.ratePlanId);
      const nights = diffNights(params.checkInDate, params.checkOutDate);
      if (nights < 1 || nights > 30) {
        throw new Error('Stay duration must be between 1 and 30 nights.');
      }

      const cleanEmail = normalizeEmail(params.guestEmail);
      let guestCustomer = db.customers.find((c) => c.email === cleanEmail);
      if (!guestCustomer) {
        guestCustomer = {
          id: uid('cust'),
          email: cleanEmail,
          name: params.guestName.trim(),
          phone: params.guestPhone.trim() || null,
          address: null,
          gstNumber: params.guestGstNumber?.trim() || null,
          role: 'CUSTOMER',
          status: 'ACTIVE',
          isDemo: true,
          createdAt: new Date().toISOString(),
        };
        db.customers.push(guestCustomer);
      }

      const q = calculateGstQuote({
        nightlyRateInr: plan.weekdayPriceInr,
        weekendRateInr: plan.weekendPriceInr,
        checkInIso: params.checkInDate,
        checkOutIso: params.checkOutDate,
        roomsCount: 1,
        gstConfig: {
          lowSlabMaxNightlyInr: db.settings.gstLowSlabMaxInr,
          lowRatePct: db.settings.gstLowPct,
          highRatePct: db.settings.gstHighPct,
        },
      });

      const taxablePaise = Math.round(q.taxableValueInr * 100);
      const cgstPaise = Math.round(q.cgstAmount * 100);
      const sgstPaise = Math.round(q.sgstAmount * 100);
      const gstPaise = Math.round(q.gstAmount * 100);
      const roundOffPaise = Math.round(q.roundOffAmount * 100);
      const nowIso = new Date().toISOString();
      const isImmediateCheckIn = params.checkInDate <= today();

      const paidNow = Math.max(0, Math.min(q.grandTotalInr, Math.round(params.amountPaidNowInr || 0)));

      const booking: DemoBookingRecord = {
        id: uid('bk'),
        bookingCode: generateBookingCode(),
        userId: guestCustomer.id,
        roomId: room.id,
        assignedRoomNumber: room.roomNumber,
        roomSlug: room.slug,
        roomName: room.name,
        ratePlanId: plan.id,
        ratePlanCode: plan.code,
        ratePlanName: plan.name,
        checkInDate: params.checkInDate,
        checkOutDate: params.checkOutDate,
        checkOutAt: `${params.checkOutDate}T${db.settings.checkOutHour || '11:00'}:00+05:30`,
        checkedInAt: isImmediateCheckIn ? nowIso : null,
        checkedOutAt: null,
        nights: q.nights,
        roomsCount: 1,
        adults: params.adults,
        children: params.children,
        guestName: params.guestName.trim(),
        guestEmail: cleanEmail,
        guestPhone: params.guestPhone.trim(),
        guestGstNumber: params.guestGstNumber?.trim()
          ? params.guestGstNumber.trim().toUpperCase()
          : null,
        specialRequests: null,
        nightlyRateInr: Math.round(q.taxableValueInr / q.nights),
        taxablePaise,
        gstRatePct: q.gstPercent,
        cgstPaise,
        sgstPaise,
        gstPaise,
        roundOffPaise,
        totalInr: q.grandTotalInr,
        amountPaidInr: paidNow,
        payNowPercent: db.settings.payNowPercent,
        amountDueNowInr: q.grandTotalInr,
        status: isImmediateCheckIn ? 'CHECKED_IN' : 'CONFIRMED',
        holdExpiresAt: null,
        internalNotes: params.internalNotes?.trim() || `Walk-in / desk booking created by ${actor.name}.`,
        cancelReason: null,
        isDemo: true,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      db.bookings.unshift(booking);
      room.cleaningStatus = 'CLEAN';
      room.needsCleaningSince = null;

      if (paidNow > 0 || params.paymentMethod !== 'PAY_AT_HOTEL') {
        const payment: DemoPaymentRecord = {
          id: uid('pay'),
          bookingId: booking.id,
          amountInr: paidNow > 0 ? paidNow : q.grandTotalInr,
          method: params.paymentMethod,
          upiId: db.settings.upiId,
          utr: params.utr?.trim() || `${params.paymentMethod}-DESK`,
          mediaKey: null,
          screenshotMime: null,
          screenshotOriginalName: null,
          status: 'CONFIRMED',
          rejectReason: null,
          reviewedAt: nowIso,
          createdAt: nowIso,
        };
        db.payments.unshift(payment);
        issueInvoiceAndReceiptForBooking(db, booking, payment);
      }

      appendAudit(
        db,
        actor,
        'BOOKING_CREATE_DESK',
        'BOOKING',
        booking.id,
        `Booked Room ${room.roomNumber} (${room.name}) for ${booking.guestName} (${booking.bookingCode}).`
      );
      writeStoredDb(db);
      return { booking: hydrateBooking(db, booking) };
    },

    async addBookingPayment({ bookingId, amountInr, method, utr }) {
      const db = await ensureDb();
      const actor = requirePermission(db, 'admin.bookings');
      const booking = db.bookings.find((b) => b.id === bookingId);
      if (!booking) throw new Error('Booking not found.');
      const cleanAmt = Math.max(1, Math.round(amountInr));
      const nowIso = new Date().toISOString();

      const payment: DemoPaymentRecord = {
        id: uid('pay'),
        bookingId: booking.id,
        amountInr: cleanAmt,
        method,
        upiId: db.settings.upiId,
        utr: utr?.trim() || `${method}-${Date.now().toString().slice(-6)}`,
        mediaKey: null,
        screenshotMime: null,
        screenshotOriginalName: null,
        status: 'CONFIRMED',
        rejectReason: null,
        reviewedAt: nowIso,
        createdAt: nowIso,
      };
      db.payments.unshift(payment);
      booking.amountPaidInr = (booking.amountPaidInr || 0) + cleanAmt;
      booking.updatedAt = nowIso;

      if (!db.invoices.some((i) => i.bookingId === booking.id)) {
        issueInvoiceAndReceiptForBooking(db, booking, payment);
      }

      appendAudit(
        db,
        actor,
        'PAYMENT_ADD',
        'BOOKING',
        booking.id,
        `Recorded ${method} payment ₹${cleanAmt} on ${booking.bookingCode}.`
      );
      writeStoredDb(db);
      return { booking: hydrateBooking(db, booking) };
    },

    async extendBookingStay({ bookingId, extraDays, extraHours = 0, issueSupplementaryInvoice = true }) {
      const db = await ensureDb();
      const actor = requirePermission(db, 'admin.bookings');
      const booking = db.bookings.find((b) => b.id === bookingId);
      if (!booking) throw new Error('Booking not found.');
      const room = db.rooms.find((r) => r.id === booking.roomId);
      const plan = room?.ratePlans.find((p) => p.id === booking.ratePlanId) || room?.ratePlans[0];

      const prevCheckOutDate = booking.checkOutDate;
      let newCheckOutDate = prevCheckOutDate;
      let newCheckOutAtMs = new Date(booking.checkOutAt).getTime();

      if (extraDays > 0) {
        newCheckOutDate = addDays(prevCheckOutDate, extraDays);
        newCheckOutAtMs = Math.max(
          Date.now() + extraDays * 24 * 60 * 60 * 1000,
          new Date(`${newCheckOutDate}T${db.settings.checkOutHour || '11:00'}:00+05:30`).getTime()
        );
      } else if (extraHours > 0) {
        newCheckOutAtMs = Math.max(Date.now(), newCheckOutAtMs) + extraHours * 60 * 60 * 1000;
      }

      const newCheckOutAt = new Date(newCheckOutAtMs).toISOString();
      let extraTotalInr = 0;
      let suppInvoice: DemoInvoiceRecord | null = null;

      if (extraDays > 0 && plan) {
        const suppQuote = calculateGstQuote({
          nightlyRateInr: plan.weekdayPriceInr,
          weekendRateInr: plan.weekendPriceInr,
          checkInIso: prevCheckOutDate,
          checkOutIso: newCheckOutDate,
          roomsCount: booking.roomsCount,
          gstConfig: {
            lowSlabMaxNightlyInr: db.settings.gstLowSlabMaxInr,
            lowRatePct: db.settings.gstLowPct,
            highRatePct: db.settings.gstHighPct,
          },
        });
        extraTotalInr = suppQuote.grandTotalInr;
        const taxableP = Math.round(suppQuote.taxableValueInr * 100);
        const cgstP = Math.round(suppQuote.cgstAmount * 100);
        const sgstP = Math.round(suppQuote.sgstAmount * 100);
        const gstP = Math.round(suppQuote.gstAmount * 100);
        const roundP = Math.round(suppQuote.roundOffAmount * 100);

        booking.nights += extraDays;
        booking.taxablePaise += taxableP;
        booking.cgstPaise += cgstP;
        booking.sgstPaise += sgstP;
        booking.gstPaise += gstP;
        booking.roundOffPaise += roundP;
        booking.totalInr += extraTotalInr;

        if (issueSupplementaryInvoice) {
          const fakePayment: DemoPaymentRecord = {
            id: uid('pay'),
            bookingId: booking.id,
            amountInr: extraTotalInr,
            method: 'EXTEND_DUE',
            upiId: db.settings.upiId,
            utr: `EXT-${booking.bookingCode}`,
            mediaKey: null,
            screenshotMime: null,
            screenshotOriginalName: null,
            status: 'CONFIRMED',
            rejectReason: null,
            reviewedAt: new Date().toISOString(),
            createdAt: new Date().toISOString(),
          };
          const issued = issueInvoiceAndReceiptForBooking(
            db,
            booking,
            fakePayment,
            taxableP,
            extraTotalInr,
            { cgstPaise: cgstP, sgstPaise: sgstP, roundOffPaise: roundP }
          );
          suppInvoice = issued.invoice;
        }
      }

      booking.checkOutDate = newCheckOutDate;
      booking.checkOutAt = newCheckOutAt;
      booking.updatedAt = new Date().toISOString();
      delete db.alarmState.snoozedUntilByBookingId[booking.id];
      delete db.alarmState.dismissedByBookingId[booking.id];

      appendAudit(
        db,
        actor,
        'BOOKING_EXTEND',
        'BOOKING',
        booking.id,
        `Extended stay on ${booking.bookingCode} (${extraDays}d ${extraHours}h).`
      );
      writeStoredDb(db);
      return { booking: hydrateBooking(db, booking), invoice: suppInvoice };
    },

    async checkOutRoomBooking(bookingId) {
      const db = await ensureDb();
      const actor = requirePermission(db, 'admin.bookings');
      const booking = db.bookings.find((b) => b.id === bookingId);
      if (!booking) throw new Error('Booking not found.');

      const nowIso = new Date().toISOString();
      booking.status = 'COMPLETED';
      booking.checkedOutAt = nowIso;
      booking.updatedAt = nowIso;

      const room = db.rooms.find((r) => r.id === booking.roomId);
      if (room) {
        room.cleaningStatus = 'CLEANING';
        room.needsCleaningSince = nowIso;
        db.cleaningLogs.unshift({
          id: uid('cln'),
          roomId: room.id,
          roomNumber: room.roomNumber,
          roomName: room.name,
          action: 'MARKED_DIRTY',
          note: `Guest checked out (${booking.guestName} / ${booking.bookingCode}). Ready for cleaning.`,
          staffName: actor.name,
          createdAt: nowIso,
        });
      }

      // Free any parking slot tied to this room
      for (const slot of db.parkingSlots) {
        if (slot.roomNumber === booking.assignedRoomNumber && slot.status === 'OCCUPIED') {
          slot.status = 'FREE';
          slot.roomNumber = null;
          slot.guestName = null;
          slot.vehicleNumber = null;
          slot.assignedAt = null;
          slot.assignedBy = null;
        }
      }

      delete db.alarmState.snoozedUntilByBookingId[booking.id];
      delete db.alarmState.dismissedByBookingId[booking.id];

      appendAudit(
        db,
        actor,
        'BOOKING_CHECKOUT',
        'BOOKING',
        booking.id,
        `Checked out Room ${booking.assignedRoomNumber} (${booking.guestName}); marked for cleaning.`
      );
      writeStoredDb(db);
      return { booking: hydrateBooking(db, booking) };
    },

    async cancelRoomBooking(bookingId, reason) {
      const db = await ensureDb();
      const actor = requirePermission(db, 'admin.bookings');
      const booking = db.bookings.find((b) => b.id === bookingId);
      if (!booking) throw new Error('Booking not found.');
      const cleanReason = reason.trim();
      if (cleanReason.length < 3) {
        throw new Error('Please enter a brief reason for cancelling.');
      }

      const nowIso = new Date().toISOString();
      booking.status = 'CANCELLED';
      booking.cancelReason = cleanReason;
      booking.updatedAt = nowIso;
      delete db.alarmState.snoozedUntilByBookingId[booking.id];
      delete db.alarmState.dismissedByBookingId[booking.id];

      addNotification(db, {
        bookingId: booking.id,
        bookingCode: booking.bookingCode,
        audience: 'USER',
        recipientEmail: booking.guestEmail,
        title: 'Booking cancelled by property',
        message: `${booking.bookingCode}: ${cleanReason}`,
      });

      appendAudit(
        db,
        actor,
        'BOOKING_CANCEL_ADMIN',
        'BOOKING',
        booking.id,
        `Cancelled ${booking.bookingCode} (${cleanReason}).`
      );
      writeStoredDb(db);
      return { booking: hydrateBooking(db, booking) };
    },

    async markRoomCleaned(roomId, note) {
      const db = await ensureDb();
      const actor = requirePermission(db, 'admin.overview');
      const room = db.rooms.find((r) => r.id === roomId);
      if (!room) throw new Error('Room not found.');

      const nowIso = new Date().toISOString();
      room.cleaningStatus = 'CLEAN';
      room.needsCleaningSince = null;
      room.cleanedBy = actor.name;
      room.cleanedAt = nowIso;

      db.cleaningLogs.unshift({
        id: uid('cln'),
        roomId: room.id,
        roomNumber: room.roomNumber,
        roomName: room.name,
        action: 'MARKED_CLEAN',
        note: note?.trim() || `Marked clean and inspected by ${actor.name}.`,
        staffName: actor.name,
        createdAt: nowIso,
      });

      appendAudit(db, actor, 'ROOM_CLEANED', 'ROOM', room.id, `Room ${room.roomNumber} marked CLEAN.`);
      writeStoredDb(db);
    },

    async confirmPayment(id, note) {
      const db = await ensureDb();
      const actor = requirePermission(db, 'admin.bookings');
      const booking = db.bookings.find((b) => b.id === id);
      if (!booking) throw new Error('Booking not found.');
      const payment = db.payments
        .filter((p) => p.bookingId === booking.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
      if (!payment) {
        throw new Error('No uploaded payment record found for this booking.');
      }

      const nowIso = new Date().toISOString();
      payment.status = 'CONFIRMED';
      payment.reviewedAt = nowIso;
      booking.status = 'CONFIRMED';
      booking.amountPaidInr = booking.totalInr;
      booking.updatedAt = nowIso;
      if (note?.trim()) {
        booking.internalNotes = note.trim();
      }

      let invoice = db.invoices.find((inv) => inv.bookingId === booking.id);
      let receipt = db.receipts.find((rcp) => rcp.bookingId === booking.id);
      if (!invoice || !receipt) {
        const issued = issueInvoiceAndReceiptForBooking(db, booking, payment);
        invoice = issued.invoice;
        receipt = issued.receipt;
      }

      addNotification(db, {
        bookingId: booking.id,
        bookingCode: booking.bookingCode,
        audience: 'USER',
        recipientEmail: booking.guestEmail,
        title: 'Booking confirmed & GST invoice ready',
        message: `${booking.bookingCode} is confirmed. Invoice ${invoice.invoiceNumber} is ready to download.`,
      });

      appendAudit(db, actor, 'PAYMENT_CONFIRM', 'BOOKING', booking.id, `Confirmed UPI payment on ${booking.bookingCode}.`);
      writeStoredDb(db);
      return { booking: hydrateBooking(db, booking), invoice, receipt };
    },

    async rejectPayment(id, reason) {
      const db = await ensureDb();
      const actor = requirePermission(db, 'admin.bookings');
      const booking = db.bookings.find((b) => b.id === id);
      if (!booking) throw new Error('Booking not found.');
      const cleanReason = reason.trim();
      if (cleanReason.length < 3) {
        throw new Error('Please enter a short reason for rejecting payment proof.');
      }

      const payment = db.payments
        .filter((p) => p.bookingId === booking.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
      const nowIso = new Date().toISOString();
      if (payment) {
        payment.status = 'REJECTED';
        payment.rejectReason = cleanReason;
        payment.reviewedAt = nowIso;
      }

      booking.status = 'PAYMENT_REJECTED';
      booking.updatedAt = nowIso;

      addNotification(db, {
        bookingId: booking.id,
        bookingCode: booking.bookingCode,
        audience: 'USER',
        recipientEmail: booking.guestEmail,
        title: 'Payment screenshot rejected',
        message: `${booking.bookingCode}: ${cleanReason} Please upload a clear payment proof again.`,
      });

      appendAudit(db, actor, 'PAYMENT_REJECT', 'BOOKING', booking.id, `Rejected payment on ${booking.bookingCode}: ${cleanReason}`);
      writeStoredDb(db);
      return { booking: hydrateBooking(db, booking) };
    },

    async updateBookingStatus(id, status) {
      const db = await ensureDb();
      const actor = requirePermission(db, 'admin.bookings');
      const booking = db.bookings.find((b) => b.id === id);
      if (!booking) throw new Error('Booking not found.');
      const nowIso = new Date().toISOString();
      booking.status = status;
      if (status === 'CHECKED_IN' && !booking.checkedInAt) {
        booking.checkedInAt = nowIso;
      }
      if (status === 'COMPLETED' && !booking.checkedOutAt) {
        booking.checkedOutAt = nowIso;
      }
      booking.updatedAt = nowIso;
      appendAudit(db, actor, 'BOOKING_STATUS', 'BOOKING', booking.id, `Changed ${booking.bookingCode} status to ${status}.`);
      writeStoredDb(db);
      return { booking: hydrateBooking(db, booking) };
    },

    async updateBookingNotes(id, notes) {
      const db = await ensureDb();
      requirePermission(db, 'admin.bookings');
      const booking = db.bookings.find((b) => b.id === id);
      if (!booking) throw new Error('Booking not found.');
      booking.internalNotes = notes;
      booking.updatedAt = new Date().toISOString();
      writeStoredDb(db);
      return { booking: hydrateBooking(db, booking) };
    },

    async listCustomers(q) {
      const db = await ensureDb();
      requirePermission(db, 'admin.customers');
      const search = q?.trim().toLowerCase() || '';
      const validSpend = new Set<BookingStatus>(['CONFIRMED', 'CHECKED_IN', 'COMPLETED']);

      const customers: AdminCustomerRow[] = db.customers
        .filter((c) => c.role === 'CUSTOMER')
        .filter((c) => {
          if (!search) return true;
          return (
            c.name.toLowerCase().includes(search) ||
            c.email.toLowerCase().includes(search) ||
            (c.phone || '').toLowerCase().includes(search)
          );
        })
        .map((c) => {
          const bks = db.bookings.filter((b) => b.userId === c.id || b.guestEmail === c.email);
          const totalSpentInr = bks
            .filter((b) => validSpend.has(b.status))
            .reduce((s, b) => s + b.totalInr, 0);
          const latestStay = [...bks].sort((a, b) => b.checkInDate.localeCompare(a.checkInDate))[0]?.checkInDate || null;
          return {
            ...c,
            totalBookings: bks.length,
            totalSpentInr,
            lastStayDate: latestStay,
          };
        })
        .sort((a, b) => a.name.localeCompare(b.name));

      return { customers };
    },

    async getCustomerDetail(id) {
      const db = await ensureDb();
      requirePermission(db, 'admin.customers');
      const customer = db.customers.find((c) => c.id === id);
      if (!customer) throw new Error('Customer not found.');
      const bookings = db.bookings
        .filter((b) => b.userId === customer.id || b.guestEmail === customer.email)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((b) => hydrateBooking(db, b));
      const bIds = new Set(bookings.map((b) => b.id));
      const invoices = db.invoices
        .filter((inv) => bIds.has(inv.bookingId))
        .map((inv) => hydrateInvoice(db, inv))
        .filter((v): v is DemoInvoiceView => Boolean(v));
      return { customer, bookings, invoices };
    },

    async updateCustomer(id, data) {
      const db = await ensureDb();
      const actor = requirePermission(db, 'admin.customers');
      const customer = db.customers.find((c) => c.id === id);
      if (!customer) throw new Error('Customer not found.');
      if (data.name !== undefined && data.name.trim().length >= 2) customer.name = data.name.trim();
      if (data.phone !== undefined) customer.phone = data.phone?.trim() || null;
      if (data.address !== undefined) customer.address = data.address?.trim() || null;
      if (data.gstNumber !== undefined) customer.gstNumber = data.gstNumber?.trim() || null;
      appendAudit(db, actor, 'CUSTOMER_UPDATE', 'CUSTOMER', customer.id, `Updated details for ${customer.name}.`);
      writeStoredDb(db);
      return { customer };
    },

    async listRooms() {
      const db = await ensureDb();
      requirePermission(db, 'admin.rooms');
      return {
        rooms: db.rooms
          .map((r) => ({
            ...r,
            blocks: db.roomBlocks.filter((b) => b.roomId === r.id),
          }))
          .sort((a, b) => a.roomNumber.localeCompare(b.roomNumber)),
      };
    },

    async updateRoom(id, data) {
      const db = await ensureDb();
      const actor = requirePermission(db, 'admin.rooms');
      const room = db.rooms.find((r) => r.id === id);
      if (!room) throw new Error('Room not found.');
      if (data.roomNumber !== undefined && data.roomNumber.trim()) room.roomNumber = data.roomNumber.trim();
      if (data.name !== undefined && data.name.trim()) room.name = data.name.trim();
      if (data.inventory !== undefined && data.inventory >= 0) room.inventory = data.inventory;
      if (data.maxSleeps !== undefined && data.maxSleeps >= 1) room.maxSleeps = data.maxSleeps;
      if (data.bathroomCount !== undefined && data.bathroomCount >= 1) room.bathroomCount = data.bathroomCount;
      if (data.sizeMetricLabel !== undefined) room.sizeMetricLabel = data.sizeMetricLabel;
      if (data.sizeSqFtLabel !== undefined) room.sizeSqFtLabel = data.sizeSqFtLabel;
      if (data.sizeLabel !== undefined) room.sizeLabel = data.sizeLabel;
      if (data.bedType !== undefined) room.bedType = data.bedType;
      if (data.description !== undefined) room.description = data.description;
      if (data.images !== undefined) room.images = [...data.images];
      if (data.amenities !== undefined) room.amenities = { ...data.amenities };
      if (data.showOnWebsite !== undefined) room.showOnWebsite = data.showOnWebsite;
      if (data.ratePlans) {
        for (const update of data.ratePlans) {
          const target = room.ratePlans.find((rp) => rp.id === update.id);
          if (target) {
            target.weekdayPriceInr = Math.max(0, Math.round(update.weekdayPriceInr));
            target.weekendPriceInr = Math.max(0, Math.round(update.weekendPriceInr));
          }
        }
      }
      appendAudit(db, actor, 'ROOM_UPDATE', 'ROOM', room.id, `Updated Room ${room.roomNumber} (${room.name}).`);
      writeStoredDb(db);
    },

    async uploadRoomPhoto(file) {
      const db = await ensureDb();
      requirePermission(db, 'admin.rooms');
      const compressed = await compressRoomPhotoFile(file);
      const key = `room_img_${uid('media')}`;
      await saveMediaDataUrl(key, compressed);
      return { mediaRef: `media:${key}` };
    },

    async createRoomBlock({ roomId, startDate, endDate, reason }) {
      const db = await ensureDb();
      const actor = requirePermission(db, 'admin.rooms');
      const room = db.rooms.find((r) => r.id === roomId);
      if (!room) throw new Error('Room not found.');
      if (endDate < startDate) {
        throw new Error('End date must be on or after start date.');
      }
      db.roomBlocks.unshift({
        id: uid('blk'),
        roomId: room.id,
        roomName: room.name,
        startDate,
        endDate,
        reason: reason?.trim() || 'Maintenance / owner hold',
        createdAt: new Date().toISOString(),
      });
      appendAudit(db, actor, 'ROOM_BLOCK', 'ROOM', room.id, `Blocked ${room.name} (${startDate} to ${endDate}).`);
      writeStoredDb(db);
    },

    async deleteRoomBlock(blockId) {
      const db = await ensureDb();
      requirePermission(db, 'admin.rooms');
      db.roomBlocks = db.roomBlocks.filter((b) => b.id !== blockId);
      writeStoredDb(db);
    },

    async listInvoices() {
      const db = await ensureDb();
      requirePermission(db, 'admin.invoices');
      const invoices = db.invoices
        .map((inv) => hydrateInvoice(db, inv))
        .filter((v): v is DemoInvoiceView => Boolean(v))
        .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));
      return { invoices };
    },

    async getReports() {
      const db = await ensureDb();
      requirePermission(db, 'admin.reports');
      const map = new Map<string, AdminReportRow>();
      for (const inv of db.invoices) {
        const month = inv.issuedAt.slice(0, 7);
        const existing = map.get(month) ?? {
          month,
          bookingsCount: 0,
          taxableInr: 0,
          cgstInr: 0,
          sgstInr: 0,
          gstInr: 0,
          totalRevenueInr: 0,
        };
        existing.bookingsCount += 1;
        existing.taxableInr += Math.round(inv.taxablePaise / 100);
        existing.cgstInr += Math.round((inv.cgstPaise / 100) * 100) / 100;
        existing.sgstInr += Math.round((inv.sgstPaise / 100) * 100) / 100;
        existing.gstInr += Math.round(((inv.cgstPaise + inv.sgstPaise) / 100) * 100) / 100;
        existing.totalRevenueInr += inv.grandTotalInr;
        map.set(month, existing);
      }
      const monthly = Array.from(map.values()).sort((a, b) => b.month.localeCompare(a.month));
      return { monthly };
    },

    async listReviews() {
      const db = await ensureDb();
      requirePermission(db, 'admin.reviews');
      return { reviews: [...db.reviews].sort((a, b) => b.createdAt.localeCompare(a.createdAt)) };
    },

    async toggleReviewVisibility(id, hidden) {
      const db = await ensureDb();
      const actor = requirePermission(db, 'admin.reviews');
      const rev = db.reviews.find((r) => r.id === id);
      if (!rev) throw new Error('Review not found.');
      rev.hidden = hidden;
      appendAudit(db, actor, 'REVIEW_MOD', 'REVIEW', id, `${hidden ? 'Hid' : 'Unhid'} review by ${rev.authorName}.`);
      writeStoredDb(db);
      return { review: rev };
    },

    async deleteReview(id) {
      const db = await ensureDb();
      const actor = requirePermission(db, 'admin.reviews');
      const rev = db.reviews.find((r) => r.id === id);
      db.reviews = db.reviews.filter((r) => r.id !== id);
      appendAudit(db, actor, 'REVIEW_DELETE', 'REVIEW', id, `Deleted review by ${rev?.authorName || id}.`);
      writeStoredDb(db);
    },

    async getSettings() {
      const db = await ensureDb();
      requirePermission(db, 'admin.settings');
      return { settings: { ...db.settings } };
    },

    async updateSettings(data) {
      const db = await ensureDb();
      const actor = requirePermission(db, 'admin.settings');
      if (data.rolePermissions && actor.role !== 'SUPER_ADMIN') {
        throw new Error('Only Super Admin can change role permissions.');
      }
      db.settings = {
        ...db.settings,
        ...data,
        rolePermissions: normalizeRolePermissionMatrix(
          data.rolePermissions || db.settings.rolePermissions
        ),
      };

      // Sync parking slot count if changed
      if (typeof data.parkingSlotsCount === 'number' && data.parkingSlotsCount >= 1) {
        const target = Math.min(40, Math.max(1, data.parkingSlotsCount));
        while (db.parkingSlots.length < target) {
          db.parkingSlots.push({
            slotCode: `P${db.parkingSlots.length + 1}`,
            status: 'FREE',
            roomNumber: null,
            guestName: null,
            vehicleNumber: null,
            assignedAt: null,
            assignedBy: null,
          });
        }
        if (db.parkingSlots.length > target) {
          db.parkingSlots = db.parkingSlots.slice(0, target);
        }
      }

      appendAudit(db, actor, 'SETTINGS_UPDATE', 'SETTINGS', 'global', 'Updated property / operational settings.');
      writeStoredDb(db);
      return { settings: { ...db.settings } };
    },

    async listAllAccounts() {
      const db = await ensureDb();
      requirePermission(db, 'admin.users');
      return {
        accounts: [...db.customers].sort((a, b) => a.role.localeCompare(b.role)),
        auditLogs: [...db.auditLogs],
      };
    },

    async createStaffOrUserAccount({ name, email, role, phone }) {
      const db = await ensureDb();
      const actor = requirePermission(db, 'admin.users');
      const cleanEmail = normalizeEmail(email);
      if (!isValidEmail(cleanEmail)) {
        throw new Error('Please enter a valid email address.');
      }
      if (db.customers.some((c) => c.email === cleanEmail)) {
        throw new Error('An account with this email already exists.');
      }
      const created: DemoCustomerRecord = {
        id: uid('cust'),
        email: cleanEmail,
        name: name.trim(),
        phone: phone?.trim() || null,
        address: null,
        gstNumber: null,
        role,
        status: 'ACTIVE',
        isDemo: true,
        createdAt: new Date().toISOString(),
      };
      db.customers.unshift(created);
      appendAudit(
        db,
        actor,
        'USER_CREATE',
        'ACCOUNT',
        created.id,
        `Created ${role} account for ${created.name} (${created.email}).`
      );
      writeStoredDb(db);
      return { account: created };
    },

    async updateAccountRoleOrStatus(id, params) {
      const db = await ensureDb();
      const actor = requirePermission(db, 'admin.users');
      const account = db.customers.find((c) => c.id === id);
      if (!account) throw new Error('Account not found.');
      if (account.id === actor.id && params.status === 'INACTIVE') {
        throw new Error('You cannot deactivate your own active Super Admin session.');
      }
      if (params.role !== undefined) account.role = params.role;
      if (params.status !== undefined) account.status = params.status;
      if (params.name !== undefined && params.name.trim().length >= 2) account.name = params.name.trim();
      if (params.phone !== undefined) account.phone = params.phone?.trim() || null;

      appendAudit(
        db,
        actor,
        'USER_UPDATE',
        'ACCOUNT',
        account.id,
        `Updated ${account.email} (${account.role}, ${account.status}).`
      );
      writeStoredDb(db);
      return { account };
    },

    async resetDemoData() {
      const db = await ensureDb();
      const actor = requireAdminCustomer(db);
      const currentSession = readStoredSession();
      await clearAllDemoStorage();
      const fresh = await createSeededDemoDb();
      writeStoredDb(fresh);
      if (currentSession) {
        const preserved = fresh.customers.find(
          (c) => c.email === normalizeEmail(currentSession.email) || c.email === actor.email
        );
        if (preserved) {
          writeStoredSession({ userId: preserved.id, email: preserved.email });
        }
      }
    },
  },

  housekeeping: {
    async getPanelData() {
      const db = await ensureDb();
      requirePermission(db, 'housekeeping.panel');
      const todayIso = today();
      const roomBoard = buildRoomBoard(db);
      const arrivalsToday = db.bookings
        .filter((b) => b.checkInDate === todayIso && ['CONFIRMED', 'CHECKED_IN'].includes(b.status))
        .map((b) => hydrateBooking(db, b));
      const departuresToday = db.bookings
        .filter((b) => b.checkOutDate === todayIso && ['CHECKED_IN', 'COMPLETED'].includes(b.status))
        .map((b) => hydrateBooking(db, b));

      return {
        rooms: [...db.rooms].sort((a, b) => a.roomNumber.localeCompare(b.roomNumber)),
        roomBoard,
        arrivalsToday,
        departuresToday,
        checklist: [...db.cleaningChecklist],
        cleaningLogs: [...db.cleaningLogs].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
        issues: [...db.reportedIssues].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      };
    },

    async markRoomClean(roomId, note) {
      const db = await ensureDb();
      const actor = requirePermission(db, 'housekeeping.panel');
      const room = db.rooms.find((r) => r.id === roomId);
      if (!room) throw new Error('Room not found.');
      const nowIso = new Date().toISOString();
      room.cleaningStatus = 'CLEAN';
      room.needsCleaningSince = null;
      room.cleanedBy = actor.name;
      room.cleanedAt = nowIso;
      db.cleaningLogs.unshift({
        id: uid('cln'),
        roomId: room.id,
        roomNumber: room.roomNumber,
        roomName: room.name,
        action: 'MARKED_CLEAN',
        note: note?.trim() || `Cleaned & ready by ${actor.name}.`,
        staffName: actor.name,
        createdAt: nowIso,
      });
      appendAudit(db, actor, 'HOUSEKEEPING_CLEAN', 'ROOM', room.id, `Room ${room.roomNumber} marked CLEAN.`);
      writeStoredDb(db);
    },

    async toggleChecklistItem(itemId) {
      const db = await ensureDb();
      requirePermission(db, 'housekeeping.panel');
      const item = db.cleaningChecklist.find((i) => i.id === itemId);
      if (!item) throw new Error('Checklist item not found.');
      item.completed = !item.completed;
      item.updatedAt = new Date().toISOString();
      writeStoredDb(db);
    },

    async reportIssue({ roomNumber, category, note, file }) {
      const db = await ensureDb();
      const actor = requirePermission(db, 'housekeeping.panel');
      const room = db.rooms.find((r) => r.roomNumber === roomNumber);
      let mediaKey: string | null = null;
      if (file) {
        const compressed = await compressReviewPhotoFile(file);
        mediaKey = `iss_${uid('media')}`;
        await saveMediaDataUrl(mediaKey, compressed);
      }
      const created: DemoIssueRecord = {
        id: uid('iss'),
        roomNumber,
        roomName: room?.name || `Room ${roomNumber}`,
        category,
        note: note.trim(),
        mediaKey,
        status: 'OPEN',
        reportedBy: actor.name,
        reportedRole: actor.role,
        createdAt: new Date().toISOString(),
        resolvedAt: null,
      };
      db.reportedIssues.unshift(created);
      appendAudit(db, actor, 'ISSUE_REPORT', 'ISSUE', created.id, `Reported ${category} on Room ${roomNumber}.`);
      writeStoredDb(db);
      return { issue: created };
    },

    async resolveIssue(issueId) {
      const db = await ensureDb();
      const actor = requireSessionCustomer(db);
      const issue = db.reportedIssues.find((i) => i.id === issueId);
      if (!issue) throw new Error('Issue not found.');
      issue.status = 'RESOLVED';
      issue.resolvedAt = new Date().toISOString();
      appendAudit(db, actor, 'ISSUE_RESOLVE', 'ISSUE', issue.id, `Resolved issue on Room ${issue.roomNumber}.`);
      writeStoredDb(db);
    },
  },

  security: {
    async getPanelData() {
      const db = await ensureDb();
      requirePermission(db, 'security.panel');
      const todayIso = today();
      const inHouseGuests = db.bookings
        .filter((b) => b.status === 'CHECKED_IN')
        .sort((a, b) => a.assignedRoomNumber.localeCompare(b.assignedRoomNumber))
        .map((b) => hydrateBooking(db, b));
      const departuresToday = db.bookings
        .filter((b) => b.checkOutDate === todayIso && ['CHECKED_IN', 'COMPLETED'].includes(b.status))
        .map((b) => hydrateBooking(db, b));
      return {
        parkingSlots: [...db.parkingSlots],
        inHouseGuests,
        departuresToday,
        visitors: [...db.visitors].sort((a, b) => b.checkedInAt.localeCompare(a.checkedInAt)),
        incidents: db.reportedIssues
          .filter((i) => i.category === 'SECURITY' || i.reportedRole === 'SECURITY')
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      };
    },

    async assignParkingSlot({ slotCode, roomNumber, guestName, vehicleNumber }) {
      const db = await ensureDb();
      const actor = requirePermission(db, 'security.panel');
      const slot = db.parkingSlots.find((s) => s.slotCode === slotCode);
      if (!slot) throw new Error('Parking slot not found.');
      slot.status = 'OCCUPIED';
      slot.roomNumber = roomNumber.trim();
      slot.guestName = guestName.trim();
      slot.vehicleNumber = vehicleNumber.trim().toUpperCase();
      slot.assignedAt = new Date().toISOString();
      slot.assignedBy = actor.name;
      appendAudit(
        db,
        actor,
        'PARKING_ASSIGN',
        'PARKING',
        slotCode,
        `Assigned ${slotCode} to Room ${roomNumber} (${slot.vehicleNumber}).`
      );
      writeStoredDb(db);
    },

    async freeParkingSlot(slotCode) {
      const db = await ensureDb();
      const actor = requirePermission(db, 'security.panel');
      const slot = db.parkingSlots.find((s) => s.slotCode === slotCode);
      if (!slot) throw new Error('Parking slot not found.');
      slot.status = 'FREE';
      slot.roomNumber = null;
      slot.guestName = null;
      slot.vehicleNumber = null;
      slot.assignedAt = null;
      slot.assignedBy = null;
      appendAudit(db, actor, 'PARKING_FREE', 'PARKING', slotCode, `Freed parking slot ${slotCode}.`);
      writeStoredDb(db);
    },

    async addVisitor({ name, phone, visitingRoomNumber, purpose }) {
      const db = await ensureDb();
      const actor = requirePermission(db, 'security.panel');
      const visitor = {
        id: uid('vis'),
        name: name.trim(),
        phone: phone.trim(),
        visitingRoomNumber: visitingRoomNumber.trim(),
        purpose: purpose.trim(),
        checkedInAt: new Date().toISOString(),
        checkedOutAt: null,
        loggedBy: actor.name,
      };
      db.visitors.unshift(visitor);
      appendAudit(
        db,
        actor,
        'VISITOR_IN',
        'VISITOR',
        visitor.id,
        `Logged visitor ${visitor.name} for Room ${visitor.visitingRoomNumber}.`
      );
      writeStoredDb(db);
      return { visitor };
    },

    async signOutVisitor(visitorId) {
      const db = await ensureDb();
      const actor = requirePermission(db, 'security.panel');
      const vis = db.visitors.find((v) => v.id === visitorId);
      if (!vis) throw new Error('Visitor entry not found.');
      vis.checkedOutAt = new Date().toISOString();
      appendAudit(db, actor, 'VISITOR_OUT', 'VISITOR', vis.id, `Signed out visitor ${vis.name}.`);
      writeStoredDb(db);
    },

    async addIncidentNote({ roomNumber, note, file }) {
      const db = await ensureDb();
      const actor = requirePermission(db, 'security.panel');
      const room = db.rooms.find((r) => r.roomNumber === roomNumber);
      let mediaKey: string | null = null;
      if (file) {
        const compressed = await compressReviewPhotoFile(file);
        mediaKey = `sec_${uid('media')}`;
        await saveMediaDataUrl(mediaKey, compressed);
      }
      const created: DemoIssueRecord = {
        id: uid('sec'),
        roomNumber,
        roomName: room?.name || (roomNumber === 'Gate' ? 'Main Gate' : `Room ${roomNumber}`),
        category: 'SECURITY',
        note: note.trim(),
        mediaKey,
        status: 'OPEN',
        reportedBy: actor.name,
        reportedRole: actor.role,
        createdAt: new Date().toISOString(),
        resolvedAt: null,
      };
      db.reportedIssues.unshift(created);
      appendAudit(db, actor, 'SECURITY_INCIDENT', 'ISSUE', created.id, `Security incident on ${created.roomName}.`);
      writeStoredDb(db);
      return { issue: created };
    },
  },
};
