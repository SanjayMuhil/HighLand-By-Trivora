import { AccountStatus, User, UserRole } from '@/lib/types';
import { RolePermissionMatrix } from '@/src/lib/permissions';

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

export type CleaningStatus = 'CLEAN' | 'CLEANING';

export interface DemoCustomerRecord {
  id: string;
  email: string;
  name: string;
  phone?: string | null;
  address?: string | null;
  gstNumber?: string | null;
  role: UserRole;
  status: AccountStatus;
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

export interface DemoRoomAmenities {
  wifi: boolean;
  ac: boolean;
  parking: boolean;
  restaurant: boolean;
  breakfast: boolean;
  airportTransfer: boolean;
  disabledAccess: boolean;
}

export interface DemoRoomRecord {
  id: string;
  roomNumber: string;
  slug: string;
  name: string;
  sizeMetricLabel: string;
  sizeSqFtLabel: string;
  sizeLabel: string;
  bedType: string;
  maxSleeps: number;
  inventory: number;
  bathroomCount: number;
  description: string;
  images: string[];
  amenities: DemoRoomAmenities;
  showOnWebsite: boolean;
  cleaningStatus: CleaningStatus;
  needsCleaningSince: string | null;
  cleanedBy: string | null;
  cleanedAt: string | null;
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
  assignedRoomNumber: string;
  roomSlug: string;
  roomName: string;
  ratePlanId: string;
  ratePlanCode: 'breakfast' | 'room_only';
  ratePlanName: string;
  checkInDate: string;
  checkOutDate: string;
  checkOutAt: string;
  checkedInAt: string | null;
  checkedOutAt: string | null;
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
  amountPaidInr: number;
  payNowPercent: number;
  amountDueNowInr: number;
  status: BookingStatus;
  holdExpiresAt: string | null;
  internalNotes: string | null;
  cancelReason: string | null;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DemoBookingView extends DemoBookingRecord {
  balanceDueInr: number;
  room: {
    id: string;
    roomNumber: string;
    slug: string;
    name: string;
    bedType: string;
    sizeLabel: string;
    images: string[];
  };
  ratePlan: { id: string; code: 'breakfast' | 'room_only'; name: string; cancellationPolicy: string };
  user: { id: string; name: string; email: string; phone: string | null; isDemo: boolean };
  payments: DemoPaymentRecord[];
  invoice: DemoInvoiceRecord | null;
  receipt: DemoReceiptRecord | null;
}

export interface DemoInvoiceView extends DemoInvoiceRecord {
  booking: DemoBookingRecord & {
    room: { id: string; roomNumber: string; slug: string; name: string };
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
  checkOutHour: string;
  alarmSnoozeMinutes: number;
  parkingSlotsCount: number;
  rolePermissions: RolePermissionMatrix;
}

export type ReviewTravelerType = 'Couples' | 'Family' | 'Solo' | 'Friends' | 'Business';

export interface DemoReviewRecord {
  id: string;
  authorEmail: string;
  authorName: string;
  starRating: number; // 1..5
  overallScore: number; // 2..10
  cleanliness: number; // 2..10
  staff: number; // 2..10
  amenities: number; // 2..10
  condition: number; // 2..10
  title?: string;
  comment: string;
  travelerType: ReviewTravelerType;
  stayLabel: string;
  roomId?: string;
  roomName?: string;
  photos: string[]; // '/images/...' or 'media:...' keys in IndexedDB
  isVerifiedStay: boolean;
  verifiedLabel: 'Verified stay' | 'Guest';
  hidden: boolean;
  managerReply?: {
    author: string;
    text: string;
    repliedAt: string;
  } | null;
  createdAt: string;
  updatedAt?: string;
  isSample: boolean;
}

export interface DemoParkingSlot {
  slotCode: string; // P1..P10
  status: 'FREE' | 'OCCUPIED';
  roomNumber: string | null;
  guestName: string | null;
  vehicleNumber: string | null;
  assignedAt: string | null;
  assignedBy: string | null;
}

export interface DemoVisitorRecord {
  id: string;
  name: string;
  phone: string;
  visitingRoomNumber: string;
  purpose: string;
  checkedInAt: string;
  checkedOutAt: string | null;
  loggedBy: string;
}

export interface DemoCleaningLogRecord {
  id: string;
  roomId: string;
  roomNumber: string;
  roomName: string;
  action: 'MARKED_CLEAN' | 'MARKED_DIRTY' | 'CHECKLIST_UPDATED';
  note: string;
  staffName: string;
  createdAt: string;
}

export interface DemoCleaningChecklistItem {
  id: string;
  roomNumber: string;
  task: string;
  completed: boolean;
  updatedAt: string;
}

export interface DemoIssueRecord {
  id: string;
  roomNumber: string;
  roomName: string;
  category: 'CLEANING' | 'MAINTENANCE' | 'SECURITY' | 'OTHER';
  note: string;
  mediaKey: string | null;
  status: 'OPEN' | 'RESOLVED';
  reportedBy: string;
  reportedRole: UserRole;
  createdAt: string;
  resolvedAt: string | null;
}

export interface DemoAuditLogRecord {
  id: string;
  actorEmail: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  createdAt: string;
}

export interface DemoAlarmState {
  soundEnabled: boolean;
  snoozedUntilByBookingId: Record<string, string>;
  dismissedByBookingId: Record<string, string>;
}

export interface RoomBoardItem {
  room: DemoRoomRecord;
  boardStatus: 'AVAILABLE' | 'BOOKED' | 'CLEANING';
  activeBooking: DemoBookingView | null;
  upcomingBooking: DemoBookingView | null;
  parkingSlot: DemoParkingSlot | null;
  isCheckOutSoon: boolean;
  isTimedOut: boolean;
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
  savedByAccount: Record<string, string[]>;
  parkingSlots: DemoParkingSlot[];
  visitors: DemoVisitorRecord[];
  cleaningLogs: DemoCleaningLogRecord[];
  cleaningChecklist: DemoCleaningChecklistItem[];
  reportedIssues: DemoIssueRecord[];
  auditLogs: DemoAuditLogRecord[];
  alarmState: DemoAlarmState;
  settings: DemoSettingsRecord;
  invoiceSeqByFy: Record<string, number>;
  receiptSeq: number;
}

export interface PropertyRoomAvailability {
  id: string;
  roomNumber: string;
  slug: string;
  name: string;
  sizeMetricLabel: string;
  sizeSqFtLabel: string;
  sizeLabel: string;
  bedType: string;
  maxSleeps: number;
  inventory: number;
  bathroomCount: number;
  description: string;
  availableUnits: number;
  isBlocked: boolean;
  showOnWebsite: boolean;
  amenities: DemoRoomAmenities;
  images: string[];
  ratePlans: DemoRatePlanRecord[];
}

export interface QuoteResponse {
  room: {
    id: string;
    roomNumber: string;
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
  roomBoard: RoomBoardItem[];
}

export interface AdminCustomerRow extends DemoCustomerRecord {
  totalBookings: number;
  totalSpentInr: number;
  lastStayDate: string | null;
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
    checkEmail: (identifier: string) => Promise<{
      exists: boolean;
      firstName: string | null;
      resolvedEmail: string | null;
      isStaffLookup: boolean;
    }>;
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
  saved: {
    list: () => Promise<{ slugs: string[] }>;
    toggle: (slug: string) => Promise<{ saved: boolean; slugs: string[] }>;
  };
  reviews: {
    listPublic: () => Promise<{ reviews: DemoReviewRecord[] }>;
    create: (params: {
      starRating: number;
      cleanliness: number;
      staff: number;
      amenities: number;
      condition: number;
      title?: string;
      comment: string;
      travelerType: ReviewTravelerType;
      stayLabel: string;
      roomId?: string;
      files?: File[];
    }) => Promise<{ review: DemoReviewRecord }>;
    update: (
      id: string,
      params: {
        starRating: number;
        cleanliness: number;
        staff: number;
        amenities: number;
        condition: number;
        title?: string;
        comment: string;
        travelerType: ReviewTravelerType;
        stayLabel: string;
      }
    ) => Promise<{ review: DemoReviewRecord }>;
    deleteOwn: (id: string) => Promise<void>;
  };
  rooms: {
    getPropertyDetails: (params: {
      slug: string;
      checkIn?: string;
      checkOut?: string;
      includeHidden?: boolean;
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
  alarm: {
    getState: () => Promise<DemoAlarmState>;
    setSoundEnabled: (enabled: boolean) => Promise<DemoAlarmState>;
    snoozeBooking: (bookingId: string, minutes?: number) => Promise<DemoAlarmState>;
    dismissBooking: (bookingId: string, checkOutAt: string) => Promise<DemoAlarmState>;
  };
  admin: {
    getOverview: () => Promise<AdminOverviewData>;
    listBookings: (params?: { status?: string; q?: string }) => Promise<{ bookings: DemoBookingView[] }>;
    getBookingDetail: (id: string) => Promise<{ booking: DemoBookingView; notifications: DemoNotificationRecord[] }>;
    createWalkInBooking: (params: {
      roomId: string;
      ratePlanId: string;
      checkInDate: string;
      checkOutDate: string;
      adults: number;
      children: number;
      guestName: string;
      guestEmail: string;
      guestPhone: string;
      guestGstNumber?: string | null;
      paymentMethod: 'UPI' | 'CASH' | 'CARD' | 'PAY_AT_HOTEL';
      amountPaidNowInr: number;
      utr?: string;
      internalNotes?: string;
    }) => Promise<{ booking: DemoBookingView }>;
    addBookingPayment: (params: {
      bookingId: string;
      amountInr: number;
      method: 'UPI' | 'CASH' | 'CARD';
      utr?: string;
    }) => Promise<{ booking: DemoBookingView }>;
    extendBookingStay: (params: {
      bookingId: string;
      extraDays: number;
      extraHours?: number;
      issueSupplementaryInvoice?: boolean;
    }) => Promise<{ booking: DemoBookingView; invoice: DemoInvoiceRecord | null }>;
    checkOutRoomBooking: (bookingId: string) => Promise<{ booking: DemoBookingView }>;
    cancelRoomBooking: (bookingId: string, reason: string) => Promise<{ booking: DemoBookingView }>;
    markRoomCleaned: (roomId: string, note?: string) => Promise<void>;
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
        roomNumber?: string;
        name?: string;
        inventory?: number;
        maxSleeps?: number;
        bathroomCount?: number;
        sizeMetricLabel?: string;
        sizeSqFtLabel?: string;
        sizeLabel?: string;
        bedType?: string;
        description?: string;
        images?: string[];
        amenities?: DemoRoomAmenities;
        showOnWebsite?: boolean;
        ratePlans?: Array<{ id: string; weekdayPriceInr: number; weekendPriceInr: number }>;
      }
    ) => Promise<void>;
    uploadRoomPhoto: (file: File) => Promise<{ mediaRef: string }>;
    createRoomBlock: (data: { roomId: string; startDate: string; endDate: string; reason?: string }) => Promise<void>;
    deleteRoomBlock: (blockId: string) => Promise<void>;
    listInvoices: () => Promise<{ invoices: DemoInvoiceView[] }>;
    getReports: () => Promise<{ monthly: AdminReportRow[] }>;
    listReviews: () => Promise<{ reviews: DemoReviewRecord[] }>;
    toggleReviewVisibility: (id: string, hidden: boolean) => Promise<{ review: DemoReviewRecord }>;
    deleteReview: (id: string) => Promise<void>;
    getSettings: () => Promise<{ settings: DemoSettingsRecord }>;
    updateSettings: (data: Partial<DemoSettingsRecord>) => Promise<{ settings: DemoSettingsRecord }>;
    listAllAccounts: () => Promise<{ accounts: DemoCustomerRecord[]; auditLogs: DemoAuditLogRecord[] }>;
    createStaffOrUserAccount: (params: {
      name: string;
      email: string;
      role: UserRole;
      phone?: string;
    }) => Promise<{ account: DemoCustomerRecord }>;
    updateAccountRoleOrStatus: (
      id: string,
      params: { role?: UserRole; status?: AccountStatus; name?: string; phone?: string | null }
    ) => Promise<{ account: DemoCustomerRecord }>;
    resetDemoData: () => Promise<void>;
  };
  housekeeping: {
    getPanelData: () => Promise<{
      rooms: DemoRoomRecord[];
      roomBoard: RoomBoardItem[];
      arrivalsToday: DemoBookingView[];
      departuresToday: DemoBookingView[];
      checklist: DemoCleaningChecklistItem[];
      cleaningLogs: DemoCleaningLogRecord[];
      issues: DemoIssueRecord[];
    }>;
    markRoomClean: (roomId: string, note?: string) => Promise<void>;
    toggleChecklistItem: (itemId: string) => Promise<void>;
    reportIssue: (params: {
      roomNumber: string;
      category: DemoIssueRecord['category'];
      note: string;
      file?: File | null;
    }) => Promise<{ issue: DemoIssueRecord }>;
    resolveIssue: (issueId: string) => Promise<void>;
  };
  security: {
    getPanelData: () => Promise<{
      parkingSlots: DemoParkingSlot[];
      inHouseGuests: DemoBookingView[];
      departuresToday: DemoBookingView[];
      visitors: DemoVisitorRecord[];
      incidents: DemoIssueRecord[];
    }>;
    assignParkingSlot: (params: {
      slotCode: string;
      roomNumber: string;
      guestName: string;
      vehicleNumber: string;
    }) => Promise<void>;
    freeParkingSlot: (slotCode: string) => Promise<void>;
    addVisitor: (params: {
      name: string;
      phone: string;
      visitingRoomNumber: string;
      purpose: string;
    }) => Promise<{ visitor: DemoVisitorRecord }>;
    signOutVisitor: (visitorId: string) => Promise<void>;
    addIncidentNote: (params: {
      roomNumber: string;
      note: string;
      file?: File | null;
    }) => Promise<{ issue: DemoIssueRecord }>;
  };
}
