'use client';

import { SITE_CONFIG } from '@/src/config';
import { DemoBookingView, DemoInvoiceView, DemoReceiptRecord, DemoSettingsRecord } from '@/src/lib/api/types';
import { amountInIndianWords } from '@/src/utils/dateAndPrice';

function formatInrPlain(amount: number): string {
  return `INR ${new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)}`;
}

function formatDateIst(iso: string): string {
  const dateObj = iso.length === 10 ? new Date(`${iso}T00:00:00+05:30`) : new Date(iso);
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(dateObj);
}

function drawBrandHeader(doc: InstanceType<typeof import('jspdf').jsPDF>, headingRight: string) {
  // Deep teal square mark + sun + roof lines matching LogoMark SVG
  doc.setFillColor(11, 74, 87);
  doc.roundedRect(14, 14, 14, 14, 3, 3, 'F');
  doc.setFillColor(255, 200, 61);
  doc.circle(24, 18, 1.5, 'F');
  doc.setDrawColor(255, 200, 61);
  doc.setLineWidth(0.9);
  doc.line(17, 23, 21, 19);
  doc.line(21, 19, 25, 23);

  doc.setTextColor(11, 74, 87);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('HighLand', 32, 20);
  doc.setTextColor(75, 85, 99);
  doc.setFontSize(7.5);
  doc.text('BY TRIVORA', 32, 24.5);

  doc.setTextColor(26, 26, 26);
  doc.setFontSize(13);
  doc.text(headingRight, 196, 20, { align: 'right' });

  doc.setDrawColor(229, 231, 235);
  doc.setLineWidth(0.4);
  doc.line(14, 32, 196, 32);
}

export async function downloadGstInvoicePdf(
  invoice: DemoInvoiceView,
  settings: DemoSettingsRecord
): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });

  drawBrandHeader(doc, 'TAX INVOICE');

  const booking = invoice.booking;
  const taxableInr = invoice.taxablePaise / 100;
  const cgstInr = invoice.cgstPaise / 100;
  const sgstInr = invoice.sgstPaise / 100;
  const roundOffInr = invoice.roundOffPaise / 100;
  const cgstPct = invoice.cgstRateBps / 100;
  const sgstPct = invoice.sgstRateBps / 100;

  let y = 40;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(26, 26, 26);
  doc.text(settings.propertyName, 14, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(55, 65, 81);
  const addrLines = doc.splitTextToSize(settings.address, 95);
  doc.text(addrLines, 14, y + 5);
  y += 5 + addrLines.length * 4.2;
  doc.text(`GSTIN: ${settings.gstin}`, 14, y);
  doc.text(`Bookings: ${settings.bookingsPhone} | Other: ${settings.otherPhone}`, 14, y + 4.5);
  doc.text(`Email: ${settings.email}`, 14, y + 9);

  // Invoice metadata right column
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(26, 26, 26);
  doc.text(`Invoice No: ${invoice.invoiceNumber}`, 196, 40, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Issue Date: ${formatDateIst(invoice.issuedAt)}`, 196, 45, { align: 'right' });
  doc.text(`Financial Year: ${invoice.financialYear}`, 196, 50, { align: 'right' });
  doc.text(`Booking Ref: ${booking.bookingCode}`, 196, 55, { align: 'right' });
  doc.text(`SAC Code: ${invoice.sacCode || SITE_CONFIG.gst.sacCode}`, 196, 60, { align: 'right' });
  doc.text(`Place of Supply: ${SITE_CONFIG.placeOfSupply}`, 196, 65, { align: 'right' });

  y = Math.max(y + 18, 74);
  doc.setFillColor(249, 250, 251);
  doc.roundedRect(14, y, 182, 28, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(26, 26, 26);
  doc.text('Billed To / Guest Details', 18, y + 6);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(55, 65, 81);
  doc.text(`Guest Name: ${booking.guestName}`, 18, y + 12);
  doc.text(`Email: ${booking.guestEmail}   |   Phone: ${booking.guestPhone}`, 18, y + 17);
  doc.text(
    `Guest GSTIN: ${booking.guestGstNumber || 'Unregistered / B2C'}`,
    18,
    y + 22
  );

  y += 34;
  // Stay summary table header
  doc.setFillColor(11, 74, 87);
  doc.rect(14, y, 182, 8, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.text('Description (SAC ' + (invoice.sacCode || '996311') + ')', 17, y + 5.5);
  doc.text('Dates', 96, y + 5.5);
  doc.text('Nights', 142, y + 5.5);
  doc.text('Taxable Amount', 193, y + 5.5, { align: 'right' });

  y += 8;
  doc.setTextColor(26, 26, 26);
  doc.setFont('helvetica', 'normal');
  doc.rect(14, y, 182, 16, 'S');
  doc.text(`${booking.roomName} (${booking.ratePlanName})`, 17, y + 6);
  doc.setFontSize(8);
  doc.setTextColor(107, 114, 128);
  doc.text(`${booking.roomsCount} room, ${booking.adults} adults${booking.children ? `, ${booking.children} children` : ''}`, 17, y + 11);
  doc.setTextColor(26, 26, 26);
  doc.setFontSize(8.8);
  doc.text(`${formatDateIst(booking.checkInDate)} - ${formatDateIst(booking.checkOutDate)}`, 96, y + 8);
  doc.text(`${booking.nights}`, 146, y + 8);
  doc.text(formatInrPlain(taxableInr), 193, y + 8, { align: 'right' });

  y += 22;
  const rows: Array<[string, string, boolean?]> = [
    ['Taxable Value', formatInrPlain(taxableInr)],
    [`CGST (${cgstPct}%)`, formatInrPlain(cgstInr)],
    [`SGST (${sgstPct}%)`, formatInrPlain(sgstInr)],
    ['Round-off', `${roundOffInr >= 0 ? '+' : '-'}${formatInrPlain(Math.abs(roundOffInr))}`],
    ['Grand Total (INR)', formatInrPlain(invoice.grandTotalInr), true],
  ];

  for (const [label, val, bold] of rows) {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(bold ? 10 : 9);
    doc.setTextColor(bold ? 22 : 55, bold ? 138 : 65, bold ? 74 : 81);
    doc.text(label, 124, y);
    doc.text(val, 193, y, { align: 'right' });
    y += 6;
  }

  y += 4;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(26, 26, 26);
  doc.text(`Amount in Words: ${amountInIndianWords(invoice.grandTotalInr)}`, 14, y);

  if (booking.receipt) {
    y += 8;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(55, 65, 81);
    doc.text(
      `Payment Details: ${booking.receipt.mode} | UTR: ${booking.receipt.utr} | Receipt No: ${booking.receipt.receiptNumber}`,
      14,
      y
    );
  }

  y += 14;
  doc.setDrawColor(229, 231, 235);
  doc.line(14, y, 196, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(107, 114, 128);
  doc.text('This is a computer generated invoice.', 14, y + 6);
  doc.text(
    'GST rate applied per room per night tariff (5% up to INR 7,500; 18% above INR 7,500).',
    14,
    y + 11
  );

  doc.save(`${invoice.invoiceNumber.replaceAll('/', '-')}.pdf`);
}

export async function downloadPaymentReceiptPdf(params: {
  receipt: DemoReceiptRecord;
  booking: DemoBookingView;
  settings: DemoSettingsRecord;
}): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const { receipt, booking, settings } = params;

  drawBrandHeader(doc, 'PAYMENT RECEIPT');

  let y = 42;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(26, 26, 26);
  doc.text(settings.propertyName, 14, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(55, 65, 81);
  doc.text(doc.splitTextToSize(settings.address, 110), 14, y + 5);
  doc.text(`Receipt No: ${receipt.receiptNumber}`, 196, y, { align: 'right' });
  doc.text(`Date: ${formatDateIst(receipt.issuedAt)}`, 196, y + 5, { align: 'right' });
  doc.text(`Booking Ref: ${booking.bookingCode}`, 196, y + 10, { align: 'right' });

  y += 26;
  doc.setFillColor(249, 250, 251);
  doc.roundedRect(14, y, 182, 48, 3, 3, 'F');
  doc.setTextColor(26, 26, 26);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(`Received from: ${booking.guestName}`, 18, y + 9);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Email: ${booking.guestEmail} | Phone: ${booking.guestPhone}`, 18, y + 16);
  doc.text(
    `Stay: ${booking.roomName} (${booking.ratePlanName}) • ${formatDateIst(booking.checkInDate)} to ${formatDateIst(booking.checkOutDate)}`,
    18,
    y + 23
  );
  doc.text(`Payment Mode: ${receipt.mode} | UTR: ${receipt.utr}`, 18, y + 30);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(22, 138, 74);
  doc.setFontSize(12);
  doc.text(`Amount Received: ${formatInrPlain(receipt.amountInr)}`, 18, y + 40);

  y += 60;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(107, 114, 128);
  doc.text(`Amount in Words: ${amountInIndianWords(receipt.amountInr)}`, 14, y);
  doc.text('This is a computer generated receipt.', 14, y + 7);

  doc.save(`${receipt.receiptNumber.replaceAll('/', '-')}.pdf`);
}
