import { User } from '@/lib/types';
import {
  ADMIN_DEMO_EMAIL,
  deriveDisplayName,
  isValidEmail,
  normalizeEmail,
  resolveDemoRole,
} from '@/src/lib/auth';
import { calculateGstQuote, diffNights, getFinancialYearLabel, today } from '@/src/utils/dateAndPrice';
import { compressPaymentScreenshotFile } from './screenshots';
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
  DemoNotificationRecord,
  DemoPaymentRecord,
  DemoRoomRecord,
  HighlandApiClient,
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
  let db = readStoredDb();
  if (!db) {
    db = await createSeededDemoDb();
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
  const room = db.rooms.find((r) => r.id === roomIdOrSlug || r.slug === roomIdOrSlug);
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

  return {
    ...booking,
    room: {
      id: room?.id ?? booking.roomId,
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
    role: resolveDemoRole(customer.email),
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
  return found;
}

function requireAdminCustomer(db: DemoDbState): DemoCustomerRecord {
  const customer = requireSessionCustomer(db);
  if (resolveDemoRole(customer.email) !== 'ADMIN') {
    throw new Error('Admin access is required for this action.');
  }
  return customer;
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

export const demoApiAdapter: HighlandApiClient = {
  auth: {
    async getSession() {
      const db = await ensureDb();
      const session = readStoredSession();
      if (!session) return { user: null };
      const customer =
        db.customers.find((c) => c.id === session.userId) ||
        db.customers.find((c) => c.email === normalizeEmail(session.email));
      return { user: customer ? toAuthUser(customer) : null };
    },

    async checkEmail(email) {
      const clean = normalizeEmail(email);
      if (!isValidEmail(clean)) {
        throw new Error('Please enter a valid email address.');
      }
      const db = await ensureDb();
      const existing = db.customers.find((c) => c.email === clean);
      // In demo mode any existing email goes to password login;
      // if it is unknown, still let user either sign up or sign in quickly
      return {
        exists: Boolean(existing),
        firstName: existing ? existing.name.split(' ')[0] : null,
      };
    },

    async login({ email, name }) {
      const clean = normalizeEmail(email);
      if (!isValidEmail(clean)) {
        throw new Error('Please enter a valid email address.');
      }
      const db = await ensureDb();
      let customer = db.customers.find((c) => c.email === clean);
      const role = resolveDemoRole(clean);

      if (!customer) {
        customer = {
          id: uid('cust'),
          email: clean,
          name: deriveDisplayName(clean, name),
          phone: null,
          address: null,
          gstNumber: null,
          role,
          isDemo: true,
          createdAt: new Date().toISOString(),
        };
        db.customers.push(customer);
        writeStoredDb(db);
      } else if (customer.role !== role) {
        customer.role = role;
        writeStoredDb(db);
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
        if (name && name.trim().length >= 2) existing.name = name.trim();
        if (phone !== undefined) existing.phone = phone.trim() || existing.phone;
        existing.role = role;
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
      if (!isValidEmail(clean)) {
        throw new Error('Please enter a valid email address.');
      }
      return {
        message: 'Demo mode: any password works for sign-in with your email address.',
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

  rooms: {
    async getPropertyDetails({ checkIn, checkOut }) {
      const db = await ensureDb();
      if (expireStaleHoldsInPlace(db)) {
        writeStoredDb(db);
      }

      const rooms = db.rooms.map((r) => {
        const avail =
          checkIn && checkOut && checkOut > checkIn
            ? checkAvailability(db, r, checkIn, checkOut)
            : { availableUnits: r.inventory, isBlocked: false };
        return {
          id: r.id,
          slug: r.slug,
          name: r.name,
          sizeMetricLabel: r.sizeMetricLabel,
          sizeSqFtLabel: r.sizeSqFtLabel,
          sizeLabel: r.sizeLabel,
          bedType: r.bedType,
          maxSleeps: r.maxSleeps,
          inventory: r.inventory,
          availableUnits: avail.availableUnits,
          isBlocked: avail.isBlocked,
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
        roomSlug: room.slug,
        roomName: room.name,
        ratePlanId: plan.id,
        ratePlanCode: plan.code,
        ratePlanName: plan.name,
        checkInDate: params.checkInDate,
        checkOutDate: params.checkOutDate,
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
        payNowPercent: db.settings.payNowPercent,
        amountDueNowInr: Math.round((q.grandTotalInr * db.settings.payNowPercent) / 100),
        status: 'PENDING_PAYMENT',
        holdExpiresAt,
        internalNotes: null,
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
      const isAdmin = resolveDemoRole(customer.email) === 'ADMIN';
      if (!isAdmin && booking.userId !== customer.id && booking.guestEmail !== customer.email) {
        throw new Error('You do not have permission to view this booking.');
      }
      return { booking: hydrateBooking(db, booking) };
    },

    async cancel(id) {
      const db = await ensureDb();
      const customer = requireSessionCustomer(db);
      const booking = db.bookings.find((b) => b.id === id);
      if (!booking) throw new Error('Booking not found.');
      const isAdmin = resolveDemoRole(customer.email) === 'ADMIN';
      if (!isAdmin && booking.userId !== customer.id) {
        throw new Error('You do not have permission to cancel this booking.');
      }
      if (!['PENDING_PAYMENT', 'PAYMENT_SUBMITTED', 'PAYMENT_REJECTED', 'CONFIRMED'].includes(booking.status)) {
        throw new Error(`Cannot cancel a booking with status ${booking.status}.`);
      }
      booking.status = 'CANCELLED';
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
      if (booking.userId !== customer.id && resolveDemoRole(customer.email) !== 'ADMIN') {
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
      return getMediaDataUrl(mediaKey);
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
      const isAdmin = resolveDemoRole(customer.email) === 'ADMIN';
      if (!isAdmin && view.booking.userId !== customer.id) return null;
      return view;
    },

    async getReceiptDetail(receiptId) {
      const db = await ensureDb();
      const customer = requireSessionCustomer(db);
      const receipt = db.receipts.find((r) => r.id === receiptId || r.bookingId === receiptId);
      if (!receipt) return null;
      const booking = db.bookings.find((b) => b.id === receipt.bookingId);
      if (!booking) return null;
      const isAdmin = resolveDemoRole(customer.email) === 'ADMIN';
      if (!isAdmin && booking.userId !== customer.id) return null;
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
      const isAdmin = resolveDemoRole(customer.email) === 'ADMIN';
      const items = db.notifications
        .filter((n) => (isAdmin ? n.audience === 'ADMIN' : n.audience === 'USER' && n.recipientEmail === customer.email))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return { notifications: items };
    },

    async markRead(id) {
      const db = await ensureDb();
      const customer = requireSessionCustomer(db);
      const item = db.notifications.find((n) => n.id === id);
      if (item && (resolveDemoRole(customer.email) === 'ADMIN' || item.recipientEmail === customer.email)) {
        item.read = true;
        writeStoredDb(db);
      }
    },

    async markAllRead() {
      const db = await ensureDb();
      const customer = requireSessionCustomer(db);
      const isAdmin = resolveDemoRole(customer.email) === 'ADMIN';
      let changed = false;
      for (const n of db.notifications) {
        if ((isAdmin ? n.audience === 'ADMIN' : n.audience === 'USER' && n.recipientEmail === customer.email) && !n.read) {
          n.read = true;
          changed = true;
        }
      }
      if (changed) writeStoredDb(db);
    },
  },

  admin: {
    async getOverview(): Promise<AdminOverviewData> {
      const db = await ensureDb();
      requireAdminCustomer(db);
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

      const totalInventory = db.rooms.reduce((s, r) => s + r.inventory, 0);
      const bookedUnitsToday = db.bookings
        .filter(
          (b) =>
            ACTIVE_OCCUPANCY_STATUSES.has(b.status) &&
            b.checkInDate <= todayIso &&
            b.checkOutDate > todayIso
        )
        .reduce((s, b) => s + b.roomsCount, 0);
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
      };
    },

    async listBookings(params) {
      const db = await ensureDb();
      requireAdminCustomer(db);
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
            payMatch
          );
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((b) => hydrateBooking(db, b));

      return { bookings: filtered };
    },

    async getBookingDetail(id) {
      const db = await ensureDb();
      requireAdminCustomer(db);
      const booking = db.bookings.find((b) => b.id === id || b.bookingCode === id);
      if (!booking) throw new Error('Booking not found.');
      const notifications = db.notifications
        .filter((n) => n.bookingId === booking.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return { booking: hydrateBooking(db, booking), notifications };
    },

    async confirmPayment(id, note) {
      const db = await ensureDb();
      requireAdminCustomer(db);
      const booking = db.bookings.find((b) => b.id === id);
      if (!booking) throw new Error('Booking not found.');
      const payment = db.payments
        .filter((p) => p.bookingId === booking.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
      if (!payment) {
        throw new Error('No uploaded payment record found for this booking.');
      }

      const now = new Date();
      const nowIso = now.toISOString();
      payment.status = 'CONFIRMED';
      payment.reviewedAt = nowIso;
      booking.status = 'CONFIRMED';
      booking.updatedAt = nowIso;
      if (note?.trim()) {
        booking.internalNotes = note.trim();
      }

      let invoice = db.invoices.find((inv) => inv.bookingId === booking.id);
      if (!invoice) {
        const fy = getFinancialYearLabel(now);
        const nextSeq = (db.invoiceSeqByFy[fy] || 0) + 1;
        db.invoiceSeqByFy[fy] = nextSeq;
        const seq4 = String(nextSeq).padStart(4, '0');
        invoice = {
          id: uid('inv'),
          invoiceNumber: `HGB/${fy}/${seq4}`,
          financialYear: fy,
          seqNumber: nextSeq,
          bookingId: booking.id,
          sacCode: db.settings.sacCode || '996311',
          taxablePaise: booking.taxablePaise,
          cgstRateBps: Math.round((booking.gstRatePct * 100) / 2),
          cgstPaise: booking.cgstPaise,
          sgstRateBps: Math.round((booking.gstRatePct * 100) / 2),
          sgstPaise: booking.sgstPaise,
          roundOffPaise: booking.roundOffPaise,
          grandTotalInr: booking.totalInr,
          issuedAt: nowIso,
        };
        db.invoices.unshift(invoice);
      }

      let receipt = db.receipts.find((rcp) => rcp.bookingId === booking.id);
      if (!receipt) {
        const nextRcp = db.receiptSeq + 1;
        db.receiptSeq = nextRcp;
        const fy = invoice.financialYear;
        const seq4 = String(invoice.seqNumber).padStart(4, '0');
        receipt = {
          id: uid('rcp'),
          receiptNumber: `RCP/${fy}/${seq4}`,
          seqNumber: nextRcp,
          bookingId: booking.id,
          paymentId: payment.id,
          amountInr: booking.amountDueNowInr,
          mode: 'UPI',
          utr: payment.utr || 'UPI-CONFIRMED',
          issuedAt: nowIso,
        };
        db.receipts.unshift(receipt);
      }

      addNotification(db, {
        bookingId: booking.id,
        bookingCode: booking.bookingCode,
        audience: 'USER',
        recipientEmail: booking.guestEmail,
        title: 'Booking confirmed & GST invoice ready',
        message: `${booking.bookingCode} is confirmed. Invoice ${invoice.invoiceNumber} is ready to download.`,
      });

      writeStoredDb(db);
      return { booking: hydrateBooking(db, booking), invoice, receipt };
    },

    async rejectPayment(id, reason) {
      const db = await ensureDb();
      requireAdminCustomer(db);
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

      writeStoredDb(db);
      return { booking: hydrateBooking(db, booking) };
    },

    async updateBookingStatus(id, status) {
      const db = await ensureDb();
      requireAdminCustomer(db);
      const booking = db.bookings.find((b) => b.id === id);
      if (!booking) throw new Error('Booking not found.');
      booking.status = status;
      booking.updatedAt = new Date().toISOString();
      writeStoredDb(db);
      return { booking: hydrateBooking(db, booking) };
    },

    async updateBookingNotes(id, notes) {
      const db = await ensureDb();
      requireAdminCustomer(db);
      const booking = db.bookings.find((b) => b.id === id);
      if (!booking) throw new Error('Booking not found.');
      booking.internalNotes = notes;
      booking.updatedAt = new Date().toISOString();
      writeStoredDb(db);
      return { booking: hydrateBooking(db, booking) };
    },

    async listCustomers(q) {
      const db = await ensureDb();
      requireAdminCustomer(db);
      const search = q?.trim().toLowerCase() || '';
      const validSpend = new Set<BookingStatus>(['CONFIRMED', 'CHECKED_IN', 'COMPLETED']);

      const customers: AdminCustomerRow[] = db.customers
        .filter((c) => c.role !== 'ADMIN')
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
          return {
            ...c,
            totalBookings: bks.length,
            totalSpentInr,
          };
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

      return { customers };
    },

    async getCustomerDetail(id) {
      const db = await ensureDb();
      requireAdminCustomer(db);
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
      requireAdminCustomer(db);
      const customer = db.customers.find((c) => c.id === id);
      if (!customer) throw new Error('Customer not found.');
      if (data.name !== undefined && data.name.trim().length >= 2) customer.name = data.name.trim();
      if (data.phone !== undefined) customer.phone = data.phone?.trim() || null;
      if (data.address !== undefined) customer.address = data.address?.trim() || null;
      if (data.gstNumber !== undefined) customer.gstNumber = data.gstNumber?.trim() || null;
      writeStoredDb(db);
      return { customer };
    },

    async listRooms() {
      const db = await ensureDb();
      requireAdminCustomer(db);
      return {
        rooms: db.rooms.map((r) => ({
          ...r,
          blocks: db.roomBlocks.filter((b) => b.roomId === r.id),
        })),
      };
    },

    async updateRoom(id, data) {
      const db = await ensureDb();
      requireAdminCustomer(db);
      const room = db.rooms.find((r) => r.id === id);
      if (!room) throw new Error('Room not found.');
      if (data.name !== undefined && data.name.trim()) room.name = data.name.trim();
      if (data.inventory !== undefined && data.inventory >= 0) room.inventory = data.inventory;
      if (data.maxSleeps !== undefined && data.maxSleeps >= 1) room.maxSleeps = data.maxSleeps;
      if (data.description !== undefined) room.description = data.description;
      if (data.images !== undefined) room.images = [...data.images];
      if (data.ratePlans) {
        for (const update of data.ratePlans) {
          const target = room.ratePlans.find((rp) => rp.id === update.id);
          if (target) {
            target.weekdayPriceInr = Math.max(0, Math.round(update.weekdayPriceInr));
            target.weekendPriceInr = Math.max(0, Math.round(update.weekendPriceInr));
          }
        }
      }
      writeStoredDb(db);
    },

    async createRoomBlock({ roomId, startDate, endDate, reason }) {
      const db = await ensureDb();
      requireAdminCustomer(db);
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
      writeStoredDb(db);
    },

    async deleteRoomBlock(blockId) {
      const db = await ensureDb();
      requireAdminCustomer(db);
      db.roomBlocks = db.roomBlocks.filter((b) => b.id !== blockId);
      writeStoredDb(db);
    },

    async listInvoices() {
      const db = await ensureDb();
      requireAdminCustomer(db);
      const invoices = db.invoices
        .map((inv) => hydrateInvoice(db, inv))
        .filter((v): v is DemoInvoiceView => Boolean(v))
        .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));
      return { invoices };
    },

    async getReports() {
      const db = await ensureDb();
      requireAdminCustomer(db);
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
      requireAdminCustomer(db);
      return { reviews: [...db.reviews] };
    },

    async getSettings() {
      const db = await ensureDb();
      requireAdminCustomer(db);
      return { settings: { ...db.settings } };
    },

    async updateSettings(data) {
      const db = await ensureDb();
      requireAdminCustomer(db);
      db.settings = {
        ...db.settings,
        ...data,
      };
      writeStoredDb(db);
      return { settings: { ...db.settings } };
    },

    async resetDemoData() {
      const db = await ensureDb();
      requireAdminCustomer(db);
      const currentSession = readStoredSession();
      await clearAllDemoStorage();
      const fresh = await createSeededDemoDb();
      writeStoredDb(fresh);
      if (currentSession) {
        const admin = fresh.customers.find((c) => c.email === normalizeEmail(currentSession.email));
        if (admin) {
          writeStoredSession({ userId: admin.id, email: admin.email });
        }
      }
    },
  },
};
