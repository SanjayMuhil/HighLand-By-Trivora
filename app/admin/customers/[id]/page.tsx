'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Printer } from '@phosphor-icons/react';
import { SITE_CONFIG } from '@/src/config';
import { api, DemoBookingView, DemoCustomerRecord, DemoInvoiceView } from '@/src/lib/api';
import { isAdminUser } from '@/src/lib/auth';
import { formatInr } from '@/src/utils/dateAndPrice';
import { useAuth } from '@/components/AuthProvider';
import { Logo } from '@/components/Logo';
import { PdfDownloadButton } from '@/components/PdfDownloadButton';
import { StatusChip } from '@/components/StatusChip';

function AdminCustomerDetailContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const customerId = String(params.id);

  const [customer, setCustomer] = useState<DemoCustomerRecord | null>(null);
  const [bookings, setBookings] = useState<DemoBookingView[]>([]);
  const [invoices, setInvoices] = useState<DemoInvoiceView[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = `Customer Details | Admin | ${SITE_CONFIG.hotelName}`;
  }, []);

  useEffect(() => {
    if (!authLoading && (!user || !isAdminUser(user))) {
      router.replace(user ? '/dashboard' : '/signin?redirect=/admin');
      return;
    }
    if (isAdminUser(user)) {
      api.admin
        .getCustomerDetail(customerId)
        .then((res) => {
          setCustomer(res.customer);
          setBookings(res.bookings);
          setInvoices(res.invoices);
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [authLoading, user, customerId, router]);

  if (authLoading || loading) {
    return <div className="max-w-5xl mx-auto px-4 py-12 text-sm text-[#6B7280]">Loading customer...</div>;
  }

  if (!customer) {
    return <div className="max-w-5xl mx-auto px-4 py-12 text-sm text-[#991B1B]">Customer not found.</div>;
  }

  return (
    <div className="max-w-5xl mx-auto px-4 md:px-6 py-8 pb-20 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin?tab=customers"
          className="inline-flex items-center gap-2 text-sm text-[#374151] underline underline-offset-4 hover:text-[#1A1A1A]"
        >
          <ArrowLeft weight="regular" className="w-4 h-4" />
          Back to Customers
        </Link>
        <Logo size="xs" />
      </div>

      <div className="rounded-[20px] border border-[#E5E7EB] bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-bold text-[#1A1A1A]">{customer.name}</h1>
          {customer.isDemo && (
            <span className="rounded-full bg-[#FFF8E1] border border-[#E6C79C] px-3 py-0.5 text-xs font-bold text-[#92400E]">
              Demo Customer
            </span>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-[#374151]">
          <p><strong>Email:</strong> {customer.email}</p>
          <p><strong>Phone:</strong> {customer.phone || '-'}</p>
          <p><strong>Address:</strong> {customer.address || '-'}</p>
          <p><strong>GSTIN:</strong> {customer.gstNumber || '-'}</p>
        </div>
      </div>

      {/* Customer Bookings */}
      <div className="rounded-[20px] border border-[#E5E7EB] bg-white p-6 space-y-4">
        <h2 className="text-lg font-bold text-[#1A1A1A]">Bookings ({bookings.length})</h2>
        {bookings.length === 0 ? (
          <p className="text-sm text-[#6B7280]">No bookings recorded yet.</p>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#E5E7EB] text-[#6B7280]">
                    <th className="py-2 pr-3">Booking ID</th>
                    <th className="py-2 pr-3">Room</th>
                    <th className="py-2 pr-3">Dates</th>
                    <th className="py-2 pr-3">Amount</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3F4F6]">
                  {bookings.map((b) => (
                    <tr key={b.id}>
                      <td className="py-2.5 pr-3 font-mono font-bold">{b.bookingCode}</td>
                      <td className="py-2.5 pr-3">{b.room.name}</td>
                      <td className="py-2.5 pr-3">{b.checkInDate} → {b.checkOutDate}</td>
                      <td className="py-2.5 pr-3 font-semibold text-[#168A4A]">{formatInr(b.totalInr)}</td>
                      <td className="py-2.5 pr-3"><StatusChip status={b.status} /></td>
                      <td className="py-2.5">
                        <Link href={`/admin/bookings/${b.id}`} className="underline text-[#1A1A1A] font-medium">
                          Open
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="md:hidden space-y-2.5">
              {bookings.map((b) => (
                <div key={b.id} className="rounded-xl border border-[#E5E7EB] p-3.5 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold">{b.bookingCode}</span>
                    <StatusChip status={b.status} />
                  </div>
                  <p className="font-semibold text-[#1A1A1A]">{b.room.name}</p>
                  <p className="text-[#6B7280]">{b.checkInDate} → {b.checkOutDate}</p>
                  <div className="flex items-center justify-between pt-1">
                    <span className="font-bold text-[#168A4A]">{formatInr(b.totalInr)}</span>
                    <Link href={`/admin/bookings/${b.id}`} className="btn-secondary-outline px-3 py-1.5 text-xs">
                      Open
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Customer Invoices */}
      <div className="rounded-[20px] border border-[#E5E7EB] bg-white p-6 space-y-4">
        <h2 className="text-lg font-bold text-[#1A1A1A]">GST Invoices ({invoices.length})</h2>
        {invoices.length === 0 ? (
          <p className="text-sm text-[#6B7280]">No invoices issued yet.</p>
        ) : (
          <div className="space-y-2">
            {invoices.map((invoice) => (
              <div key={invoice.id} className="flex flex-wrap items-center justify-between gap-2 border border-[#E5E7EB] rounded-xl p-3 text-sm">
                <span>
                  <strong className="font-mono">{invoice.invoiceNumber}</strong> • {invoice.booking.bookingCode} •{' '}
                  {formatInr(invoice.grandTotalInr)}
                </span>
                <div className="flex gap-2">
                  <PdfDownloadButton kind="invoice" targetId={invoice.id} label="PDF" />
                  <Link
                    href={`/invoices/print?type=invoice&id=${invoice.id}`}
                    className="btn-secondary-outline px-3 py-1.5 text-xs inline-flex items-center gap-1"
                  >
                    <Printer weight="regular" className="w-3.5 h-3.5" /> Print
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function AdminCustomerDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-5xl mx-auto px-4 py-12 text-sm text-[#6B7280]">
          Loading customer...
        </div>
      }
    >
      <AdminCustomerDetailContent />
    </Suspense>
  );
}
