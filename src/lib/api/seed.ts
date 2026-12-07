import { SITE_CONFIG } from '@/src/config';
import { HIGH_GUESTHOUSE_ROOMS } from '@/src/data/rooms';
import { ADMIN_DEMO_EMAIL, DEMO_USER_EMAIL } from '@/src/lib/auth';
import { addDays, calculateGstQuote, getFinancialYearLabel, today } from '@/src/utils/dateAndPrice';
import { generateMockPaymentScreenshotDataUrl } from './screenshots';
import { saveMediaDataUrl } from './storage';
import {
  BookingStatus,
  DemoBookingRecord,
  DemoCustomerRecord,
  DemoDbState,
  DemoInvoiceRecord,
  DemoNotificationRecord,
  DemoPaymentRecord,
  DemoReceiptRecord,
  DemoRoomRecord,
  PaymentStatus,
} from './types';

function makeBookingCode(isoDate: string, suffix: string): string {
  const stamp = isoDate.replace(/-/g, '').slice(2);
  return `HGB-${stamp}-${suffix}`;
}

export async function createSeededDemoDb(): Promise<DemoDbState> {
  const todayIso = today();
  const nowDate = new Date();
  const fy = getFinancialYearLabel(nowDate);
  const defaultUpi = SITE_CONFIG.upiId || 'highland@upi';

  const customers: DemoCustomerRecord[] = [
    {
      id: 'cust-admin-1',
      email: ADMIN_DEMO_EMAIL,
      name: `${SITE_CONFIG.propertyName} Admin`,
      phone: SITE_CONFIG.bookingsPhone,
      address: SITE_CONFIG.address,
      gstNumber: null,
      role: 'ADMIN',
      isDemo: true,
      createdAt: `${addDays(todayIso, -180)}T09:00:00+05:30`,
    },
    {
      id: 'cust-demo-1',
      email: DEMO_USER_EMAIL,
      name: 'Demo User',
      phone: '9845012345',
      address: '14 Indiranagar 2nd Stage, Bengaluru, Karnataka 560038',
      gstNumber: null,
      role: 'USER',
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
      role: 'USER',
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
      role: 'USER',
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
      role: 'USER',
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
      role: 'USER',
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
      role: 'USER',
      isDemo: true,
      createdAt: `${addDays(todayIso, -12)}T15:05:00+05:30`,
    },
  ];

  const rooms: DemoRoomRecord[] = HIGH_GUESTHOUSE_ROOMS.map((room) => ({
    id: room.id,
    slug: room.slug,
    name: room.name,
    sizeMetricLabel: room.sizeMetricLabel,
    sizeSqFtLabel: room.sizeSqFtLabel,
    sizeLabel: room.sizeLabel,
    bedType: room.bedType,
    maxSleeps: room.sleeps,
    inventory: room.inventory,
    description: room.description,
    images: [...room.images],
    ratePlans: room.ratePlans.map((rp) => ({
      id: `${room.id}-${rp.code}`,
      roomId: room.id,
      code: rp.code,
      name: rp.name,
      weekdayPriceInr: rp.weekdayPrice,
      weekendPriceInr: rp.weekendPrice,
      cancellationPolicy: rp.cancellationText,
    })),
  }));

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
  }

  // 12 non-overlapping bookings covering all 7 active lifecycle statuses, with 4 belonging to highland@gmail.com
  const specs: SeedBookingSpec[] = [
    {
      suffix: 'D001',
      customerId: 'cust-demo-1',
      roomId: 'standard-garden-view',
      planCode: 'breakfast',
      offsetIn: 12,
      nights: 2,
      status: 'CONFIRMED',
      createdOffset: -3,
      adults: 2,
      utr: 'DEMO43410011',
      internalNotes: 'Demo confirmed booking for Demo User.',
      specialRequests: 'Quiet garden-facing room if possible.',
    },
    {
      suffix: 'D002',
      customerId: 'cust-demo-1',
      roomId: 'club-king-bed',
      planCode: 'breakfast',
      offsetIn: 18,
      nights: 2,
      status: 'PAYMENT_SUBMITTED',
      createdOffset: 0,
      adults: 2,
      utr: 'DEMO43429900',
      internalNotes: 'Pending UPI verification in demo.',
    },
    {
      suffix: 'D003',
      customerId: 'cust-demo-1',
      roomId: 'deluxe',
      planCode: 'room_only',
      offsetIn: 24,
      nights: 2,
      status: 'PAYMENT_REJECTED',
      createdOffset: -1,
      adults: 2,
      utr: 'DEMO43400012',
      rejectReason: 'UTR reference did not match demo format. Please upload a clearer screenshot.',
    },
    {
      suffix: 'D004',
      customerId: 'cust-demo-1',
      roomId: 'superior-mountain-view',
      planCode: 'breakfast',
      offsetIn: -22,
      nights: 2,
      status: 'COMPLETED',
      createdOffset: -28,
      adults: 2,
      utr: 'DEMO43391122',
    },
    {
      suffix: 'D005',
      customerId: 'cust-demo-2',
      roomId: 'superior-garden-view',
      planCode: 'breakfast',
      offsetIn: -1,
      nights: 2,
      status: 'CHECKED_IN',
      createdOffset: -6,
      adults: 2,
      utr: 'DEMO43415566',
      internalNotes: 'Checked in smoothly yesterday afternoon.',
    },
    {
      suffix: 'D006',
      customerId: 'cust-demo-3',
      roomId: 'deluxe',
      planCode: 'breakfast',
      offsetIn: 0,
      nights: 2,
      status: 'CHECKED_IN',
      createdOffset: -5,
      adults: 2,
      utr: 'DEMO43416677',
      internalNotes: 'Today check-in guest.',
    },
    {
      suffix: 'D007',
      customerId: 'cust-demo-4',
      roomId: 'standard-garden-view',
      planCode: 'room_only',
      offsetIn: 30,
      nights: 2,
      status: 'PENDING_PAYMENT',
      createdOffset: 0,
      adults: 2,
    },
    {
      suffix: 'D008',
      customerId: 'cust-demo-5',
      roomId: 'superior-mountain-view',
      planCode: 'breakfast',
      offsetIn: 28,
      nights: 2,
      status: 'PAYMENT_SUBMITTED',
      createdOffset: 0,
      adults: 2,
      utr: 'DEMO43428899',
    },
    {
      suffix: 'D009',
      customerId: 'cust-demo-6',
      roomId: 'club-king-bed',
      planCode: 'room_only',
      offsetIn: 36,
      nights: 3,
      status: 'CONFIRMED',
      createdOffset: -4,
      adults: 2,
      utr: 'DEMO43417788',
    },
    {
      suffix: 'D010',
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
      suffix: 'D011',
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
      suffix: 'D012',
      customerId: 'cust-demo-6',
      roomId: 'superior-garden-view',
      planCode: 'room_only',
      offsetIn: 42,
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
    const booking: DemoBookingRecord = {
      id: bookingId,
      bookingCode,
      userId: customer.id,
      roomId: room.id,
      roomSlug: room.slug,
      roomName: room.name,
      ratePlanId: plan.id,
      ratePlanCode: plan.code,
      ratePlanName: plan.name,
      checkInDate,
      checkOutDate,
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
      payNowPercent: SITE_CONFIG.payNowPercent,
      amountDueNowInr: quote.grandTotalInr,
      status: spec.status,
      holdExpiresAt:
        spec.status === 'PENDING_PAYMENT'
          ? new Date(nowDate.getTime() + 28 * 60 * 1000).toISOString()
          : null,
      internalNotes: spec.internalNotes || null,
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

      if (
        spec.status === 'CONFIRMED' ||
        spec.status === 'CHECKED_IN' ||
        spec.status === 'COMPLETED'
      ) {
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
      bookingId: 'bk-demo-1',
      bookingCode: bookings[0].bookingCode,
      audience: 'USER',
      recipientEmail: DEMO_USER_EMAIL,
      title: 'Booking confirmed (Demo)',
      message: `${bookings[0].bookingCode} (${bookings[0].roomName}) is confirmed. Your GST tax invoice is ready.`,
      read: false,
      createdAt: bookings[0].createdAt,
    },
    {
      id: 'notif-demo-2',
      bookingId: 'bk-demo-3',
      bookingCode: bookings[2].bookingCode,
      audience: 'USER',
      recipientEmail: DEMO_USER_EMAIL,
      title: 'Payment review update (Demo)',
      message: `${bookings[2].bookingCode}: ${bookings[2].status === 'PAYMENT_REJECTED' ? specs[2].rejectReason : 'Please re-submit payment proof.'}`,
      read: false,
      createdAt: bookings[2].createdAt,
    },
    {
      id: 'notif-demo-3',
      bookingId: 'bk-demo-2',
      bookingCode: bookings[1].bookingCode,
      audience: 'ADMIN',
      recipientEmail: ADMIN_DEMO_EMAIL,
      title: 'Payment proof waiting for review (Demo)',
      message: `${bookings[1].guestName} uploaded UPI screenshot for ${bookings[1].bookingCode}.`,
      read: false,
      createdAt: bookings[1].createdAt,
    },
    {
      id: 'notif-demo-4',
      bookingId: 'bk-demo-8',
      bookingCode: bookings[7].bookingCode,
      audience: 'ADMIN',
      recipientEmail: ADMIN_DEMO_EMAIL,
      title: 'Payment proof waiting for review (Demo)',
      message: `${bookings[7].guestName} uploaded UPI screenshot for ${bookings[7].bookingCode}.`,
      read: false,
      createdAt: bookings[7].createdAt,
    }
  );

  return {
    version: 1,
    customers,
    rooms,
    roomBlocks: [],
    bookings,
    payments,
    invoices,
    receipts,
    notifications,
    reviews: [
      {
        id: 'rev-sample-1',
        authorName: 'Ananya Sharma',
        overallScore: 10.0,
        comment:
          'Peaceful farm stay surrounded by greenery in Mankulam. Spacious beds, crisp air-conditioning, and responsive hosts.',
        stayLabel: `${addDays(todayIso, -35)}`,
        createdAt: `${addDays(todayIso, -32)}T10:00:00+05:30`,
        isSample: true,
      },
    ],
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
    },
    invoiceSeqByFy: { [fy]: invoiceSeq },
    receiptSeq,
  };
}
