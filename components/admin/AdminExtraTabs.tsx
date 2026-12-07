'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowCounterClockwise,
  ArrowDown,
  ArrowUp,
  DownloadSimple,
  Printer,
  Trash,
} from '@phosphor-icons/react';
import { downloadCsv } from '@/lib/csvExport';
import {
  api,
  AdminReportRow,
  DemoInvoiceView,
  DemoReviewRecord,
  DemoRoomBlock,
  DemoRoomRecord,
  DemoSettingsRecord,
} from '@/src/lib/api';
import { formatInr, formatInrExact } from '@/src/utils/dateAndPrice';
import { PdfDownloadButton } from '@/components/PdfDownloadButton';

export type AdminRoomWithBlocks = DemoRoomRecord & { blocks: DemoRoomBlock[] };

export function AdminRoomsTab({
  rooms,
  reviews,
  onReload,
}: {
  rooms: AdminRoomWithBlocks[];
  reviews: DemoReviewRecord[];
  onReload: () => Promise<void>;
}) {
  const [editingRoom, setEditingRoom] = useState<AdminRoomWithBlocks | null>(rooms[0] || null);
  const [desc, setDesc] = useState(rooms[0]?.description || '');
  const [inventory, setInventory] = useState(rooms[0]?.inventory ?? 1);
  const [photoUrls, setPhotoUrls] = useState<string[]>(rooms[0]?.images || []);
  const [plans, setPlans] = useState(rooms[0]?.ratePlans || []);

  const [blockRoomId, setBlockRoomId] = useState(rooms[0]?.id || '');
  const [blockStart, setBlockStart] = useState('');
  const [blockEnd, setBlockEnd] = useState('');
  const [blockReason, setBlockReason] = useState('');

  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const selectRoom = (r: AdminRoomWithBlocks) => {
    setEditingRoom(r);
    setDesc(r.description);
    setInventory(r.inventory);
    setPhotoUrls([...r.images]);
    setPlans([...r.ratePlans]);
    setBlockRoomId(r.id);
    setMsg(null);
    setErr(null);
  };

  const movePhoto = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= photoUrls.length) return;
    const copy = [...photoUrls];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    setPhotoUrls(copy);
  };

  const handleSaveRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRoom) return;
    setSaving(true);
    setMsg(null);
    setErr(null);
    try {
      await api.admin.updateRoom(editingRoom.id, {
        description: desc,
        inventory: Number(inventory),
        images: photoUrls,
        ratePlans: plans.map((p) => ({
          id: p.id,
          weekdayPriceInr: p.weekdayPriceInr,
          weekendPriceInr: p.weekendPriceInr,
        })),
      });
      setMsg(`Saved changes to ${editingRoom.name}.`);
      await onReload();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Unable to save room.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!blockRoomId || !blockStart || !blockEnd) return;
    setSaving(true);
    setErr(null);
    setMsg(null);
    try {
      await api.admin.createRoomBlock({
        roomId: blockRoomId,
        startDate: blockStart,
        endDate: blockEnd,
        reason: blockReason || 'Maintenance / Owner block',
      });
      setBlockStart('');
      setBlockEnd('');
      setBlockReason('');
      setMsg('Blocked dates saved.');
      await onReload();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Unable to block dates.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {rooms.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => selectRoom(r)}
            className={`min-h-[40px] px-4 rounded-full text-xs sm:text-sm font-semibold border cursor-pointer ${
              editingRoom?.id === r.id
                ? 'bg-[#FFC83D] border-[#FFC83D] text-[#1A1A1A]'
                : 'bg-white border-[#D1D5DB] text-[#374151]'
            }`}
          >
            {r.name}
          </button>
        ))}
      </div>

      {msg && (
        <div className="rounded-xl bg-[#DCFCE7] border border-[#BBF7D0] p-3 text-xs font-semibold text-[#166534]">
          {msg}
        </div>
      )}
      {err && (
        <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3 text-xs font-semibold text-[#991B1B]">
          {err}
        </div>
      )}

      {editingRoom && (
        <form
          onSubmit={handleSaveRoom}
          className="rounded-[20px] border border-[#E5E7EB] bg-white p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[#1A1A1A]">Edit {editingRoom.name}</h2>
            <span className="text-xs text-[#6B7280]">Slug: {editingRoom.slug}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <label className="sm:col-span-3 block text-xs font-bold text-[#1A1A1A]">
              Description
              <textarea
                suppressHydrationWarning
                rows={3}
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#D1D5DB] p-3 text-sm font-normal"
              />
            </label>
            <label className="block text-xs font-bold text-[#1A1A1A]">
              Inventory (rooms available)
              <input
                suppressHydrationWarning
                type="number"
                min={0}
                max={50}
                value={inventory}
                onChange={(e) => setInventory(Number(e.target.value))}
                className="mt-1 w-full min-h-[44px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-normal"
              />
            </label>
          </div>

          {/* Photo order */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-[#1A1A1A]">Photo order (/public/images)</p>
            <div className="space-y-2">
              {photoUrls.map((url, idx) => (
                <div
                  key={`${url}-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] px-3 py-2 text-xs"
                >
                  <span className="font-mono truncate">
                    #{idx + 1} {url}
                  </span>
                  <div className="flex gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => movePhoto(idx, -1)}
                      aria-label="Move photo up"
                      className="w-8 h-8 rounded-lg border border-[#D1D5DB] bg-white inline-flex items-center justify-center cursor-pointer"
                    >
                      <ArrowUp weight="regular" className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => movePhoto(idx, 1)}
                      aria-label="Move photo down"
                      className="w-8 h-8 rounded-lg border border-[#D1D5DB] bg-white inline-flex items-center justify-center cursor-pointer"
                    >
                      <ArrowDown weight="regular" className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Rate plans */}
          <div className="space-y-3">
            <p className="text-xs font-bold text-[#1A1A1A]">Rate Plans</p>
            {plans.map((p, idx) => (
              <div
                key={p.id}
                className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
              >
                <div>
                  <p className="text-sm font-bold text-[#1A1A1A]">{p.name}</p>
                  <p className="text-[11px] text-[#6B7280]">{p.cancellationPolicy}</p>
                </div>
                <label className="block text-xs font-semibold">
                  Weekday INR
                  <input
                    suppressHydrationWarning
                    type="number"
                    min={1}
                    value={p.weekdayPriceInr}
                    onChange={(e) => {
                      const v = Number(e.target.value) || 0;
                      setPlans((prev) => prev.map((x, i) => (i === idx ? { ...x, weekdayPriceInr: v } : x)));
                    }}
                    className="mt-1 w-full min-h-[40px] rounded-lg border border-[#D1D5DB] bg-white px-2.5 text-sm"
                  />
                </label>
                <label className="block text-xs font-semibold">
                  Weekend INR
                  <input
                    suppressHydrationWarning
                    type="number"
                    min={1}
                    value={p.weekendPriceInr}
                    onChange={(e) => {
                      const v = Number(e.target.value) || 0;
                      setPlans((prev) => prev.map((x, i) => (i === idx ? { ...x, weekendPriceInr: v } : x)));
                    }}
                    className="mt-1 w-full min-h-[40px] rounded-lg border border-[#D1D5DB] bg-white px-2.5 text-sm"
                  />
                </label>
              </div>
            ))}
          </div>

          <button type="submit" disabled={saving} className="btn-primary-yellow px-6 py-2.5 text-sm cursor-pointer">
            {saving ? 'Saving...' : 'Save room & rates'}
          </button>
        </form>
      )}

      {/* Calendar Date Blocker */}
      <div className="rounded-[20px] border border-[#E5E7EB] bg-white p-5 sm:p-6 space-y-4">
        <h3 className="text-lg font-bold text-[#1A1A1A]">Block or Unblock Room Dates</h3>
        <form onSubmit={handleAddBlock} className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
          <label className="block text-xs font-semibold">
            Room
            <select
              suppressHydrationWarning
              value={blockRoomId}
              onChange={(e) => setBlockRoomId(e.target.value)}
              className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] bg-white px-2.5 text-xs sm:text-sm"
            >
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
          </label>
          <label className="block text-xs font-semibold">
            Start Date
            <input
              suppressHydrationWarning
              required
              type="date"
              value={blockStart}
              onChange={(e) => setBlockStart(e.target.value)}
              className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-2.5 text-xs sm:text-sm"
            />
          </label>
          <label className="block text-xs font-semibold">
            End Date
            <input
              suppressHydrationWarning
              required
              type="date"
              value={blockEnd}
              onChange={(e) => setBlockEnd(e.target.value)}
              className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-2.5 text-xs sm:text-sm"
            />
          </label>
          <label className="block text-xs font-semibold">
            Reason
            <input
              suppressHydrationWarning
              type="text"
              value={blockReason}
              onChange={(e) => setBlockReason(e.target.value)}
              placeholder="Maintenance"
              className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-2.5 text-xs sm:text-sm"
            />
          </label>
          <button type="submit" disabled={saving} className="btn-primary-yellow px-4 py-2.5 text-xs sm:text-sm cursor-pointer">
            Block dates
          </button>
        </form>

        <div className="space-y-2 pt-2">
          {rooms.flatMap((r) =>
            r.blocks.map((bl) => (
              <div key={bl.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E7EB] px-4 py-2.5 text-xs sm:text-sm">
                <span>
                  <strong>{r.name}:</strong> {bl.startDate} → {bl.endDate} ({bl.reason || 'Blocked'})
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    await api.admin.deleteRoomBlock(bl.id);
                    await onReload();
                  }}
                  className="btn-secondary-outline px-3 py-1 text-xs inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash weight="regular" className="w-3.5 h-3.5" /> Unblock
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Reviews Registry */}
      <div className="rounded-[20px] border border-[#E5E7EB] bg-white p-5 sm:p-6 space-y-3">
        <h3 className="text-base font-bold text-[#1A1A1A]">Property Reviews Registry</h3>
        {reviews.map((rev) => (
          <div key={rev.id} className="rounded-xl border border-[#E5E7EB] p-3 text-xs flex flex-wrap justify-between gap-2">
            <div>
              <span className="font-bold text-[#1A1A1A]">{rev.authorName}</span> ({rev.overallScore}/10) — {rev.comment}
            </div>
            {rev.isSample && (
              <span className="rounded-full bg-[#FFF8E1] border border-[#E6C79C] px-2.5 py-0.5 font-bold text-[#92400E] shrink-0">
                Sample Review
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminInvoicesTab({ invoices }: { invoices: DemoInvoiceView[] }) {
  const [search, setSearch] = useState('');
  const [monthFilter, setMonthFilter] = useState('');

  const filtered = invoices.filter((inv) => {
    if (monthFilter && !inv.issuedAt.startsWith(monthFilter)) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const hay = `${inv.invoiceNumber} ${inv.booking.bookingCode} ${inv.booking.guestName}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const handleExportCsv = () => {
    downloadCsv(
      `high-guesthouse-invoices-${monthFilter || 'all'}.csv`,
      ['Invoice No', 'Date', 'Booking ID', 'Guest Name', 'Guest GSTIN', 'Taxable INR', 'CGST INR', 'SGST INR', 'Grand Total INR'],
      filtered.map((i) => [
        i.invoiceNumber,
        i.issuedAt.slice(0, 10),
        i.booking.bookingCode,
        i.booking.guestName,
        i.booking.guestGstNumber || '',
        (i.taxablePaise / 100).toFixed(2),
        (i.cgstPaise / 100).toFixed(2),
        (i.sgstPaise / 100).toFixed(2),
        i.grandTotalInr,
      ])
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          <input
            suppressHydrationWarning
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search invoice, booking ID, guest..."
            className="min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-xs sm:text-sm bg-white flex-1 sm:w-64"
          />
          <input
            suppressHydrationWarning
            type="month"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            aria-label="Filter invoices by month"
            className="min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-xs sm:text-sm bg-white"
          />
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => window.print()} className="btn-secondary-outline px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer">
            <Printer weight="regular" className="w-4 h-4" /> Print list
          </button>
          <button type="button" onClick={handleExportCsv} className="btn-primary-yellow px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer">
            <DownloadSimple weight="regular" className="w-4 h-4" /> Export CSV
          </button>
        </div>
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block rounded-[20px] border border-[#E5E7EB] bg-white p-4 overflow-x-auto">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-[#E5E7EB] text-[#6B7280]">
              <th className="py-2 pr-3">Invoice No</th>
              <th className="py-2 pr-3">Date</th>
              <th className="py-2 pr-3">Guest &amp; Booking</th>
              <th className="py-2 pr-3">Taxable</th>
              <th className="py-2 pr-3">CGST + SGST</th>
              <th className="py-2 pr-3">Total</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F3F4F6]">
            {filtered.map((inv) => (
              <tr key={inv.id}>
                <td className="py-3 pr-3 font-mono font-bold text-[#1A1A1A]">{inv.invoiceNumber}</td>
                <td className="py-3 pr-3">{inv.issuedAt.slice(0, 10)}</td>
                <td className="py-3 pr-3">
                  <p className="font-semibold text-[#1A1A1A]">{inv.booking.guestName}</p>
                  <p className="text-xs text-[#6B7280]">{inv.booking.bookingCode}</p>
                </td>
                <td className="py-3 pr-3">{formatInrExact(inv.taxablePaise / 100)}</td>
                <td className="py-3 pr-3">{formatInrExact((inv.cgstPaise + inv.sgstPaise) / 100)}</td>
                <td className="py-3 pr-3 font-bold text-[#168A4A]">{formatInr(inv.grandTotalInr)}</td>
                <td className="py-3 flex flex-wrap gap-2 items-center">
                  <PdfDownloadButton kind="invoice" targetId={inv.id} label="PDF" />
                  <Link
                    href={`/invoices/print?type=invoice&id=${inv.id}`}
                    className="btn-secondary-outline px-2.5 py-1.5 text-xs inline-flex items-center gap-1"
                  >
                    <Printer weight="regular" className="w-3.5 h-3.5" /> Print
                  </Link>
                  {inv.booking.receipt && (
                    <PdfDownloadButton kind="receipt" targetId={inv.booking.receipt.id} label="Receipt" />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Cards */}
      <div className="md:hidden space-y-3">
        {filtered.map((inv) => (
          <article key={inv.id} className="rounded-[16px] border border-[#E5E7EB] bg-white p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-bold text-[#1A1A1A]">{inv.invoiceNumber}</span>
              <span className="text-xs font-bold text-[#168A4A]">{formatInr(inv.grandTotalInr)}</span>
            </div>
            <p className="text-sm font-semibold text-[#1A1A1A]">{inv.booking.guestName}</p>
            <p className="text-xs text-[#6B7280]">
              {inv.booking.bookingCode} • {inv.issuedAt.slice(0, 10)}
            </p>
            <p className="text-xs text-[#374151]">
              Taxable {formatInrExact(inv.taxablePaise / 100)} • GST {formatInrExact((inv.cgstPaise + inv.sgstPaise) / 100)}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <PdfDownloadButton kind="invoice" targetId={inv.id} label="Invoice PDF" />
              <Link
                href={`/invoices/print?type=invoice&id=${inv.id}`}
                className="btn-secondary-outline px-3 py-1.5 text-xs inline-flex items-center gap-1"
              >
                <Printer weight="regular" className="w-3.5 h-3.5" /> Print
              </Link>
              {inv.booking.receipt && (
                <PdfDownloadButton kind="receipt" targetId={inv.booking.receipt.id} label="Receipt" />
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function AdminReportsTab({ rows }: { rows: AdminReportRow[] }) {
  const handleCsv = () => {
    downloadCsv(
      'high-guesthouse-monthly-gst-report.csv',
      ['Month', 'Bookings', 'Taxable INR', 'CGST INR', 'SGST INR', 'GST Total INR', 'Grand Total INR'],
      rows.map((r) => [
        r.month,
        r.bookingsCount,
        r.taxableInr.toFixed(2),
        r.cgstInr.toFixed(2),
        r.sgstInr.toFixed(2),
        r.gstInr.toFixed(2),
        r.totalRevenueInr,
      ])
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-[#1A1A1A]">Monthly Bookings, Revenue &amp; GST</h2>
        <button type="button" onClick={handleCsv} className="btn-primary-yellow px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer">
          <DownloadSimple weight="regular" className="w-4 h-4" /> Export CSV
        </button>
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block rounded-[20px] border border-[#E5E7EB] bg-white p-4 overflow-x-auto">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-[#E5E7EB] text-[#6B7280]">
              <th className="py-2 pr-3">Month</th>
              <th className="py-2 pr-3">Invoices</th>
              <th className="py-2 pr-3">Taxable</th>
              <th className="py-2 pr-3">CGST</th>
              <th className="py-2 pr-3">SGST</th>
              <th className="py-2 pr-3">Total GST</th>
              <th className="py-2">Total Revenue</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F3F4F6]">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-6 text-center text-[#6B7280]">
                  No confirmed bookings yet for reporting.
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.month}>
                  <td className="py-3 pr-3 font-mono font-bold">{r.month}</td>
                  <td className="py-3 pr-3">{r.bookingsCount}</td>
                  <td className="py-3 pr-3">{formatInrExact(r.taxableInr)}</td>
                  <td className="py-3 pr-3">{formatInrExact(r.cgstInr)}</td>
                  <td className="py-3 pr-3">{formatInrExact(r.sgstInr)}</td>
                  <td className="py-3 pr-3">{formatInrExact(r.gstInr)}</td>
                  <td className="py-3 font-bold text-[#168A4A]">{formatInr(r.totalRevenueInr)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden space-y-3">
        {rows.length === 0 ? (
          <p className="rounded-[16px] border border-[#E5E7EB] bg-white p-6 text-center text-xs text-[#6B7280]">
            No confirmed bookings yet for reporting.
          </p>
        ) : (
          rows.map((r) => (
            <article key={r.month} className="rounded-[16px] border border-[#E5E7EB] bg-white p-4 space-y-1.5 text-xs">
              <div className="flex justify-between font-bold text-[#1A1A1A]">
                <span className="font-mono">{r.month}</span>
                <span className="text-[#168A4A]">{formatInr(r.totalRevenueInr)}</span>
              </div>
              <p className="text-[#6B7280]">{r.bookingsCount} issued GST invoices</p>
              <p className="text-[#374151]">
                Taxable {formatInrExact(r.taxableInr)} • GST {formatInrExact(r.gstInr)} (CGST {formatInrExact(r.cgstInr)} + SGST {formatInrExact(r.sgstInr)})
              </p>
            </article>
          ))
        )}
      </div>
    </div>
  );
}

export function AdminSettingsTab({
  initial,
  onSaved,
}: {
  initial: DemoSettingsRecord;
  onSaved: () => Promise<void>;
}) {
  const [form, setForm] = useState<DemoSettingsRecord>(initial);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    await api.admin.updateSettings(form);
    setMsg('Settings updated.');
    await onSaved();
    setSaving(false);
  };

  const handleResetDemo = async () => {
    if (
      !window.confirm(
        'Reset all demo data? This restores the 5 rooms, 6 demo customers, 12 demo bookings, screenshots, and GST invoices.'
      )
    ) {
      return;
    }
    setResetting(true);
    setMsg(null);
    await api.admin.resetDemoData();
    await onSaved();
    setResetting(false);
    setMsg('Demo data has been reset to defaults.');
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="rounded-[20px] border border-[#E5E7EB] bg-white p-5 sm:p-6 space-y-5">
        <h2 className="text-xl font-bold text-[#1A1A1A]">Property, UPI, GST &amp; Hold Settings</h2>
        {msg && <p className="rounded-xl bg-[#DCFCE7] border border-[#BBF7D0] p-3 text-xs font-semibold text-[#166534]">{msg}</p>}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-semibold">
          <label>
            Property Name
            <input suppressHydrationWarning type="text" value={form.propertyName} onChange={(e) => setForm({ ...form, propertyName: e.target.value })} className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-normal" />
          </label>
          <label>
            UPI ID (Demo placeholder: highland@upi)
            <input suppressHydrationWarning type="text" value={form.upiId} onChange={(e) => setForm({ ...form, upiId: e.target.value })} className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-mono font-normal" />
          </label>
          <label>
            GSTIN
            <input suppressHydrationWarning type="text" value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-mono font-normal" />
          </label>
          <label>
            Contact Email
            <input suppressHydrationWarning type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-normal" />
          </label>
          <label>
            Bookings Phone
            <input suppressHydrationWarning type="text" value={form.bookingsPhone} onChange={(e) => setForm({ ...form, bookingsPhone: e.target.value })} className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-normal" />
          </label>
          <label>
            Other Contact Phone
            <input suppressHydrationWarning type="text" value={form.otherPhone} onChange={(e) => setForm({ ...form, otherPhone: e.target.value })} className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-normal" />
          </label>
          <label className="sm:col-span-2">
            Property Address
            <input suppressHydrationWarning type="text" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-normal" />
          </label>
          <label>
            GST Slab Threshold INR (up to ₹7,500)
            <input suppressHydrationWarning type="number" value={form.gstLowSlabMaxInr} onChange={(e) => setForm({ ...form, gstLowSlabMaxInr: Number(e.target.value) })} className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-normal" />
          </label>
          <label>
            Low Slab GST % / High Slab GST %
            <div className="mt-1 flex gap-2">
              <input suppressHydrationWarning type="number" value={form.gstLowPct} onChange={(e) => setForm({ ...form, gstLowPct: Number(e.target.value) })} className="w-1/2 min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-normal" />
              <input suppressHydrationWarning type="number" value={form.gstHighPct} onChange={(e) => setForm({ ...form, gstHighPct: Number(e.target.value) })} className="w-1/2 min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-normal" />
            </div>
          </label>
          <label>
            Hold Minutes (default 30)
            <input suppressHydrationWarning type="number" value={form.holdMinutes} onChange={(e) => setForm({ ...form, holdMinutes: Number(e.target.value) })} className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-normal" />
          </label>
          <label>
            Weekend Deal % (0 hides deal badge)
            <input suppressHydrationWarning type="number" min={0} max={80} value={form.weekendDealPercent} onChange={(e) => setForm({ ...form, weekendDealPercent: Number(e.target.value) })} className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-normal" />
          </label>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
          <input
            suppressHydrationWarning
            type="checkbox"
            checked={form.showOriginalPrice}
            onChange={(e) => setForm({ ...form, showOriginalPrice: e.target.checked })}
            className="w-4 h-4 accent-[#FFC83D]"
          />
          <span>Show strikethrough original prices when set (default off)</span>
        </label>

        <div>
          <button type="submit" disabled={saving} className="btn-primary-yellow px-6 py-2.5 text-sm cursor-pointer">
            {saving ? 'Saving...' : 'Save all settings'}
          </button>
        </div>
      </form>

      {/* Demo Data Reset Section (Part 3) */}
      <div className="rounded-[20px] border border-[#E6C79C] bg-[#FFF8E1] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-base font-bold text-[#1A1A1A]">Reset Demo Data</h3>
          <p className="text-xs text-[#374151]">
            Restores the 5 room types, 6 demo customers, 12 bookings across all statuses, mock payment screenshots, and invoices in browser storage.
          </p>
        </div>
        <button
          type="button"
          disabled={resetting}
          onClick={handleResetDemo}
          className="btn-secondary-outline bg-white px-5 py-2.5 text-xs sm:text-sm font-bold inline-flex items-center gap-2 shrink-0 cursor-pointer"
        >
          <ArrowCounterClockwise weight="regular" className="w-4 h-4" />
          {resetting ? 'Resetting...' : 'Reset demo data'}
        </button>
      </div>
    </div>
  );
}
