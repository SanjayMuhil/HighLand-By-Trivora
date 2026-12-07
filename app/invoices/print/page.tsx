'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, Printer } from '@phosphor-icons/react';
import { api, DemoBookingView, DemoInvoiceView, DemoReceiptRecord, DemoSettingsRecord } from '@/src/lib/api';
import { SITE_CONFIG } from '@/src/config';
import { amountInIndianWords, formatInrExact, formatShortDisplayDate } from '@/src/utils/dateAndPrice';
import { Logo } from '@/components/Logo';
import { PdfDownloadButton } from '@/components/PdfDownloadButton';

function PrintInvoiceContent() {
  const sp = useSearchParams();
  const kind = sp.get('type') === 'receipt' ? 'receipt' : 'invoice';
  const targetId = sp.get('id') || '';

  const [invoice, setInvoice] = useState<DemoInvoiceView | null>(null);
  const [receiptData, setReceiptData] = useState<{
    receipt: DemoReceiptRecord;
    booking: DemoBookingView;
  } | null>(null);
  const [settings, setSettings] = useState<DemoSettingsRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = `${kind === 'receipt' ? 'Payment Receipt' : 'GST Tax Invoice'} | ${SITE_CONFIG.hotelName}`;
  }, [kind]);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!targetId) {
        setError('Document ID missing.');
        setLoading(false);
        return;
      }
      try {
        const s = await api.site.getPublicSettings();
        if (!active) return;
        setSettings(s);
        if (kind === 'receipt') {
          const r = await api.invoices.getReceiptDetail(targetId);
          if (!active) return;
          if (!r) setError('Receipt not found or sign-in required.');
          else setReceiptData({ receipt: r.receipt, booking: r.booking });
        } else {
          const inv = await api.invoices.getInvoiceDetail(targetId);
          if (!active) return;
          if (!inv) setError('Invoice not found or sign-in required.');
          else setInvoice(inv);
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load document.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [kind, targetId]);

  if (loading) {
    return <div className="max-w-[820px] mx-auto px-4 py-16 text-sm text-[#6B7280]">Loading document...</div>;
  }

  if (error || !settings || (kind === 'invoice' && !invoice) || (kind === 'receipt' && !receiptData)) {
    return (
      <div className="max-w-[640px] mx-auto px-4 py-16 text-center space-y-3">
        <p className="text-sm text-[#B91C1C]">{error || 'Document unavailable.'}</p>
        <Link href="/dashboard" className="btn-primary-yellow px-5 py-2.5 text-sm inline-flex">
          Back to dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] py-8 px-4 print:bg-white print:p-0">
      <div className="max-w-[820px] mx-auto space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-sm font-medium text-[#374151] hover:text-[#1A1A1A]">
            <ArrowLeft weight="regular" className="w-4 h-4" />
            Back
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <PdfDownloadButton kind={kind} targetId={targetId} label="Download PDF" />
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-primary-yellow px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer weight="regular" className="w-4 h-4" />
              Print
            </button>
          </div>
        </div>

        <article className="bg-white rounded-[20px] border border-[#E5E7EB] p-6 sm:p-10 space-y-6 print:border-0 print:rounded-none print:p-0">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[#E5E7EB] pb-5">
            <div className="space-y-2">
              <Logo size="md" showSubtitleOnMobile />
              <div className="text-xs text-[#374151] space-y-0.5 pt-1">
                <p className="font-bold text-[#1A1A1A] text-sm">{settings.propertyName}</p>
                <p>{settings.address}</p>
                <p>GSTIN: {settings.gstin}</p>
                <p>
                  Bookings: {settings.bookingsPhone} • Other: {settings.otherPhone} • {settings.email}
                </p>
              </div>
            </div>

            {kind === 'invoice' && invoice ? (
              <div className="sm:text-right text-xs text-[#374151] space-y-1">
                <p className="text-lg font-bold text-[#1A1A1A]">TAX INVOICE</p>
                <p>Invoice No: <strong className="text-[#1A1A1A]">{invoice.invoiceNumber}</strong></p>
                <p>FY: {invoice.financialYear}</p>
                <p>Booking Ref: {invoice.booking.bookingCode}</p>
                <p>SAC: {invoice.sacCode || SITE_CONFIG.gst.sacCode}</p>
                <p>Place of Supply: {SITE_CONFIG.placeOfSupply}</p>
              </div>
            ) : receiptData ? (
              <div className="sm:text-right text-xs text-[#374151] space-y-1">
                <p className="text-lg font-bold text-[#1A1A1A]">PAYMENT RECEIPT</p>
                <p>Receipt No: <strong className="text-[#1A1A1A]">{receiptData.receipt.receiptNumber}</strong></p>
                <p>Booking Ref: {receiptData.booking.bookingCode}</p>
                <p>Mode: {receiptData.receipt.mode} • UTR: {receiptData.receipt.utr}</p>
              </div>
            ) : null}
          </div>

          {kind === 'invoice' && invoice && (
            <>
              <div className="rounded-xl bg-[#F9FAFB] border border-[#E5E7EB] p-4 text-xs text-[#374151] space-y-1">
                <p className="font-bold text-[#1A1A1A]">Billed To / Guest Details</p>
                <p>{invoice.booking.guestName}</p>
                <p>
                  {invoice.booking.guestEmail} • {invoice.booking.guestPhone}
                </p>
                <p>Guest GSTIN: {invoice.booking.guestGstNumber || 'Unregistered / B2C'}</p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-[#0B4A57] text-white">
                      <th className="p-3">Room &amp; Plan (SAC {invoice.sacCode || '996311'})</th>
                      <th className="p-3">Stay Dates</th>
                      <th className="p-3">Nights</th>
                      <th className="p-3 text-right">Taxable Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border border-[#E5E7EB]">
                      <td className="p-3 font-medium text-[#1A1A1A]">
                        {invoice.booking.roomName} ({invoice.booking.ratePlanName})
                      </td>
                      <td className="p-3 text-[#374151]">
                        {formatShortDisplayDate(invoice.booking.checkInDate)} –{' '}
                        {formatShortDisplayDate(invoice.booking.checkOutDate)}
                      </td>
                      <td className="p-3 text-[#374151]">{invoice.booking.nights}</td>
                      <td className="p-3 text-right font-semibold text-[#1A1A1A]">
                        {formatInrExact(invoice.taxablePaise / 100)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="max-w-xs ml-auto space-y-1.5 text-xs">
                <div className="flex justify-between text-[#374151]">
                  <span>Taxable Value</span>
                  <span>{formatInrExact(invoice.taxablePaise / 100)}</span>
                </div>
                <div className="flex justify-between text-[#374151]">
                  <span>CGST ({invoice.cgstRateBps / 100}%)</span>
                  <span>{formatInrExact(invoice.cgstPaise / 100)}</span>
                </div>
                <div className="flex justify-between text-[#374151]">
                  <span>SGST ({invoice.sgstRateBps / 100}%)</span>
                  <span>{formatInrExact(invoice.sgstPaise / 100)}</span>
                </div>
                <div className="flex justify-between text-[#6B7280]">
                  <span>Round-off</span>
                  <span>
                    {invoice.roundOffPaise >= 0 ? '+' : '-'}
                    {formatInrExact(Math.abs(invoice.roundOffPaise) / 100)}
                  </span>
                </div>
                <div className="flex justify-between font-bold text-sm text-[#168A4A] pt-2 border-t border-[#E5E7EB]">
                  <span>Total (INR)</span>
                  <span>{formatInrExact(invoice.grandTotalInr)}</span>
                </div>
              </div>

              <div className="text-xs text-[#374151] space-y-1 border-t border-[#E5E7EB] pt-4">
                <p>
                  <strong className="text-[#1A1A1A]">Amount in words:</strong>{' '}
                  {amountInIndianWords(invoice.grandTotalInr)}
                </p>
                {invoice.booking.receipt && (
                  <p>
                    Payment Details: {invoice.booking.receipt.mode} • UTR{' '}
                    {invoice.booking.receipt.utr} • Receipt {invoice.booking.receipt.receiptNumber}
                  </p>
                )}
              </div>
              <p className="text-[11px] text-[#6B7280] pt-2">
                This is a computer generated invoice.
              </p>
            </>
          )}

          {kind === 'receipt' && receiptData && (
            <div className="space-y-4 text-xs text-[#374151]">
              <div className="rounded-xl bg-[#F9FAFB] border border-[#E5E7EB] p-4 space-y-1.5">
                <p>
                  Received from <strong className="text-[#1A1A1A]">{receiptData.booking.guestName}</strong>{' '}
                  ({receiptData.booking.guestEmail} • {receiptData.booking.guestPhone})
                </p>
                <p>
                  Stay: {receiptData.booking.roomName} ({receiptData.booking.ratePlanName}) •{' '}
                  {formatShortDisplayDate(receiptData.booking.checkInDate)} –{' '}
                  {formatShortDisplayDate(receiptData.booking.checkOutDate)}
                </p>
                <p className="text-base font-bold text-[#168A4A] pt-1">
                  Amount Received: {formatInrExact(receiptData.receipt.amountInr)}
                </p>
                <p>{amountInIndianWords(receiptData.receipt.amountInr)}</p>
              </div>
              <p className="text-[11px] text-[#6B7280]">This is a computer generated receipt.</p>
            </div>
          )}
        </article>
      </div>
    </div>
  );
}

export default function PrintInvoicePage() {
  return (
    <Suspense fallback={<div className="max-w-[820px] mx-auto px-4 py-16 text-sm text-[#6B7280]">Loading print view...</div>}>
      <PrintInvoiceContent />
    </Suspense>
  );
}
