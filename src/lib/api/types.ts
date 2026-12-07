import { User } from '@/lib/types';

export type BookingStatus =
  | 'PENDING_PAYMENT'
  | 'PAYMENT_SUBMITTED'
  | 'CONFIRMED'
  | 'PAYMENT_REJECTED'
  | 'CANCELLED'
  | 'CHECKED_IN'
  | 'COMPLETED'
  | 'EXPIRED';

export type PaymentStatus = 'PENDING' | 'SUBMITTED' | 'CONFIRMED' | 'REJECTED';

export interface DemoCustomerRecord {
  id: string;
  email: string;
  name: string;
  phone?: string | null;
  address?: string | null;
  gstNumber?: string | null;
  role: 'USER' | 'ADMIN';
  isDemo: boolean;
  createdAt: string;
}

export interface DemoRatePlanRecord {
  id: string;
  roomId: string;
  code: 'breakfast' | 'room_only';
  name: string;
  weekdayPriceInr: number;
  weekendPriceInr: number;
  cancellationPolicy: string;
}

export interface DemoRoomRecord {
  id: string;
  slug: string;
  name: string;
  sizeMetricLabel: string;
  sizeSqFtLabel: string;
  sizeLabel: string;
  bedType: string;
  maxSleeps: number;
  inventory: number;
  description: string;
  images: string[];
  ratePlans: DemoRatePlanRecord[];
}

export interface DemoRoomBlock {
  id: string;
  roomId: string;
  roomName?: string;
  startDate: string;
  endDate: string;
  reason?: string | null;
  createdAt: string;
}

export interface DemoPaymentRecord {
  id: string;
  bookingId: string;
  amountInr: number;
  method: string;
  upiId: string;
  utr: string | null;
  mediaKey: string | null;
  screenshotMime: string | null;
  screenshotOriginalName: string | null;
  status: PaymentStatus;
  rejectReason: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface DemoInvoiceRecord {
  id: string;
  invoiceNumber: string;
  financialYear: string;
  seqNumber: number;
  bookingId: string;
  sacCode: string;
  taxablePaise: number;
  cgstRateBps: number;
  cgstPaise: number;
  sgstRateBps: number;
  sgstPaise: number;
  roundOffPaise: number;
  grandTotalInr: number;
  issuedAt: string;
}

export interface DemoReceiptRecord {
  id: string;
  receiptNumber: string;
  seqNumber: number;
  bookingId: string;
  paymentId: string;
  amountInr: number;
  mode: string;
  utr: string;
  issuedAt: string;
}

export interface DemoBookingRecord {
  id: string;
  bookingCode: string;
  userId: string;
  roomId: string;
  roomSlug: string;
  roomName: string;
  ratePlanId: string;
  ratePlanCode: 'breakfast' | 'room_only';
  ratePlanName: string;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  roomsCount: number;
  adults: number;
  children: number;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  guestGstNumber: string | null;
  specialRequests: string | null;
  nightlyRateInr: number;
  taxablePaise: number;
  gstRatePct: number;
  cgstPaise: number;
  sgstPaise: number;
  gstPaise: number;
  roundOffPaise: number;
  totalInr: number;
  payNowPercent: number;
  amountDueNowInr: number;
  status: BookingStatus;
  holdExpiresAt: string | null;
  internalNotes: string | null;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DemoBookingView extends DemoBookingRecord {
  room: { id: string; slug: string; name: string; bedType: string; sizeLabel: string; images: string[] };
  ratePlan: { id: string; code: 'breakfast' | 'room_only'; name: string; cancellationPolicy: string };
  user: { id: string; name: string; email: string; phone: string | null; isDemo: boolean };
  payments: DemoPaymentRecord[];
  invoice: DemoInvoiceRecord | null;
  receipt: DemoReceiptRecord | null;
}

export interface DemoInvoiceView extends DemoInvoiceRecord {
  booking: DemoBookingRecord & {
    room: { id: string; slug: string; name: string };
    receipt: DemoReceiptRecord | null;
    user: { id: string; name: string; email: string };
  };
}

export interface DemoNotificationRecord {
  id: string;
  bookingId: string | null;
  bookingCode: string | null;
  audience: 'USER' | 'ADMIN';
  recipientEmail: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface DemoSettingsRecord {
  propertyName: string;
  address: string;
  email: string;
  bookingsPhone: string;
  otherPhone: string;
  whatsapp: string;
  upiId: string;
  gstin: string;
  sacCode: string;
  gstLowSlabMaxInr: number;
  gstLowPct: number;
  gstHighPct: number;
  holdMinutes: number;
  payNowPercent: number;
  weekendDealPercent: number;
  showOriginalPrice: boolean;
}

export interface DemoReviewRecord {
  id: string;
  authorName: string;
  overallScore: number;
  comment: string;
  stayLabel: string;
  createdAt: string;
  isSample: boolean;
}

export interface DemoDbState {
  version: number;
  customers: DemoCustomerRecord[];
  rooms: DemoRoomRecord[];
  roomBlocks: DemoRoomBlock[];
  bookings: DemoBookingRecord[];
  payments: DemoPaymentRecord[];
  invoices: DemoInvoiceRecord[];
  receipts: DemoReceiptRecord[];
  notifications: DemoNotificationRecord[];
  reviews: DemoReviewRecord[];
  settings: DemoSettingsRecord;
  invoiceSeqByFy: Record<string, number>;
  receiptSeq: number;
}

export interface PropertyRoomAvailability {
  id: string;
  slug: string;
  name: string;
  sizeMetricLabel: string;
  sizeSqFtLabel: string;
  sizeLabel: string;
  bedType: string;
  maxSleeps: number;
  inventory: number;
  availableUnits: number;
  isBlocked: boolean;
  images: string[];
  ratePlans: DemoRatePlanRecord[];
}

export interface QuoteResponse {
  room: {
    id: string;
    slug: string;
    name: string;
    sizeLabel: string;
    maxSleeps: number;
    inventory: number;
  };
  ratePlan: {
    id: string;
    code: 'breakfast' | 'room_only';
    name: string;
    cancellationPolicy: string;
  };
  availability: { availableUnits: number; isBlocked: boolean };
  quote: {
    nights: number;
    roomsCount: number;
    averageNightlyInr: number;
    roomSubtotalPaise: number;
    discountPct: number;
    discountPaise: number;
    taxablePaise: number;
    gstRatePct: number;
    cgstRateBps: number;
    sgstRateBps: number;
    cgstPaise: number;
    sgstPaise: number;
    gstPaise: number;
    totalBeforeRoundPaise: number;
    roundOffPaise: number;
    grandTotalInr: number;
    payNowPercent: number;
    amountDueNowInr: number;
  };
}

export interface AdminOverviewData {
  metrics: {
    todayCheckInsCount: number;
    todayCheckOutsCount: number;
    pendingPaymentReviewsCount: number;
    monthBookingsCount: number;
    monthRevenueInr: number;
    monthTaxablePaise: number;
    monthGstPaise: number;
    occupancyPct: number;
    bookedUnitsToday: number;
    totalInventory: number;
  };
  recentBookings: DemoBookingView[];
}

export interface AdminCustomerRow extends DemoCustomerRecord {
  totalBookings: number;
  totalSpentInr: number;
}

export interface AdminReportRow {
  month: string;
  bookingsCount: number;
  taxableInr: number;
  cgstInr: number;
  sgstInr: number;
  gstInr: number;
  totalRevenueInr: number;
}

export interface HighlandApiClient {
  auth: {
    getSession: () => Promise<{ user: User | null }>;
    checkEmail: (email: string) => Promise<{ exists: boolean; firstName: string | null }>;
    login: (params: { email: string; password: string; name?: string }) => Promise<{ user: User }>;
    register: (params: {
      email: string;
      name: string;
      password: string;
      phone?: string;
    }) => Promise<{ user: User }>;
    logout: () => Promise<void>;
    forgotPassword: (email: string) => Promise<{ message: string }>;
    updateProfile: (params: {
      name: string;
      phone?: string | null;
      address?: string | null;
      gstNumber?: string | null;
    }) => Promise<{ user: User }>;
    changePassword: (params: { currentPassword: string; newPassword: string }) => Promise<{ message: string }>;
  };
  site: {
    getPublicSettings: () => Promise<DemoSettingsRecord>;
  };
  rooms: {
    getPropertyDetails: (params: {
      slug: string;
      checkIn?: string;
      checkOut?: string;
    }) => Promise<{ rooms: PropertyRoomAvailability[]; settings: DemoSettingsRecord }>;
  };
  bookings: {
    quote: (params: {
      roomId: string;
      ratePlanId: string;
      checkInDate: string;
      checkOutDate: string;
      roomsCount: number;
    }) => Promise<QuoteResponse>;
    create: (params: {
      roomId: string;
      ratePlanId: string;
      checkInDate: string;
      checkOutDate: string;
      roomsCount: number;
      adults: number;
      children: number;
      guestName: string;
      guestEmail: string;
      guestPhone: string;
      guestGstNumber?: string | null;
      specialRequests?: string | null;
    }) => Promise<{ booking: DemoBookingView }>;
    listMy: () => Promise<{ bookings: DemoBookingView[] }>;
    getById: (id: string) => Promise<{ booking: DemoBookingView }>;
    cancel: (id: string) => Promise<{ booking: DemoBookingView }>;
  };
  payments: {
    submitProof: (params: {
      bookingId: string;
      utr: string;
      file: File;
    }) => Promise<{ bookingStatus: BookingStatus; payment: DemoPaymentRecord }>;
    getProofUrl: (mediaKey: string) => Promise<string | null>;
  };
  invoices: {
    listMy: () => Promise<{ invoices: DemoInvoiceView[] }>;
    getInvoiceDetail: (invoiceId: string) => Promise<DemoInvoiceView | null>;
    getReceiptDetail: (receiptId: string) => Promise<{
      receipt: DemoReceiptRecord;
      booking: DemoBookingView;
      settings: DemoSettingsRecord;
    } | null>;
  };
  notifications: {
    listMy: () => Promise<{ notifications: DemoNotificationRecord[] }>;
    markRead: (id: string) => Promise<void>;
    markAllRead: () => Promise<void>;
  };
  admin: {
    getOverview: () => Promise<AdminOverviewData>;
    listBookings: (params?: { status?: string; q?: string }) => Promise<{ bookings: DemoBookingView[] }>;
    getBookingDetail: (id: string) => Promise<{ booking: DemoBookingView; notifications: DemoNotificationRecord[] }>;
    confirmPayment: (id: string, note?: string) => Promise<{ booking: DemoBookingView; invoice: DemoInvoiceRecord; receipt: DemoReceiptRecord }>;
    rejectPayment: (id: string, reason: string) => Promise<{ booking: DemoBookingView }>;
    updateBookingStatus: (id: string, status: BookingStatus) => Promise<{ booking: DemoBookingView }>;
    updateBookingNotes: (id: string, notes: string) => Promise<{ booking: DemoBookingView }>;
    listCustomers: (q?: string) => Promise<{ customers: AdminCustomerRow[] }>;
    getCustomerDetail: (id: string) => Promise<{
      customer: DemoCustomerRecord;
      bookings: DemoBookingView[];
      invoices: DemoInvoiceView[];
    }>;
    updateCustomer: (
      id: string,
      data: { name?: string; phone?: string | null; address?: string | null; gstNumber?: string | null }
    ) => Promise<{ customer: DemoCustomerRecord }>;
    listRooms: () => Promise<{ rooms: Array<DemoRoomRecord & { blocks: DemoRoomBlock[] }> }>;
    updateRoom: (
      id: string,
      data: {
        name?: string;
        inventory?: number;
        maxSleeps?: number;
        description?: string;
        images?: string[];
        ratePlans?: Array<{ id: string; weekdayPriceInr: number; weekendPriceInr: number }>;
      }
    ) => Promise<void>;
    createRoomBlock: (data: { roomId: string; startDate: string; endDate: string; reason?: string }) => Promise<void>;
    deleteRoomBlock: (blockId: string) => Promise<void>;
    listInvoices: () => Promise<{ invoices: DemoInvoiceView[] }>;
    getReports: () => Promise<{ monthly: AdminReportRow[] }>;
    listReviews: () => Promise<{ reviews: DemoReviewRecord[] }>;
    getSettings: () => Promise<{ settings: DemoSettingsRecord }>;
    updateSettings: (data: Partial<DemoSettingsRecord>) => Promise<{ settings: DemoSettingsRecord }>;
    resetDemoData: () => Promise<void>;
  };
}
