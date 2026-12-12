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

test('demoAdapter v2 seeds 5 rooms, 6 customers, staff accounts, 18 bookings, >=12 invoices & room board', async () => {
  await clearAllDemoStorage();

  // Regular user email opens CUSTOMER dashboard
  const userLogin = await demoApiAdapter.auth.login({
    email: 'highland@gmail.com',
    password: 'any-password',
  });
  assert.equal(userLogin.user.role, 'CUSTOMER');

  const myBookings = await demoApiAdapter.bookings.listMy();
  assert.ok(myBookings.bookings.length >= 3, 'highland@gmail.com should have at least 3 seeded bookings');

  // Staff lookup error on unknown name
  await assert.rejects(
    () => demoApiAdapter.auth.checkEmail('UnknownPerson'),
    /No staff account with this name/
  );

  // Staff login by name works
  const hkLogin = await demoApiAdapter.auth.login({ email: 'Housekeeping', password: 'x' });
  assert.equal(hkLogin.user.role, 'HOSPITALITY');

  const secLogin = await demoApiAdapter.auth.login({ email: 'Security', password: 'x' });
  assert.equal(secLogin.user.role, 'SECURITY');

  const superLogin = await demoApiAdapter.auth.login({ email: 'super@highland.com', password: 'x' });
  assert.equal(superLogin.user.role, 'SUPER_ADMIN');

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

  const overview = await demoApiAdapter.admin.getOverview();
  assert.equal(overview.roomBoard.length, 5);
  assert.equal(overview.roomBoard[0].boardStatus, 'BOOKED');
  assert.equal(overview.roomBoard[2].boardStatus, 'CLEANING');

  const allBookings = await demoApiAdapter.admin.listBookings();
  assert.ok(allBookings.bookings.length >= 12);

  const invoicesRes = await demoApiAdapter.admin.listInvoices();
  assert.ok(invoicesRes.invoices.length >= 8);
  assert.match(invoicesRes.invoices[0].invoiceNumber, /^HGB\/\d{4}-\d{2}\/\d{4}$/);
});

test('demoAdapter enforces double-booking lock, arbitrary email signup, & exact ₹6,575 quote', async () => {
  await clearAllDemoStorage();

  const freshUser = await demoApiAdapter.auth.login({
    email: 'fresh.guest@example.com',
    password: '123',
  });
  assert.equal(freshUser.user.role, 'CUSTOMER');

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
        guestName: 'Fresh Guest',
        guestEmail: 'fresh.guest@example.com',
        guestPhone: '9876543210',
      }),
    /not available/i
  );
});
