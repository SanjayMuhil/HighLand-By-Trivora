'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { DownloadSimple } from '@phosphor-icons/react';
import { api } from '@/src/lib/api';
import { SITE_CONFIG } from '@/src/config';

interface PdfButtonProps {
  kind: 'invoice' | 'receipt';
  targetId: string;
  label: string;
  className?: string;
}

function PdfDownloadInner({ kind, targetId, label, className = '' }: PdfButtonProps) {
  const [busy, setBusy] = useState(false);

  const handleClick = async () => {
    setBusy(true);
    try {
      const settings = await api.site.getPublicSettings();
      if (kind === 'invoice') {
        const inv = await api.invoices.getInvoiceDetail(targetId);
        if (!inv) return;
        const { downloadGstInvoicePdf } = await import('@/src/lib/pdf/invoicePdf');
        await downloadGstInvoicePdf(inv, settings);
      } else {
        const res = await api.invoices.getReceiptDetail(targetId);
        if (!res) return;
        const { downloadPaymentReceiptPdf } = await import('@/src/lib/pdf/invoicePdf');
        await downloadPaymentReceiptPdf(res);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      className={
        className ||
        'btn-secondary-outline px-3 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60'
      }
      aria-label={`${label} for ${SITE_CONFIG.propertyName}`}
    >
      <DownloadSimple weight="regular" className="w-3.5 h-3.5" />
      {busy ? 'Generating PDF...' : label}
    </button>
  );
}

export const PdfDownloadButton = dynamic(() => Promise.resolve(PdfDownloadInner), {
  ssr: false,
  loading: () => (
    <span className="btn-secondary-outline px-3 py-2 text-xs inline-flex items-center gap-1.5 opacity-60">
      <DownloadSimple weight="regular" className="w-3.5 h-3.5" />
      PDF
    </span>
  ),
});
