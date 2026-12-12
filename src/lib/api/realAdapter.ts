import { HighlandApiClient } from './types';

function notConfigured(): never {
  throw new Error('Remote backend adapter is not enabled in frontend-only demo mode.');
}

/**
 * Placeholder adapter interface for future HTTP integration.
 * Unused while the app runs in frontend-only demo mode.
 */
export const realApiAdapter: HighlandApiClient = {
  auth: {
    getSession: () => notConfigured(),
    checkEmail: () => notConfigured(),
    login: () => notConfigured(),
    register: () => notConfigured(),
    logout: () => notConfigured(),
    forgotPassword: () => notConfigured(),
    updateProfile: () => notConfigured(),
    changePassword: () => notConfigured(),
  },
  site: {
    getPublicSettings: () => notConfigured(),
  },
  saved: {
    list: () => notConfigured(),
    toggle: () => notConfigured(),
  },
  reviews: {
    listPublic: () => notConfigured(),
    create: () => notConfigured(),
    update: () => notConfigured(),
    deleteOwn: () => notConfigured(),
  },
  rooms: {
    getPropertyDetails: () => notConfigured(),
  },
  bookings: {
    quote: () => notConfigured(),
    create: () => notConfigured(),
    listMy: () => notConfigured(),
    getById: () => notConfigured(),
    cancel: () => notConfigured(),
  },
  payments: {
    submitProof: () => notConfigured(),
    getProofUrl: () => notConfigured(),
  },
  invoices: {
    listMy: () => notConfigured(),
    getInvoiceDetail: () => notConfigured(),
    getReceiptDetail: () => notConfigured(),
  },
  notifications: {
    listMy: () => notConfigured(),
    markRead: () => notConfigured(),
    markAllRead: () => notConfigured(),
  },
  alarm: {
    getState: () => notConfigured(),
    setSoundEnabled: () => notConfigured(),
    snoozeBooking: () => notConfigured(),
    dismissBooking: () => notConfigured(),
  },
  admin: {
    getOverview: () => notConfigured(),
    listBookings: () => notConfigured(),
    getBookingDetail: () => notConfigured(),
    createWalkInBooking: () => notConfigured(),
    addBookingPayment: () => notConfigured(),
    extendBookingStay: () => notConfigured(),
    checkOutRoomBooking: () => notConfigured(),
    cancelRoomBooking: () => notConfigured(),
    markRoomCleaned: () => notConfigured(),
    confirmPayment: () => notConfigured(),
    rejectPayment: () => notConfigured(),
    updateBookingStatus: () => notConfigured(),
    updateBookingNotes: () => notConfigured(),
    listCustomers: () => notConfigured(),
    getCustomerDetail: () => notConfigured(),
    updateCustomer: () => notConfigured(),
    listRooms: () => notConfigured(),
    updateRoom: () => notConfigured(),
    uploadRoomPhoto: () => notConfigured(),
    createRoomBlock: () => notConfigured(),
    deleteRoomBlock: () => notConfigured(),
    listInvoices: () => notConfigured(),
    getReports: () => notConfigured(),
    listReviews: () => notConfigured(),
    toggleReviewVisibility: () => notConfigured(),
    deleteReview: () => notConfigured(),
    getSettings: () => notConfigured(),
    updateSettings: () => notConfigured(),
    listAllAccounts: () => notConfigured(),
    createStaffOrUserAccount: () => notConfigured(),
    updateAccountRoleOrStatus: () => notConfigured(),
    resetDemoData: () => notConfigured(),
  },
  housekeeping: {
    getPanelData: () => notConfigured(),
    markRoomClean: () => notConfigured(),
    toggleChecklistItem: () => notConfigured(),
    reportIssue: () => notConfigured(),
    resolveIssue: () => notConfigured(),
  },
  security: {
    getPanelData: () => notConfigured(),
    assignParkingSlot: () => notConfigured(),
    freeParkingSlot: () => notConfigured(),
    addVisitor: () => notConfigured(),
    signOutVisitor: () => notConfigured(),
    addIncidentNote: () => notConfigured(),
  },
};
