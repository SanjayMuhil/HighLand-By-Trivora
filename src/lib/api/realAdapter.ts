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
  admin: {
    getOverview: () => notConfigured(),
    listBookings: () => notConfigured(),
    getBookingDetail: () => notConfigured(),
    confirmPayment: () => notConfigured(),
    rejectPayment: () => notConfigured(),
    updateBookingStatus: () => notConfigured(),
    updateBookingNotes: () => notConfigured(),
    listCustomers: () => notConfigured(),
    getCustomerDetail: () => notConfigured(),
    updateCustomer: () => notConfigured(),
    listRooms: () => notConfigured(),
    updateRoom: () => notConfigured(),
    createRoomBlock: () => notConfigured(),
    deleteRoomBlock: () => notConfigured(),
    listInvoices: () => notConfigured(),
    getReports: () => notConfigured(),
    listReviews: () => notConfigured(),
    getSettings: () => notConfigured(),
    updateSettings: () => notConfigured(),
    resetDemoData: () => notConfigured(),
  },
};
