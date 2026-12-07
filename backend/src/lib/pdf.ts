import PDFDocument from 'pdfkit';
import { amountInIndianWords, formatInrFromPaise, formatInrWhole } from './pricing';

function collectPdfBuffer(build: (doc: PDFKit.PDFDocument) => void): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 40 });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    build(doc);
    doc.end();
  });
}

export interface InvoicePdfInput {
  invoiceNumber: string;
  issuedAt: Date;
  bookingCode: string;
  propertyName: string;
  brandName: string;
  address: string;
  phone: string;
  email: string;
  gstin: string;
  guestName: string;
  guestPhone: string;
  guestEmail: string;
  guestGstNumber?: string | null;
  roomName: string;
  ratePlanName: string;
  checkInIso: string;
  checkOutIso: string;
  nights: number;
  roomsCount: number;
  adults: number;
  children: number;
  nightlyRateInr: number;
  taxablePaise: number;
  cgstRateBps: number;
  cgstPaise: number;
  sgstRateBps: number;
  sgstPaise: number;
  roundOffPaise: number;
  grandTotalInr: number;
  utr: string;
  verifiedBy: string;
  verifiedAt: Date;
}

export async function generateTaxInvoicePdfBuffer(input: InvoicePdfInput): Promise<Buffer> {
  return collectPdfBuffer((doc) => {
    const pageW = 515;

    doc
      .fontSize(18)
      .font('Helvetica-Bold')
      .fillColor('#1A1A1A')
      .text('TAX INVOICE', 40, 40, { align: 'left' });

    doc
      .fontSize(10)
      .font('Helvetica-Bold')
      .text(`${input.propertyName} — ${input.brandName}`, 40, 66);
    doc
      .fontSize(8.5)
      .font('Helvetica')
      .fillColor('#374151')
      .text(input.address, 40, 81, { width: 290 })
      .text(`Phone: ${input.phone} | Email: ${input.email}`, 40, 108)
      .text(`GSTIN: ${input.gstin}`, 40, 121);

    doc
      .fontSize(9)
      .font('Helvetica-Bold')
      .fillColor('#1A1A1A')
      .text(`Invoice No: ${input.invoiceNumber}`, 350, 42, { align: 'right', width: 205 })
      .font('Helvetica')
      .text(`Invoice Date: ${input.issuedAt.toISOString().slice(0, 10)}`, 350, 57, { align: 'right', width: 205 })
      .text(`Booking ID: ${input.bookingCode}`, 350, 71, { align: 'right', width: 205 })
      .text('Place of Supply: Kerala (Code 32)', 350, 85, { align: 'right', width: 205 });

    doc.moveTo(40, 142).lineTo(40 + pageW, 142).strokeColor('#E5E7EB').stroke();

    // Guest & Stay Block
    doc.fontSize(9.5).font('Helvetica-Bold').fillColor('#1A1A1A').text('Billed To (Guest Details)', 40, 152);
    doc
      .fontSize(8.5)
      .font('Helvetica')
      .fillColor('#374151')
      .text(`Name: ${input.guestName}`, 40, 168)
      .text(`Phone: ${input.guestPhone} | Email: ${input.guestEmail}`, 40, 181)
      .text(`Guest GSTIN: ${input.guestGstNumber || 'Unregistered / Consumer'}`, 40, 194);

    doc.fontSize(9.5).font('Helvetica-Bold').fillColor('#1A1A1A').text('Stay Details', 310, 152);
    doc
      .fontSize(8.5)
      .font('Helvetica')
      .fillColor('#374151')
      .text(`Room: ${input.roomName} (${input.ratePlanName})`, 310, 168, { width: 245 })
      .text(`Check-in: ${input.checkInIso} (12:00 PM – 11:00 PM)`, 310, 181, { width: 245 })
      .text(`Check-out: ${input.checkOutIso} (Until 11:00 AM)`, 310, 194, { width: 245 })
      .text(`Stay: ${input.nights} Night(s), ${input.roomsCount} Room(s) • ${input.adults + input.children} Guest(s)`, 310, 207);

    // Table Header
    const tableTop = 232;
    doc.rect(40, tableTop, pageW, 22).fill('#FFF8E1');
    doc
      .fillColor('#1A1A1A')
      .fontSize(8.5)
      .font('Helvetica-Bold')
      .text('Description', 48, tableTop + 7)
      .text('SAC', 245, tableTop + 7)
      .text('Qty (Nights)', 295, tableTop + 7, { width: 65, align: 'right' })
      .text('Rate', 368, tableTop + 7, { width: 70, align: 'right' })
      .text('Taxable Value', 445, tableTop + 7, { width: 102, align: 'right' });

    const rowTop = tableTop + 28;
    doc
      .font('Helvetica')
      .fillColor('#374151')
      .text(
        `${input.roomName} — ${input.ratePlanName} (${input.roomsCount} room)`,
        48,
        rowTop,
        { width: 190 }
      )
      .text('996311', 245, rowTop)
      .text(String(input.nights * input.roomsCount), 295, rowTop, { width: 65, align: 'right' })
      .text(formatInrFromPaise(input.nightlyRateInr * 100), 368, rowTop, { width: 70, align: 'right' })
      .text(formatInrFromPaise(input.taxablePaise), 445, rowTop, { width: 102, align: 'right' });

    const summaryTop = rowTop + 42;
    doc.moveTo(40, summaryTop).lineTo(40 + pageW, summaryTop).strokeColor('#E5E7EB').stroke();

    const cgstPctLabel = (input.cgstRateBps / 100).toFixed(1).replace(/\.0$/, '');
    const sgstPctLabel = (input.sgstRateBps / 100).toFixed(1).replace(/\.0$/, '');

    const rows = [
      ['Taxable Value', formatInrFromPaise(input.taxablePaise)],
      [`CGST (${cgstPctLabel}%)`, formatInrFromPaise(input.cgstPaise)],
      [`SGST (${sgstPctLabel}%)`, formatInrFromPaise(input.sgstPaise)],
      [
        'Round-off',
        input.roundOffPaise === 0
          ? '₹0.00'
          : `${input.roundOffPaise > 0 ? '+' : '-'}${formatInrFromPaise(Math.abs(input.roundOffPaise))}`,
      ],
    ];

    let y = summaryTop + 12;
    for (const [label, val] of rows) {
      doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor('#374151')
        .text(label, 330, y, { width: 110, align: 'right' })
        .text(val, 445, y, { width: 102, align: 'right' });
      y += 16;
    }

    doc.rect(320, y + 4, 235, 24).fill('#FFC83D');
    doc
      .font('Helvetica-Bold')
      .fontSize(10.5)
      .fillColor('#1A1A1A')
      .text('Grand Total', 328, y + 10)
      .text(formatInrWhole(input.grandTotalInr), 445, y + 10, { width: 102, align: 'right' });

    const wordsY = y + 40;
    doc
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .fillColor('#1A1A1A')
      .text(`Amount in Words: `, 40, wordsY, { continued: true })
      .font('Helvetica')
      .text(amountInIndianWords(input.grandTotalInr));

    const payY = wordsY + 28;
    doc.rect(40, payY, pageW, 56).fillAndStroke('#FAFAFA', '#E5E7EB');
    doc
      .font('Helvetica-Bold')
      .fontSize(9)
      .fillColor('#1A1A1A')
      .text('Payment Verification Details', 50, payY + 10)
      .font('Helvetica')
      .fontSize(8.5)
      .fillColor('#374151')
      .text(
        `Mode: UPI  |  UTR: ${input.utr}  |  Payment Date: ${input.verifiedAt.toISOString().slice(0, 10)}  |  Verified by: ${input.verifiedBy}`,
        50,
        payY + 26,
        { width: pageW - 20 }
      );

    const footerY = payY + 78;
    doc
      .fontSize(8)
      .fillColor('#6B7280')
      .text(
        'Terms: Non-refundable unless approved in writing. Subject to Kerala jurisdiction. GST subject to statutory revision at check-out if applicable.',
        40,
        footerY,
        { width: 320 }
      );

    doc
      .fontSize(9)
      .font('Helvetica-Bold')
      .fillColor('#1A1A1A')
      .text(`For ${input.propertyName}`, 390, footerY, { width: 165, align: 'right' })
      .font('Helvetica')
      .fontSize(8)
      .text('Authorised Signatory', 390, footerY + 28, { width: 165, align: 'right' });

    doc
      .fontSize(8)
      .fillColor('#6B7280')
      .text('This is a computer generated invoice.', 40, footerY + 56, { align: 'center', width: pageW });
  });
}

export interface ReceiptPdfInput {
  receiptNumber: string;
  issuedAt: Date;
  bookingCode: string;
  propertyName: string;
  brandName: string;
  address: string;
  phone: string;
  email: string;
  guestName: string;
  guestPhone: string;
  guestEmail: string;
  amountInr: number;
  mode: string;
  utr: string;
  screenshotRef: string;
}

export async function generatePaymentReceiptPdfBuffer(input: ReceiptPdfInput): Promise<Buffer> {
  return collectPdfBuffer((doc) => {
    const pageW = 515;
    doc
      .fontSize(18)
      .font('Helvetica-Bold')
      .fillColor('#1A1A1A')
      .text('PAYMENT RECEIPT', 40, 40);

    doc
      .fontSize(10)
      .text(`${input.propertyName} — ${input.brandName}`, 40, 66)
      .fontSize(8.5)
      .font('Helvetica')
      .fillColor('#374151')
      .text(input.address, 40, 81, { width: 300 })
      .text(`Phone: ${input.phone} | Email: ${input.email}`, 40, 108);

    doc
      .fontSize(9.5)
      .font('Helvetica-Bold')
      .fillColor('#1A1A1A')
      .text(`Receipt No: ${input.receiptNumber}`, 340, 44, { align: 'right', width: 215 })
      .font('Helvetica')
      .text(`Receipt Date: ${input.issuedAt.toISOString().slice(0, 10)}`, 340, 60, { align: 'right', width: 215 })
      .text(`Booking ID: ${input.bookingCode}`, 340, 74, { align: 'right', width: 215 });

    doc.moveTo(40, 132).lineTo(40 + pageW, 132).strokeColor('#E5E7EB').stroke();

    const rows: Array<[string, string]> = [
      ['Received From', `${input.guestName} (${input.guestPhone}, ${input.guestEmail})`],
      ['Booking Reference', input.bookingCode],
      ['Amount Received', `${formatInrWhole(input.amountInr)} (${amountInIndianWords(input.amountInr)})`],
      ['Payment Mode', input.mode],
      ['UPI Transaction ID (UTR)', input.utr],
      ['Payment Screenshot Reference', input.screenshotRef],
      ['Status', 'Verified & Settled'],
    ];

    let y = 152;
    for (const [k, v] of rows) {
      doc.rect(40, y, pageW, 28).fillAndStroke('#FAFAFA', '#E5E7EB');
      doc
        .font('Helvetica-Bold')
        .fontSize(9)
        .fillColor('#1A1A1A')
        .text(k, 52, y + 9, { width: 175 });
      doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor('#374151')
        .text(v, 232, y + 9, { width: 310 });
      y += 32;
    }

    doc
      .fontSize(8)
      .fillColor('#6B7280')
      .text(
        'This is a computer generated payment receipt issued upon admin verification.',
        40,
        y + 30,
        { align: 'center', width: pageW }
      );
  });
}
