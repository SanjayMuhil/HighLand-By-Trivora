import { HighlandApiClient } from './types';

function getApiBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_API_BASE_URL || '/api').replace(/\/$/, '');
}

async function remoteJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${getApiBaseUrl()}${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      typeof payload?.error === 'string'
        ? payload.error
        : `Request failed with status ${res.status}`
    );
  }
  return payload as T;
}

/**
 * Placeholder adapter for connecting to a future live backend API.
 * Unused while NEXT_PUBLIC_DEMO_MODE=true.
 */
export const realApiAdapter: HighlandApiClient = {
  auth: {
    getSession: () => remoteJson('/auth/me'),
    checkEmail: (email) =>
      remoteJson('/auth/check-email', { method: 'POST', body: JSON.stringify({ email }) }),
    login: (params) =>
      remoteJson('/auth/login', { method: 'POST', body: JSON.stringify(params) }),
    register: (params) =>
      remoteJson('/auth/register', { method: 'POST', body: JSON.stringify(params) }),
    logout: async () => {
      await remoteJson('/auth/logout', { method: 'POST' });
    },
    forgotPassword: (email) =>
      remoteJson('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
    updateProfile: (params) =>
      remoteJson('/auth/profile', { method: 'PATCH', body: JSON.stringify(params) }),
    changePassword: (params) =>
      remoteJson('/auth/change-password', { method: 'POST', body: JSON.stringify(params) }),
  },
  site: {
    getPublicSettings: () => remoteJson('/site/settings-public'),
  },
  rooms: {
    getPropertyDetails: ({ slug, checkIn, checkOut }) => {
      const qs = new URLSearchParams();
      if (checkIn) qs.set('checkIn', checkIn);
      if (checkOut) qs.set('checkOut', checkOut);
      return remoteJson(`/properties/${slug}?${qs.toString()}`);
    },
  },
  bookings: {
    quote: (params) =>
      remoteJson('/bookings/quote', { method: 'POST', body: JSON.stringify(params) }),
    create: (params) =>
      remoteJson('/bookings', { method: 'POST', body: JSON.stringify(params) }),
    listMy: () => remoteJson('/bookings/my'),
    getById: (id) => remoteJson(`/bookings/${id}`),
    cancel: (id) => remoteJson(`/bookings/${id}/cancel`, { method: 'POST', body: '{}' }),
  },
  payments: {
    submitProof: async ({ bookingId, utr, file }) => {
      const fd = new FormData();
      fd.append('utr', utr);
      fd.append('screenshot', file);
      const res = await fetch(`${getApiBaseUrl()}/payments/bookings/${bookingId}/proof`, {
        method: 'POST',
        credentials: 'include',
        body: fd,
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload?.error || 'Upload failed.');
      return payload;
    },
    getProofUrl: async (mediaKey) => `${getApiBaseUrl()}/payments/proof/${mediaKey}`,
  },
  invoices: {
    listMy: () => remoteJson('/invoices/my'),
    getInvoiceDetail: (id) => remoteJson(`/invoices/${id}`),
    getReceiptDetail: (id) => remoteJson(`/invoices/receipt/${id}`),
  },
  notifications: {
    listMy: () => remoteJson('/notifications/my'),
    markRead: async (id) => {
      await remoteJson(`/notifications/${id}/read`, { method: 'POST' });
    },
    markAllRead: async () => {
      await remoteJson('/notifications/read-all', { method: 'POST' });
    },
  },
  admin: {
    getOverview: () => remoteJson('/admin/overview'),
    listBookings: (params) => {
      const qs = new URLSearchParams();
      if (params?.status) qs.set('status', params.status);
      if (params?.q) qs.set('q', params.q);
      return remoteJson(`/admin/bookings?${qs.toString()}`);
    },
    getBookingDetail: (id) => remoteJson(`/admin/bookings/${id}`),
    confirmPayment: (id, note) =>
      remoteJson(`/admin/bookings/${id}/confirm-payment`, {
        method: 'POST',
        body: JSON.stringify({ note }),
      }),
    rejectPayment: (id, reason) =>
      remoteJson(`/admin/bookings/${id}/reject-payment`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      }),
    updateBookingStatus: (id, status) =>
      remoteJson(`/admin/bookings/${id}/status`, {
        method: 'POST',
        body: JSON.stringify({ status }),
      }),
    updateBookingNotes: (id, notes) =>
      remoteJson(`/admin/bookings/${id}/notes`, {
        method: 'PATCH',
        body: JSON.stringify({ notes }),
      }),
    listCustomers: (q) =>
      remoteJson(`/admin/customers?q=${encodeURIComponent(q || '')}`),
    getCustomerDetail: (id) => remoteJson(`/admin/customers/${id}`),
    updateCustomer: (id, data) =>
      remoteJson(`/admin/customers/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    listRooms: () => remoteJson('/admin/rooms'),
    updateRoom: async (id, data) => {
      await remoteJson(`/admin/rooms/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
    },
    createRoomBlock: async (data) => {
      await remoteJson('/admin/room-blocks', { method: 'POST', body: JSON.stringify(data) });
    },
    deleteRoomBlock: async (blockId) => {
      await remoteJson(`/admin/room-blocks/${blockId}`, { method: 'DELETE' });
    },
    listInvoices: () => remoteJson('/admin/invoices'),
    getReports: () => remoteJson('/admin/reports'),
    listReviews: () => remoteJson('/admin/reviews'),
    getSettings: () => remoteJson('/admin/settings'),
    updateSettings: (data) =>
      remoteJson('/admin/settings', { method: 'PATCH', body: JSON.stringify(data) }),
    resetDemoData: async () => {
      await remoteJson('/admin/demo-data', { method: 'DELETE' });
    },
  },
};
