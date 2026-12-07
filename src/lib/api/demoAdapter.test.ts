import assert from 'node:assert/strict';
import test from 'node:test';
import { addDays, today } from '@/src/utils/dateAndPrice';
import { demoApiAdapter } from './demoAdapter';
import { clearAllDemoStorage } from './storage';

function nextCleanWeekdayRange() {
  const base = addDays(today(), 90);
  const d = new Date(`${base}T00:00:00Z`);
  while (d.getUTCDay() !== 1) {
    d.setUTCDate(d.getUTCDate() + 1);
  }
  const checkInDate = d.toISOString().slice(0, 10);
  const checkOutDate = addDays(checkInDate, 2);
  return { checkInDate, checkOutDate };
}

test('demoAdapter seeds 5 rooms, 6 customers, 12 bookings across all statuses & role rules', async () => {
  await clearAllDemoStorage();

  // Regular user email opens USER dashboard
  const userLogin = await demoApiAdapter.auth.login({
    email: 'highland@gmail.com',
    password: 'any-password',
  });
  assert.equal(userLogin.user.role, 'USER');

  const myBookings = await demoApiAdapter.bookings.listMy();
  assert.ok(myBookings.bookings.length >= 3, 'highland@gmail.com should have at least 3 seeded bookings');

  // Admin email opens ADMIN dashboard
  const adminLogin = await demoApiAdapter.auth.login({
    email: 'highland@admin.com',
    password: 'anything-works',
  });
  assert.equal(adminLogin.user.role, 'ADMIN');

  const roomsRes = await demoApiAdapter.admin.listRooms();
  assert.equal(roomsRes.rooms.length, 5);

  const custRes = await demoApiAdapter.admin.listCustomers();
  assert.equal(custRes.customers.length, 6);

  const allBookings = await demoApiAdapter.admin.listBookings();
  assert.equal(allBookings.bookings.length, 12);

  const statuses = new Set(allBookings.bookings.map((b) => b.status));
  for (const required of [
    'PENDING_PAYMENT',
    'PAYMENT_SUBMITTED',
    'CONFIRMED',
    'PAYMENT_REJECTED',
    'CANCELLED',
    'CHECKED_IN',
    'COMPLETED',
  ] as const) {
    assert.ok(statuses.has(required), `Missing seeded status: ${required}`);
  }

  const invoicesRes = await demoApiAdapter.admin.listInvoices();
  assert.ok(invoicesRes.invoices.length >= 5);
  assert.match(invoicesRes.invoices[0].invoiceNumber, /^HGB\/\d{4}-\d{2}\/\d{4}$/);
});

test('demoAdapter enforces double-booking lock, arbitrary email signup, & exact ₹6,575 quote', async () => {
  await clearAllDemoStorage();

  // Arbitrary new email creates a demo user automatically
  const freshUser = await demoApiAdapter.auth.login({
    email: 'fresh.guest@example.com',
    password: '123',
  });
  assert.equal(freshUser.user.role, 'USER');

  const { checkInDate, checkOutDate } = nextCleanWeekdayRange();
  const created = await demoApiAdapter.bookings.create({
    roomId: 'standard-garden-view',
    ratePlanId: 'breakfast',
    checkInDate,
    checkOutDate,
    roomsCount: 1,
    adults: 2,
    children: 0,
    guestName: 'Fresh Guest',
    guestEmail: 'fresh.guest@example.com',
    guestPhone: '9876543210',
  });

  assert.equal(created.booking.taxablePaise, 626200);
  assert.equal(created.booking.gstPaise, 31310);
  assert.equal(created.booking.totalInr, 6575);
  assert.equal(created.booking.status, 'PENDING_PAYMENT');

  // Overlapping reservation on last unit (inventory=1) must fail cleanly
  await assert.rejects(
    () =>
      demoApiAdapter.bookings.create({
        roomId: 'standard-garden-view',
        ratePlanId: 'room_only',
        checkInDate,
        checkOutDate,
        roomsCount: 1,
        adults: 2,
        children: 0,
        guestName: 'Second Guest',
        guestEmail: 'fresh.guest@example.com',
        guestPhone: '9876543210',
      }),
    /This room is not available for the selected dates\./
  );

  // Admin can confirm and reset demo data
  await demoApiAdapter.auth.login({ email: 'highland@admin.com', password: 'x' });
  await demoApiAdapter.admin.resetDemoData();
  const afterReset = await demoApiAdapter.admin.listBookings();
  assert.equal(afterReset.bookings.length, 12);
});
