import React from 'react';

const CHIP_MAP: Record<string, { label: string; cls: string }> = {
  PENDING_PAYMENT: { label: 'Pending payment', cls: 'bg-[#FFF8E1] text-[#92400E] border-[#FDE68A]' },
  PAYMENT_SUBMITTED: { label: 'Payment under review', cls: 'bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]' },
  CONFIRMED: { label: 'Confirmed', cls: 'bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]' },
  PAYMENT_REJECTED: { label: 'Payment rejected', cls: 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]' },
  CANCELLED: { label: 'Cancelled', cls: 'bg-[#F3F4F6] text-[#4B5563] border-[#E5E7EB]' },
  EXPIRED: { label: 'Expired', cls: 'bg-[#F3F4F6] text-[#6B7280] border-[#E5E7EB]' },
  CHECKED_IN: { label: 'Checked in', cls: 'bg-[#DCFCE7] text-[#168A4A] border-[#86EFAC]' },
  COMPLETED: { label: 'Completed', cls: 'bg-[#E5E7EB] text-[#1A1A1A] border-[#D1D5DB]' },
};

export function StatusChip({ status }: { status: string }) {
  const cfg = CHIP_MAP[status] || { label: status, cls: 'bg-[#F3F4F6] text-[#374151] border-[#E5E7EB]' };
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${cfg.cls}`}>
      {cfg.label}
    </span>
  );
}
