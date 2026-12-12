import { SITE_CONFIG } from '@/src/config';
import { HIGHLAND_ROOMS } from '@/src/data/rooms';
import { getReviewsForProperty } from '@/src/data/reviews';
import {
  ADMIN_DEMO_EMAIL,
  DEMO_USER_EMAIL,
  HOSPITALITY_DEMO_EMAIL,
  SECURITY_DEMO_EMAIL,
  SUPER_ADMIN_DEMO_EMAIL,
} from '@/src/lib/auth';
import { DEFAULT_ROLE_PERMISSIONS } from '@/src/lib/permissions';
import { addDays, calculateGstQuote, getFinancialYearLabel, today } from '@/src/utils/dateAndPrice';
import { generateMockPaymentScreenshotDataUrl } from './screenshots';
import { saveMediaDataUrl } from './storage';
import {
  BookingStatus,
  DemoAuditLogRecord,
  DemoBookingRecord,
  DemoCleaningChecklistItem,
  DemoCleaningLogRecord,
  DemoCustomerRecord,
  DemoDbState,
  DemoInvoiceRecord,
  DemoIssueRecord,
  DemoNotificationRecord,
  DemoParkingSlot,
  DemoPaymentRecord,
  DemoReceiptRecord,
  DemoReviewRecord,
  DemoRoomRecord,
  DemoVisitorRecord,
  PaymentStatus,
} from './types';

const ROOM_NUMBER_MAP: Record<string, string> = {
  'standard-garden-view': '101',
  'superior-garden-view': '102',
  deluxe: '103',
  'club-king-bed': '104',
  'superior-mountain-view': '105',
};

function makeBookingCode(isoDate: string, suffix: string): string {
  const stamp = isoDate.replace(/-/g, '').slice(2);
  return `HGB-${stamp}-${suffix}`;
}

export function buildSeededReviews(todayIso: string): DemoReviewRecord[] {
  const base = getReviewsForProperty(SITE_CONFIG.propertySlug, 10, 9.0, 'HIGHLAND Desk');
  const travelerTypes: DemoReviewRecord['travelerType'][] = [
    'Family',
    'Couples',
    'Friends',
    'Solo',
    'Business',
  ];
  const sampleTitles = [
    'Mist over Virijapara mornings',
    'Spotless rooms and warm hospitality',
    'Quiet stay close to waterfalls',
    'Great value for Munnar hills',
    'Peaceful garden terrace and breakfast',
    'Relaxing retreat in Mankulam',
    'Comfortable king beds and quiet nights',
    'Fast Wi-Fi and 24-hour desk help',
    'Wonderful family weekend escape',
    'Clean air-conditioned hillside rooms',
  ];

  return base.map((item, idx) => {
    const score = Math.min(10, Math.max(7, item.score));
    const starRating = score >= 9.5 ? 5 : score >= 8 ? 4 : 3;
    const authorSlug = item.reviewerName.toLowerCase().replace(/[^a-z0-9]+/g, '.');
    return {
      id: `rev-seed-${idx + 1}`,
      authorEmail: `${authorSlug}@example.com`,
      authorName: item.reviewerName,
      starRating,
      overallScore: score,
      cleanliness: Math.min(10, score + (idx % 2 === 0 ? 0.2 : -0.1)),
      staff: Math.min(10, score + 0.3),
      amenities: Math.max(7.5, score - 0.3),
      condition: score,
      title: sampleTitles[idx % sampleTitles.length],
      comment: item.text,
      travelerType:
        item.travelerType === 'Couple'
          ? 'Couples'
          : (travelerTypes[idx % travelerTypes.length] || 'Family'),
      stayLabel: item.dateIso ? item.dateIso.slice(0, 7) : todayIso.slice(0, 7),
      roomId: HIGHLAND_ROOMS[idx % HIGHLAND_ROOMS.length].id,
      roomName: HIGHLAND_ROOMS[idx % HIGHLAND_ROOMS.length].name,
      photos: item.photos || [],
      isVerifiedStay: true,
      verifiedLabel: 'Verified stay',
      hidden: false,
      managerReply: item.managerResponse
        ? {
            author: 'HIGHLAND Desk',
            text: item.managerResponse.text,
            repliedAt: `${addDays(todayIso, -(idx * 4 + 1))}T12:00:00+05:30`,
          }
        : null,
      createdAt: `${addDays(todayIso, -(idx * 5 + 1))}T10:30:00+05:30`,
      isSample: true,
    };
  });
}

export async function createSeededDemoDb(): Promise<DemoDbState> {
  const todayIso = today();
  const nowDate = new Date();
  const fy = getFinancialYearLabel(nowDate);
  const defaultUpi = SITE_CONFIG.upiId || 'highland@upi';

  const customers: DemoCustomerRecord[] = [
    {
      id: 'cust-super-1',
      email: SUPER_ADMIN_DEMO_EMAIL,
      name: 'Super Admin',
      phone: SITE_CONFIG.bookingsPhone,
      address: SITE_CONFIG.address,
      gstNumber: null,
      role: 'SUPER_ADMIN',
      status: 'ACTIVE',
      isDemo: true,
      createdAt: `${addDays(todayIso, -220)}T09:00:00+05:30`,
    },
    {
      id: 'cust-admin-1',
      email: ADMIN_DEMO_EMAIL,
      name: 'Admin',
      phone: SITE_CONFIG.bookingsPhone,
      address: SITE_CONFIG.address,
      gstNumber: null,
      role: 'ADMIN',
      status: 'ACTIVE',
      isDemo: true,
      createdAt: `${addDays(todayIso, -180)}T09:00:00+05:30`,
    },
    {
      id: 'cust-housekeeping-1',
      email: HOSPITALITY_DEMO_EMAIL,
      name: 'Housekeeping',
      phone: SITE_CONFIG.otherContact,
      address: SITE_CONFIG.address,
      gstNumber: null,
      role: 'HOSPITALITY',
      status: 'ACTIVE',
      isDemo: true,
      createdAt: `${addDays(todayIso, -150)}T09:00:00+05:30`,
    },
    {
      id: 'cust-security-1',
      email: SECURITY_DEMO_EMAIL,
      name: 'Security',
      phone: SITE_CONFIG.otherContact,
      address: SITE_CONFIG.address,
      gstNumber: null,
      role: 'SECURITY',
      status: 'ACTIVE',
      isDemo: true,
      createdAt: `${addDays(todayIso, -150)}T09:00:00+05:30`,
    },
    {
      id: 'cust-demo-1',
      email: DEMO_USER_EMAIL,
      name: 'Demo User',
      phone: '9845012345',
      address: '14 Indiranagar 2nd Stage, Bengaluru, Karnataka 560038',
      gstNumber: null,
      role: 'CUSTOMER',
      status: 'ACTIVE',
      isDemo: true,
      createdAt: `${addDays(todayIso, -60)}T10:15:00+05:30`,
    },
    {
      id: 'cust-demo-2',
      email: 'arjun.nair@example.com',
      name: 'Arjun Nair',
      phone: '9447112233',
      address: 'Panampilly Nagar, Kochi, Kerala 682036',
      gstNumber: '32AABCN1122A1Z9',
      role: 'CUSTOMER',
      status: 'ACTIVE',
      isDemo: true,
      createdAt: `${addDays(todayIso, -54)}T11:30:00+05:30`,
    },
    {
      id: 'cust-demo-3',
      email: 'meera.iyer@example.com',
      name: 'Meera Iyer',
      phone: '9840123456',
      address: '22 Boat Club Road, Chennai, Tamil Nadu 600028',
      gstNumber: null,
      role: 'CUSTOMER',
      status: 'ACTIVE',
      isDemo: true,
      createdAt: `${addDays(todayIso, -48)}T14:20:00+05:30`,
    },
    {
      id: 'cust-demo-4',
      email: 'karthik.menon@example.com',
      name: 'Karthik Menon',
      phone: '9895223344',
      address: 'Beach Road, Kozhikode, Kerala 673032',
      gstNumber: null,
      role: 'CUSTOMER',
      status: 'ACTIVE',
      isDemo: true,
      createdAt: `${addDays(todayIso, -32)}T16:40:00+05:30`,
    },
    {
      id: 'cust-demo-5',
      email: 'divya.krishnan@example.com',
      name: 'Divya Krishnan',
      phone: '9886334455',
      address: 'Koramangala 4th Block, Bengaluru, Karnataka 560034',
      gstNumber: null,
      role: 'CUSTOMER',
      status: 'ACTIVE',
      isDemo: true,
      createdAt: `${addDays(todayIso, -21)}T12:10:00+05:30`,
    },
    {
      id: 'cust-demo-6',
      email: 'rohan.kulkarni@example.com',
      name: 'Rohan Kulkarni',
      phone: '9822445566',
      address: 'Kothrud, Pune, Maharashtra 411038',
      gstNumber: '27AAACK9988M1Z4',
      role: 'CUSTOMER',
      status: 'ACTIVE',
      isDemo: true,
      createdAt: `${addDays(todayIso, -12)}T15:05:00+05:30`,
    },
  ];

  const rooms: DemoRoomRecord[] = HIGHLAND_ROOMS.map((room, idx) => {
    const roomNumber = ROOM_NUMBER_MAP[room.id] || String(101 + idx);
    const isCleaning = roomNumber === '103';
    return {
      id: room.id,
      roomNumber,
      slug: room.slug,
      name: room.name,
      sizeMetricLabel: room.sizeMetricLabel,
      sizeSqFtLabel: room.sizeSqFtLabel,
      sizeLabel: room.sizeLabel,
      bedType: room.bedType,
      maxSleeps: room.sleeps,
      inventory: room.inventory,
      bathroomCount: room.bathroomCount,
      description: room.description,
      images: [...room.images],
      amenities: {
        wifi: true,
        ac: true,
        parking: true,
        restaurant: true,
        breakfast: true,
        airportTransfer: true,
        disabledAccess: true,
      },
      showOnWebsite: true,
      cleaningStatus: isCleaning ? 'CLEANING' : 'CLEAN',
      needsCleaningSince: isCleaning ? new Date(nowDate.getTime() - 35 * 60 * 1000).toISOString() : null,
      cleanedBy: isCleaning ? null : 'Housekeeping',
      cleanedAt: isCleaning ? null : `${addDays(todayIso, -1)}T11:45:00+05:30`,
      ratePlans: room.ratePlans.map((rp) => ({
        id: `${room.id}-${rp.code}`,
        roomId: room.id,
        code: rp.code,
        name: rp.name,
        weekdayPriceInr: rp.weekdayPrice,
        weekendPriceInr: rp.weekendPrice,
        cancellationPolicy: rp.cancellationText,
      })),
    };
  });

  interface SeedBookingSpec {
    suffix: string;
    customerId: string;
    roomId: string;
    planCode: 'breakfast' | 'room_only';
    offsetIn: number;
    nights: number;
    status: BookingStatus;
    createdOffset: number;
    adults: number;
    utr?: string;
    rejectReason?: string;
    internalNotes?: string;
    specialRequests?: string;
    customCheckOutAt?: string;
    partialPaidInr?: number;
  }

  // Room 101: CHECKED_IN checking out in 3 days.
  // Room 102: CHECKED_IN expiring in ~90 seconds so timeout & Web Audio alarm can be tested promptly.
  // Room 103: Completed checkout earlier today -> room 103 shows Pink CLEANING box.
  // Room 104: AVAILABLE today with upcoming CONFIRMED booking starting tomorrow (+1).
  // Plus historical & upcoming bookings yielding 12 GST invoices (Page 1 & Page 2).
  const expiringCheckOutAt = new Date(nowDate.getTime() + 90 * 1000).toISOString();

  const specs: SeedBookingSpec[] = [
    {
      suffix: 'D001',
      customerId: 'cust-demo-2',
      roomId: 'standard-garden-view', // Room 101 - active 3-night stay
      planCode: 'breakfast',
      offsetIn: 0,
      nights: 3,
      status: 'CHECKED_IN',
      createdOffset: -2,
      adults: 2,
      utr: 'DEMO43410011',
      internalNotes: 'Room 101 in-house 3-night stay.',
      specialRequests: 'Morning filter coffee at 7:30 AM.',
    },
    {
      suffix: 'D002',
      customerId: 'cust-demo-3',
      roomId: 'superior-garden-view', // Room 102 - expires in ~90s for live countdown & alarm test
      planCode: 'breakfast',
      offsetIn: -1,
      nights: 1,
      status: 'CHECKED_IN',
      createdOffset: -4,
      adults: 2,
      utr: 'DEMO43415566',
      internalNotes: 'Scheduled late-morning check-out — watch live countdown.',
      customCheckOutAt: expiringCheckOutAt,
    },
    {
      suffix: 'D003',
      customerId: 'cust-demo-4',
      roomId: 'deluxe', // Room 103 - checked out today (Pink CLEANING on board)
      planCode: 'room_only',
      offsetIn: -2,
      nights: 2,
      status: 'COMPLETED',
      createdOffset: -6,
      adults: 2,
      utr: 'DEMO43416677',
      internalNotes: 'Checked out; room 103 awaits housekeeping sign-off.',
    },
    {
      suffix: 'D004',
      customerId: 'cust-demo-1', // Demo User upcoming CONFIRMED on Room 104 tomorrow
      roomId: 'club-king-bed',
      planCode: 'breakfast',
      offsetIn: 1,
      nights: 2,
      status: 'CONFIRMED',
      createdOffset: -1,
      adults: 2,
      utr: 'DEMO43418801',
      internalNotes: 'Upcoming arrival tomorrow for Demo User.',
      specialRequests: 'Quiet garden-facing room if possible.',
    },
    {
      suffix: 'D005',
      customerId: 'cust-demo-1', // Demo User PAYMENT_SUBMITTED waiting review
      roomId: 'superior-mountain-view',
      planCode: 'breakfast',
      offsetIn: 14,
      nights: 2,
      status: 'PAYMENT_SUBMITTED',
      createdOffset: 0,
      adults: 2,
      utr: 'DEMO43429900',
      internalNotes: 'Pending UPI verification in demo.',
    },
    {
      suffix: 'D006',
      customerId: 'cust-demo-1', // Demo User PAYMENT_REJECTED
      roomId: 'deluxe',
      planCode: 'room_only',
      offsetIn: 20,
      nights: 2,
      status: 'PAYMENT_REJECTED',
      createdOffset: -1,
      adults: 2,
      utr: 'DEMO43400012',
      rejectReason: 'UTR reference did not match demo format. Please upload a clearer screenshot.',
    },
    {
      suffix: 'D007',
      customerId: 'cust-demo-1', // Demo User historical COMPLETED
      roomId: 'standard-garden-view',
      planCode: 'breakfast',
      offsetIn: -22,
      nights: 2,
      status: 'COMPLETED',
      createdOffset: -26,
      adults: 2,
      utr: 'DEMO43391122',
    },
    {
      suffix: 'D008',
      customerId: 'cust-demo-5',
      roomId: 'standard-garden-view',
      planCode: 'room_only',
      offsetIn: 28,
      nights: 2,
      status: 'PENDING_PAYMENT',
      createdOffset: 0,
      adults: 2,
    },
    {
      suffix: 'D009',
      customerId: 'cust-demo-6',
      roomId: 'superior-mountain-view',
      planCode: 'breakfast',
      offsetIn: 24,
      nights: 2,
      status: 'PAYMENT_SUBMITTED',
      createdOffset: 0,
      adults: 2,
      utr: 'DEMO43428899',
    },
    {
      suffix: 'D010',
      customerId: 'cust-demo-6',
      roomId: 'club-king-bed',
      planCode: 'room_only',
      offsetIn: 32,
      nights: 3,
      status: 'CONFIRMED',
      createdOffset: -3,
      adults: 2,
      utr: 'DEMO43417788',
    },
    {
      suffix: 'D011',
      customerId: 'cust-demo-2',
      roomId: 'standard-garden-view',
      planCode: 'breakfast',
      offsetIn: -15,
      nights: 2,
      status: 'COMPLETED',
      createdOffset: -19,
      adults: 2,
      utr: 'DEMO43394455',
    },
    {
      suffix: 'D012',
      customerId: 'cust-demo-3',
      roomId: 'club-king-bed',
      planCode: 'room_only',
      offsetIn: -8,
      nights: 2,
      status: 'CANCELLED',
      createdOffset: -11,
      adults: 2,
    },
    {
      suffix: 'D013',
      customerId: 'cust-demo-4',
      roomId: 'superior-garden-view',
      planCode: 'room_only',
      offsetIn: -25,
      nights: 2,
      status: 'COMPLETED',
      createdOffset: -29,
      adults: 2,
      utr: 'DEMO43381101',
    },
    {
      suffix: 'D014',
      customerId: 'cust-demo-5',
      roomId: 'deluxe',
      planCode: 'breakfast',
      offsetIn: -31,
      nights: 2,
      status: 'COMPLETED',
      createdOffset: -35,
      adults: 2,
      utr: 'DEMO43382202',
    },
    {
      suffix: 'D015',
      customerId: 'cust-demo-6',
      roomId: 'superior-mountain-view',
      planCode: 'room_only',
      offsetIn: -38,
      nights: 2,
      status: 'COMPLETED',
      createdOffset: -42,
      adults: 2,
      utr: 'DEMO43383303',
    },
    {
      suffix: 'D016',
      customerId: 'cust-demo-2',
      roomId: 'club-king-bed',
      planCode: 'breakfast',
      offsetIn: -45,
      nights: 2,
      status: 'COMPLETED',
      createdOffset: -49,
      adults: 2,
      utr: 'DEMO43384404',
    },
    {
      suffix: 'D017',
      customerId: 'cust-demo-3',
      roomId: 'standard-garden-view',
      planCode: 'breakfast',
      offsetIn: -52,
      nights: 2,
      status: 'COMPLETED',
      createdOffset: -55,
      adults: 2,
      utr: 'DEMO43385505',
    },
    {
      suffix: 'D018',
      customerId: 'cust-demo-4',
      roomId: 'superior-mountain-view',
      planCode: 'breakfast',
      offsetIn: 40,
      nights: 2,
      status: 'CONFIRMED',
      createdOffset: -2,
      adults: 2,
      utr: 'DEMO43419900',
    },
  ];

  const bookings: DemoBookingRecord[] = [];
  const payments: DemoPaymentRecord[] = [];
  const invoices: DemoInvoiceRecord[] = [];
  const receipts: DemoReceiptRecord[] = [];
  const notifications: DemoNotificationRecord[] = [];

  let invoiceSeq = 0;
  let receiptSeq = 0;

  for (let i = 0; i < specs.length; i += 1) {
    const spec = specs[i];
    const customer = customers.find((c) => c.id === spec.customerId)!;
    const room = rooms.find((r) => r.id === spec.roomId)!;
    const plan = room.ratePlans.find((p) => p.code === spec.planCode)!;
    const checkInDate = addDays(todayIso, spec.offsetIn);
    const checkOutDate = addDays(checkInDate, spec.nights);
    const createdDay = addDays(todayIso, spec.createdOffset);
    const bookingId = `bk-demo-${i + 1}`;
    const bookingCode = makeBookingCode(createdDay, spec.suffix);

    const quote = calculateGstQuote({
      nightlyRateInr: plan.weekdayPriceInr,
      weekendRateInr: plan.weekendPriceInr,
      checkInIso: checkInDate,
      checkOutIso: checkOutDate,
      roomsCount: 1,
      gstConfig: {
        lowSlabMaxNightlyInr: SITE_CONFIG.gst.lowSlabMaxNightlyInr,
        lowRatePct: SITE_CONFIG.gst.lowRatePct,
        highRatePct: SITE_CONFIG.gst.highRatePct,
      },
    });

    const createdAt = `${createdDay}T11:${String(10 + i).padStart(2, '0')}:00+05:30`;
    const isPaid = spec.status === 'CONFIRMED' || spec.status === 'CHECKED_IN' || spec.status === 'COMPLETED';
    const checkOutAt = spec.customCheckOutAt || `${checkOutDate}T${SITE_CONFIG.checkOutTime}:00+05:30`;

    const booking: DemoBookingRecord = {
      id: bookingId,
      bookingCode,
      userId: customer.id,
      roomId: room.id,
      assignedRoomNumber: room.roomNumber,
      roomSlug: room.slug,
      roomName: room.name,
      ratePlanId: plan.id,
      ratePlanCode: plan.code,
      ratePlanName: plan.name,
      checkInDate,
      checkOutDate,
      checkOutAt,
      checkedInAt:
        spec.status === 'CHECKED_IN' || spec.status === 'COMPLETED'
          ? `${checkInDate}T12:15:00+05:30`
          : null,
      checkedOutAt:
        spec.status === 'COMPLETED'
          ? spec.suffix === 'D003'
            ? new Date(nowDate.getTime() - 40 * 60 * 1000).toISOString()
            : `${checkOutDate}T10:45:00+05:30`
          : null,
      nights: quote.nights,
      roomsCount: 1,
      adults: spec.adults,
      children: 0,
      guestName: customer.name,
      guestEmail: customer.email,
      guestPhone: customer.phone || '9845012345',
      guestGstNumber: customer.gstNumber || null,
      specialRequests: spec.specialRequests || null,
      nightlyRateInr: Math.round(quote.taxableValueInr / quote.nights),
      taxablePaise: Math.round(quote.taxableValueInr * 100),
      gstRatePct: quote.gstPercent,
      cgstPaise: Math.round(quote.cgstAmount * 100),
      sgstPaise: Math.round(quote.sgstAmount * 100),
      gstPaise: Math.round(quote.gstAmount * 100),
      roundOffPaise: Math.round(quote.roundOffAmount * 100),
      totalInr: quote.grandTotalInr,
      amountPaidInr: isPaid ? spec.partialPaidInr ?? quote.grandTotalInr : 0,
      payNowPercent: SITE_CONFIG.payNowPercent,
      amountDueNowInr: quote.grandTotalInr,
      status: spec.status,
      holdExpiresAt:
        spec.status === 'PENDING_PAYMENT'
          ? new Date(nowDate.getTime() + 28 * 60 * 1000).toISOString()
          : null,
      internalNotes: spec.internalNotes || null,
      cancelReason: spec.status === 'CANCELLED' ? 'Guest changed travel schedule (Demo).' : null,
      isDemo: true,
      createdAt,
      updatedAt: createdAt,
    };
    bookings.push(booking);

    if (spec.utr) {
      const paymentId = `pay-demo-${i + 1}`;
      const mediaKey = `shot_${paymentId}`;
      const pStatus: PaymentStatus =
        spec.status === 'PAYMENT_SUBMITTED'
          ? 'SUBMITTED'
          : spec.status === 'PAYMENT_REJECTED'
          ? 'REJECTED'
          : 'CONFIRMED';

      const screenshotDataUrl = generateMockPaymentScreenshotDataUrl({
        amountInr: booking.amountDueNowInr,
        utr: spec.utr,
        upiId: `${defaultUpi} (Demo)`,
        dateLabel: createdDay,
        guestName: customer.name,
        bookingCode,
      });
      await saveMediaDataUrl(mediaKey, screenshotDataUrl);

      const payment: DemoPaymentRecord = {
        id: paymentId,
        bookingId,
        amountInr: booking.amountDueNowInr,
        method: 'UPI',
        upiId: defaultUpi,
        utr: spec.utr,
        mediaKey,
        screenshotMime: 'image/svg+xml',
        screenshotOriginalName: `demo-upi-${bookingCode}.svg`,
        status: pStatus,
        rejectReason: spec.rejectReason || null,
        reviewedAt: pStatus === 'CONFIRMED' || pStatus === 'REJECTED' ? createdAt : null,
        createdAt,
      };
      payments.push(payment);

      if (isPaid) {
        invoiceSeq += 1;
        receiptSeq += 1;
        const seq4 = String(invoiceSeq).padStart(4, '0');
        const invId = `inv-demo-${invoiceSeq}`;
        const rcpId = `rcp-demo-${receiptSeq}`;

        invoices.push({
          id: invId,
          invoiceNumber: `HGB/${fy}/${seq4}`,
          financialYear: fy,
          seqNumber: invoiceSeq,
          bookingId,
          sacCode: SITE_CONFIG.gst.sacCode,
          taxablePaise: booking.taxablePaise,
          cgstRateBps: Math.round((booking.gstRatePct * 100) / 2),
          cgstPaise: booking.cgstPaise,
          sgstRateBps: Math.round((booking.gstRatePct * 100) / 2),
          sgstPaise: booking.sgstPaise,
          roundOffPaise: booking.roundOffPaise,
          grandTotalInr: booking.totalInr,
          issuedAt: createdAt,
        });

        receipts.push({
          id: rcpId,
          receiptNumber: `RCP/${fy}/${seq4}`,
          seqNumber: receiptSeq,
          bookingId,
          paymentId,
          amountInr: booking.amountDueNowInr,
          mode: 'UPI',
          utr: spec.utr,
          issuedAt: createdAt,
        });
      }
    }
  }

  notifications.push(
    {
      id: 'notif-demo-1',
      bookingId: 'bk-demo-4',
      bookingCode: bookings[3].bookingCode,
      audience: 'USER',
      recipientEmail: DEMO_USER_EMAIL,
      title: 'Booking confirmed (Demo)',
      message: `${bookings[3].bookingCode} (${bookings[3].roomName}) is confirmed. Your GST tax invoice is ready.`,
      read: false,
      createdAt: bookings[3].createdAt,
    },
    {
      id: 'notif-demo-2',
      bookingId: 'bk-demo-6',
      bookingCode: bookings[5].bookingCode,
      audience: 'USER',
      recipientEmail: DEMO_USER_EMAIL,
      title: 'Payment review update (Demo)',
      message: `${bookings[5].bookingCode}: ${specs[5].rejectReason}`,
      read: false,
      createdAt: bookings[5].createdAt,
    },
    {
      id: 'notif-demo-3',
      bookingId: 'bk-demo-5',
      bookingCode: bookings[4].bookingCode,
      audience: 'ADMIN',
      recipientEmail: ADMIN_DEMO_EMAIL,
      title: 'Payment proof waiting for review (Demo)',
      message: `${bookings[4].guestName} uploaded UPI screenshot for ${bookings[4].bookingCode}.`,
      read: false,
      createdAt: bookings[4].createdAt,
    },
    {
      id: 'notif-demo-4',
      bookingId: 'bk-demo-9',
      bookingCode: bookings[8].bookingCode,
      audience: 'ADMIN',
      recipientEmail: ADMIN_DEMO_EMAIL,
      title: 'Payment proof waiting for review (Demo)',
      message: `${bookings[8].guestName} uploaded UPI screenshot for ${bookings[8].bookingCode}.`,
      read: false,
      createdAt: bookings[8].createdAt,
    }
  );

  const parkingSlots: DemoParkingSlot[] = Array.from({ length: SITE_CONFIG.parkingSlots }, (_, i) => {
    const slotCode = `P${i + 1}`;
    if (i === 0) {
      return {
        slotCode,
        status: 'OCCUPIED',
        roomNumber: '101',
        guestName: 'Arjun Nair',
        vehicleNumber: 'KL-07-CD-4192',
        assignedAt: `${todayIso}T12:20:00+05:30`,
        assignedBy: 'Security',
      };
    }
    if (i === 1) {
      return {
        slotCode,
        status: 'OCCUPIED',
        roomNumber: '102',
        guestName: 'Meera Iyer',
        vehicleNumber: 'TN-01-BH-8820',
        assignedAt: `${addDays(todayIso, -1)}T14:05:00+05:30`,
        assignedBy: 'Security',
      };
    }
    return {
      slotCode,
      status: 'FREE',
      roomNumber: null,
      guestName: null,
      vehicleNumber: null,
      assignedAt: null,
      assignedBy: null,
    };
  });

  const visitors: DemoVisitorRecord[] = [
    {
      id: 'vis-seed-1',
      name: 'Suresh Babu',
      phone: '9447001122',
      visitingRoomNumber: '101',
      purpose: 'Local sightseeing driver pickup',
      checkedInAt: `${todayIso}T09:30:00+05:30`,
      checkedOutAt: null,
      loggedBy: 'Security',
    },
    {
      id: 'vis-seed-2',
      name: 'Thomas Mathew',
      phone: '9895114422',
      visitingRoomNumber: 'Office',
      purpose: 'Fresh linen delivery',
      checkedInAt: `${todayIso}T08:15:00+05:30`,
      checkedOutAt: `${todayIso}T08:45:00+05:30`,
      loggedBy: 'Security',
    },
  ];

  const cleaningLogs: DemoCleaningLogRecord[] = [
    {
      id: 'cln-log-1',
      roomId: 'deluxe',
      roomNumber: '103',
      roomName: 'Deluxe',
      action: 'MARKED_DIRTY',
      note: 'Guest checked out — awaiting full sanitization and linen change.',
      staffName: 'Admin',
      createdAt: new Date(nowDate.getTime() - 35 * 60 * 1000).toISOString(),
    },
    {
      id: 'cln-log-2',
      roomId: 'club-king-bed',
      roomNumber: '104',
      roomName: 'Club King Bed',
      action: 'MARKED_CLEAN',
      note: 'Inspected AC, bathroom amenities, and fresh bedsheets ready for tomorrow arrival.',
      staffName: 'Housekeeping',
      createdAt: `${todayIso}T09:10:00+05:30`,
    },
  ];

  const cleaningChecklist: DemoCleaningChecklistItem[] = [
    { id: 'chk-1', roomNumber: '103', task: 'Strip & replace king bedsheets and pillow covers', completed: true, updatedAt: todayIso },
    { id: 'chk-2', roomNumber: '103', task: 'Sanitize shower area, mirror & replenish towels', completed: false, updatedAt: todayIso },
    { id: 'chk-3', roomNumber: '103', task: 'Wipe AC vents, check remote & Wi-Fi signal', completed: false, updatedAt: todayIso },
    { id: 'chk-4', roomNumber: '103', task: 'Sweep garden sit-out & restock water bottles', completed: false, updatedAt: todayIso },
  ];

  const reportedIssues: DemoIssueRecord[] = [
    {
      id: 'iss-seed-1',
      roomNumber: '103',
      roomName: 'Deluxe',
      category: 'MAINTENANCE',
      note: 'Bathroom exhaust fan switch feels slightly loose — please tighten during turnover.',
      mediaKey: null,
      status: 'OPEN',
      reportedBy: 'Housekeeping',
      reportedRole: 'HOSPITALITY',
      createdAt: `${addDays(todayIso, -1)}T17:10:00+05:30`,
      resolvedAt: null,
    },
  ];

  const auditLogs: DemoAuditLogRecord[] = [
    {
      id: 'aud-seed-1',
      actorEmail: SUPER_ADMIN_DEMO_EMAIL,
      actorName: 'Super Admin',
      actorRole: 'SUPER_ADMIN',
      action: 'SYSTEM_SEED',
      targetType: 'DATABASE',
      targetId: 'v2',
      summary: 'Initialized HIGHLAND v2 demo dataset (Rooms 101–105, roles, reviews, parking, GST invoices).',
      createdAt: `${todayIso}T08:00:00+05:30`,
    },
  ];

  return {
    version: 2,
    customers,
    rooms,
    roomBlocks: [],
    bookings,
    payments,
    invoices,
    receipts,
    notifications,
    reviews: buildSeededReviews(todayIso),
    savedByAccount: {
      [DEMO_USER_EMAIL]: ['club-king-bed', 'superior-mountain-view'],
      guest: [],
    },
    parkingSlots,
    visitors,
    cleaningLogs,
    cleaningChecklist,
    reportedIssues,
    auditLogs,
    alarmState: {
      soundEnabled: false,
      snoozedUntilByBookingId: {},
      dismissedByBookingId: {},
    },
    settings: {
      propertyName: SITE_CONFIG.propertyName,
      address: SITE_CONFIG.address,
      email: SITE_CONFIG.email,
      bookingsPhone: SITE_CONFIG.bookingsPhone,
      otherPhone: SITE_CONFIG.otherContact,
      whatsapp: SITE_CONFIG.whatsapp,
      upiId: defaultUpi,
      gstin: SITE_CONFIG.gstin,
      sacCode: SITE_CONFIG.gst.sacCode,
      gstLowSlabMaxInr: SITE_CONFIG.gst.lowSlabMaxNightlyInr,
      gstLowPct: SITE_CONFIG.gst.lowRatePct,
      gstHighPct: SITE_CONFIG.gst.highRatePct,
      holdMinutes: SITE_CONFIG.holdMinutes,
      payNowPercent: SITE_CONFIG.payNowPercent,
      weekendDealPercent: SITE_CONFIG.weekendDealPercent,
      showOriginalPrice: SITE_CONFIG.showOriginalPrice,
      checkOutHour: SITE_CONFIG.checkOutTime,
      alarmSnoozeMinutes: SITE_CONFIG.alarmSnoozeMinutes,
      parkingSlotsCount: SITE_CONFIG.parkingSlots,
      rolePermissions: DEFAULT_ROLE_PERMISSIONS,
    },
    invoiceSeqByFy: { [fy]: invoiceSeq },
    receiptSeq,
  };
}
