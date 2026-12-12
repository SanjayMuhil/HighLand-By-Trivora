'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowCounterClockwise,
  ArrowDown,
  ArrowUp,
  CaretLeft,
  CaretRight,
  DownloadSimple,
  ImageSquare,
  Printer,
  ShieldCheck,
  Star,
  Trash,
  UploadSimple,
  UserPlus,
} from '@phosphor-icons/react';
import { downloadCsv } from '@/lib/csvExport';
import { AccountStatus, UserRole } from '@/lib/types';
import {
  api,
  AdminReportRow,
  DemoAuditLogRecord,
  DemoCustomerRecord,
  DemoInvoiceView,
  DemoReviewRecord,
  DemoRoomAmenities,
  DemoRoomBlock,
  DemoRoomRecord,
  DemoSettingsRecord,
} from '@/src/lib/api';
import {
  PERMISSION_DEFINITIONS,
  PermissionKey,
  roleDisplayLabel,
  RolePermissionMatrix,
} from '@/src/lib/permissions';
import { formatInr, formatInrExact } from '@/src/utils/dateAndPrice';
import { Button } from '@/components/Button';
import { PdfDownloadButton } from '@/components/PdfDownloadButton';
import { ReviewCard } from '@/components/ReviewCard';

export type AdminRoomWithBlocks = DemoRoomRecord & { blocks: DemoRoomBlock[] };

const DEFAULT_AMENITIES: DemoRoomAmenities = {
  wifi: true,
  ac: true,
  parking: true,
  restaurant: true,
  breakfast: true,
  airportTransfer: true,
  disabledAccess: true,
};

function RoomThumb({ src, alt }: { src: string; alt: string }) {
  const [url, setUrl] = useState<string>(src.startsWith('/') ? src : '');
  useEffect(() => {
    if (!src.startsWith('media:')) return;
    let active = true;
    api.payments.getProofUrl(src).then((resolved) => {
      if (active && resolved) setUrl(resolved);
    });
    return () => {
      active = false;
    };
  }, [src]);

  if (!url) {
    return (
      <div className="w-12 h-10 rounded-lg bg-[#F3F4F6] flex items-center justify-center text-[#9CA3AF] shrink-0">
        <ImageSquare weight="regular" className="w-4 h-4" />
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt={alt} className="w-12 h-10 rounded-lg object-cover border border-[#E5E7EB] shrink-0" />
  );
}

export function AdminRoomsTab({
  rooms,
  onReload,
}: {
  rooms: AdminRoomWithBlocks[];
  onReload: () => Promise<void>;
}) {
  const [editingRoom, setEditingRoom] = useState<AdminRoomWithBlocks | null>(rooms[0] || null);
  const [roomNumber, setRoomNumber] = useState(rooms[0]?.roomNumber || '101');
  const [name, setName] = useState(rooms[0]?.name || '');
  const [sizeMetricLabel, setSizeMetricLabel] = useState(rooms[0]?.sizeMetricLabel || '12 m²');
  const [maxSleeps, setMaxSleeps] = useState(rooms[0]?.maxSleeps ?? 2);
  const [bathroomCount, setBathroomCount] = useState(rooms[0]?.bathroomCount ?? 1);
  const [bedType, setBedType] = useState(rooms[0]?.bedType || 'King Bed');
  const [desc, setDesc] = useState(rooms[0]?.description || '');
  const [inventory, setInventory] = useState(rooms[0]?.inventory ?? 1);
  const [showOnWebsite, setShowOnWebsite] = useState(rooms[0]?.showOnWebsite ?? true);
  const [amenities, setAmenities] = useState<DemoRoomAmenities>(
    rooms[0]?.amenities || { ...DEFAULT_AMENITIES }
  );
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
    setRoomNumber(r.roomNumber || '101');
    setName(r.name);
    setSizeMetricLabel(r.sizeMetricLabel);
    setMaxSleeps(r.maxSleeps);
    setBathroomCount(r.bathroomCount || 1);
    setBedType(r.bedType);
    setDesc(r.description);
    setInventory(r.inventory);
    setShowOnWebsite(r.showOnWebsite ?? true);
    setAmenities(r.amenities || { ...DEFAULT_AMENITIES });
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

  const setAsCover = (idx: number) => {
    if (idx === 0) return;
    const copy = [...photoUrls];
    const [item] = copy.splice(idx, 1);
    copy.unshift(item);
    setPhotoUrls(copy);
  };

  const removePhoto = (idx: number) => {
    if (photoUrls.length <= 1) {
      setErr('Keep at least one room photo.');
      return;
    }
    setPhotoUrls((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleUploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setSaving(true);
    setErr(null);
    try {
      const added: string[] = [];
      for (const file of files.slice(0, 4)) {
        const res = await api.admin.uploadRoomPhoto(file);
        added.push(res.mediaRef);
      }
      setPhotoUrls((prev) => [...prev, ...added]);
      setMsg(`Uploaded ${added.length} compressed room photo(s) (click Save room & rates to publish).`);
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Unable to upload photo.');
    } finally {
      setSaving(false);
      e.target.value = '';
    }
  };

  const handleSaveRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRoom) return;
    setSaving(true);
    setMsg(null);
    setErr(null);
    try {
      await api.admin.updateRoom(editingRoom.id, {
        roomNumber: roomNumber.trim(),
        name: name.trim(),
        sizeMetricLabel: sizeMetricLabel.trim(),
        sizeLabel: `${sizeMetricLabel.trim()} / ${editingRoom.sizeSqFtLabel}`,
        maxSleeps: Number(maxSleeps),
        bathroomCount: Number(bathroomCount),
        bedType: bedType.trim(),
        description: desc,
        inventory: Number(inventory),
        showOnWebsite,
        amenities,
        images: photoUrls,
        ratePlans: plans.map((p) => ({
          id: p.id,
          weekdayPriceInr: p.weekdayPriceInr,
          weekendPriceInr: p.weekendPriceInr,
        })),
      });
      setMsg(`Saved changes to Room #${roomNumber} (${name}). Live across Home & Property page.`);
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

  const AMENITY_CHECKBOXES: Array<{ key: keyof DemoRoomAmenities; label: string }> = [
    { key: 'wifi', label: 'Free Wi-Fi' },
    { key: 'ac', label: 'Air conditioning' },
    { key: 'parking', label: 'On-site parking' },
    { key: 'restaurant', label: 'Restaurant' },
    { key: 'breakfast', label: 'Breakfast available' },
    { key: 'airportTransfer', label: 'Airport transfer' },
    { key: 'disabledAccess', label: 'Disabled guest facilities' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {rooms.map((r) => (
          <Button
            key={r.id}
            size="sm"
            variant={editingRoom?.id === r.id ? 'primary' : 'secondary'}
            onClick={() => selectRoom(r)}
          >
            #{r.roomNumber} {r.name}
          </Button>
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
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3F4F6] pb-3">
            <div>
              <h2 className="text-lg font-bold text-[#1A1A1A]">
                Edit #{roomNumber} — {name}
              </h2>
              <p className="text-xs text-[#6B7280]">Slug: {editingRoom.slug}</p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-bold text-[#1A1A1A] bg-[#FAFAFA] border border-[#E5E7EB] rounded-full px-3.5 py-2 cursor-pointer">
              <input
                suppressHydrationWarning
                type="checkbox"
                checked={showOnWebsite}
                onChange={(e) => setShowOnWebsite(e.target.checked)}
                className="w-4 h-4 accent-[#FFC83D]"
              />
              Show on website
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs font-bold text-[#1A1A1A]">
            <label>
              Room #
              <input
                suppressHydrationWarning
                required
                type="text"
                value={roomNumber}
                onChange={(e) => setRoomNumber(e.target.value)}
                className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-normal"
              />
            </label>
            <label className="sm:col-span-2">
              Room Name
              <input
                suppressHydrationWarning
                required
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-normal"
              />
            </label>
            <label>
              Size (m²)
              <input
                suppressHydrationWarning
                type="text"
                value={sizeMetricLabel}
                onChange={(e) => setSizeMetricLabel(e.target.value)}
                className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-normal"
              />
            </label>
            <label>
              Max Adults
              <input
                suppressHydrationWarning
                type="number"
                min={1}
                max={10}
                value={maxSleeps}
                onChange={(e) => setMaxSleeps(Number(e.target.value))}
                className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-normal"
              />
            </label>
            <label>
              Inventory
              <input
                suppressHydrationWarning
                type="number"
                min={0}
                max={50}
                value={inventory}
                onChange={(e) => setInventory(Number(e.target.value))}
                className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-normal"
              />
            </label>
            <label className="sm:col-span-2">
              Bed Type
              <input
                suppressHydrationWarning
                type="text"
                value={bedType}
                onChange={(e) => setBedType(e.target.value)}
                className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-normal"
              />
            </label>
            <label>
              Bathrooms
              <input
                suppressHydrationWarning
                type="number"
                min={1}
                max={5}
                value={bathroomCount}
                onChange={(e) => setBathroomCount(Number(e.target.value))}
                className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-normal"
              />
            </label>
            <label className="sm:col-span-3">
              Description
              <textarea
                suppressHydrationWarning
                rows={2}
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#D1D5DB] p-2.5 text-sm font-normal"
              />
            </label>
          </div>

          {/* 7 Amenity checkboxes */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-[#1A1A1A]">Room Amenities</p>
            <div className="flex flex-wrap gap-2.5">
              {AMENITY_CHECKBOXES.map((am) => (
                <label
                  key={am.key}
                  className="inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-[#FAFAFA] px-3.5 py-2 text-xs font-medium text-[#1A1A1A] cursor-pointer"
                >
                  <input
                    suppressHydrationWarning
                    type="checkbox"
                    checked={amenities[am.key]}
                    onChange={(e) => setAmenities((prev) => ({ ...prev, [am.key]: e.target.checked }))}
                    className="w-4 h-4 accent-[#FFC83D]"
                  />
                  {am.label}
                </label>
              ))}
            </div>
          </div>

          {/* Room Photos: Upload <=1600px JPEG, Reorder, Cover, Delete */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#1A1A1A]">
                Room Photos ({photoUrls.length} total — #1 is Cover)
              </p>
              <label className="inline-flex items-center gap-2 rounded-full border border-[#D1D5DB] bg-white px-4 min-h-[40px] text-xs font-bold text-[#1A1A1A] hover:bg-[#F9FAFB] cursor-pointer">
                <UploadSimple weight="regular" className="w-4 h-4" />
                Upload photo (JPEG ≤1600px)
                <input
                  suppressHydrationWarning
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  onChange={handleUploadPhoto}
                  className="sr-only"
                />
              </label>
            </div>
            <div className="space-y-2">
              {photoUrls.map((url, idx) => (
                <div
                  key={`${url}-${idx}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <RoomThumb src={url} alt={`${name} photo ${idx + 1}`} />
                    <div className="min-w-0">
                      <span className="font-bold text-[#1A1A1A] mr-2">
                        #{idx + 1} {idx === 0 ? '(Cover)' : ''}
                      </span>
                      <span className="font-mono text-[#6B7280] truncate block max-w-[200px] sm:max-w-xs">
                        {url.startsWith('media:') ? 'Uploaded browser image (IndexedDB)' : url}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => setAsCover(idx)}
                        className="px-2.5 h-8 rounded-lg border border-[#D1D5DB] bg-white text-[11px] font-semibold hover:bg-[#FFF8E1] cursor-pointer"
                      >
                        Set cover
                      </button>
                    )}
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
                    <button
                      type="button"
                      onClick={() => removePhoto(idx)}
                      aria-label="Delete photo"
                      className="w-8 h-8 rounded-lg border border-[#FECACA] bg-white text-[#DC2626] inline-flex items-center justify-center cursor-pointer"
                    >
                      <Trash weight="regular" className="w-3.5 h-3.5" />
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

          <Button type="submit" loading={saving}>
            {saving ? 'Saving...' : 'Save room & rates'}
          </Button>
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
                <option key={r.id} value={r.id}>
                  #{r.roomNumber} {r.name}
                </option>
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
          <Button type="submit" loading={saving} size="sm">
            Block dates
          </Button>
        </form>

        <div className="space-y-2 pt-2">
          {rooms.flatMap((r) =>
            r.blocks.map((bl) => (
              <div
                key={bl.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E7EB] px-4 py-2.5 text-xs sm:text-sm"
              >
                <span>
                  <strong>
                    #{r.roomNumber} {r.name}:
                  </strong>{' '}
                  {bl.startDate} → {bl.endDate} ({bl.reason || 'Blocked'})
                </span>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={async () => {
                    await api.admin.deleteRoomBlock(bl.id);
                    await onReload();
                  }}
                >
                  <Trash weight="regular" className="w-3.5 h-3.5" /> Unblock
                </Button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminReviewsTab({
  reviews,
  onReload,
}: {
  reviews: DemoReviewRecord[];
  onReload: () => Promise<void>;
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#1A1A1A] flex items-center gap-2">
            <Star weight="regular" className="w-5 h-5 text-[#FFC83D]" />
            Guest Reviews Moderation ({reviews.length})
          </h2>
          <p className="text-xs text-[#6B7280]">
            Hide or delete reviews. Visible reviews automatically update Home, Property page, and Feedback.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {reviews.map((rev) => (
          <ReviewCard
            key={rev.id}
            review={rev}
            isAdmin
            canDelete
            onToggleHidden={async (target) => {
              await api.admin.toggleReviewVisibility(target.id, !target.hidden);
              await onReload();
            }}
            onDelete={async (target) => {
              if (!window.confirm('Permanently delete this review?')) return;
              await api.admin.deleteReview(target.id);
              await onReload();
            }}
          />
        ))}
      </div>
    </div>
  );
}

export function AdminInvoicesTab({ invoices }: { invoices: DemoInvoiceView[] }) {
  const [search, setSearch] = useState('');
  const [monthFilter, setMonthFilter] = useState('');
  const [pageSize, setPageSize] = useState<10 | 20>(10);
  const [page, setPage] = useState(1);

  const filtered = invoices.filter((inv) => {
    if (monthFilter && !inv.issuedAt.startsWith(monthFilter)) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const hay = `${inv.invoiceNumber} ${inv.booking.bookingCode} ${inv.booking.guestName}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handleExportCsv = () => {
    downloadCsv(
      `highland-invoices-${monthFilter || 'all'}.csv`,
      ['Invoice No', 'Date', 'Room #', 'Booking ID', 'Guest Name', 'Guest GSTIN', 'Taxable INR', 'CGST INR', 'SGST INR', 'Grand Total INR'],
      filtered.map((i) => [
        i.invoiceNumber,
        i.issuedAt.slice(0, 10),
        i.booking.room.roomNumber || i.booking.assignedRoomNumber || '101',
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
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search invoice, booking ID, guest..."
            className="min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-xs sm:text-sm bg-white flex-1 sm:w-64"
          />
          <input
            suppressHydrationWarning
            type="month"
            value={monthFilter}
            onChange={(e) => {
              setMonthFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter invoices by month"
            className="min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-xs sm:text-sm bg-white"
          />
          <select
            suppressHydrationWarning
            aria-label="Invoices per page"
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value) as 10 | 20);
              setPage(1);
            }}
            className="min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-xs sm:text-sm bg-white"
          >
            <option value={10}>10 / page</option>
            <option value={20}>20 / page</option>
          </select>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => window.print()}>
            <Printer weight="regular" className="w-4 h-4" /> Print list
          </Button>
          <Button variant="primary" size="sm" onClick={handleExportCsv}>
            <DownloadSimple weight="regular" className="w-4 h-4" /> Export CSV
          </Button>
        </div>
      </div>

      {/* Desktop Contained Table */}
      <div className="hidden md:block rounded-[20px] border border-[#E5E7EB] bg-white p-4 overflow-x-auto max-h-[600px] overflow-y-auto">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="sticky top-0 bg-white z-10">
            <tr className="border-b border-[#E5E7EB] text-[#6B7280]">
              <th className="py-2 pr-3">Invoice No</th>
              <th className="py-2 pr-3">Date</th>
              <th className="py-2 pr-3">Room</th>
              <th className="py-2 pr-3">Guest &amp; Booking</th>
              <th className="py-2 pr-3">Taxable</th>
              <th className="py-2 pr-3">CGST + SGST</th>
              <th className="py-2 pr-3">Total</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F3F4F6]">
            {pageItems.map((inv) => (
              <tr key={inv.id}>
                <td className="py-3 pr-3 font-mono font-bold text-[#1A1A1A]">{inv.invoiceNumber}</td>
                <td className="py-3 pr-3">{inv.issuedAt.slice(0, 10)}</td>
                <td className="py-3 pr-3 font-semibold">
                  #{inv.booking.room.roomNumber || inv.booking.assignedRoomNumber || '101'}
                </td>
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
        {pageItems.map((inv) => (
          <article key={inv.id} className="rounded-[16px] border border-[#E5E7EB] bg-white p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-bold text-[#1A1A1A]">{inv.invoiceNumber}</span>
              <span className="text-xs font-bold text-[#168A4A]">{formatInr(inv.grandTotalInr)}</span>
            </div>
            <p className="text-sm font-semibold text-[#1A1A1A]">
              {inv.booking.guestName} (Room #{inv.booking.room.roomNumber || '101'})
            </p>
            <p className="text-xs text-[#6B7280]">
              {inv.booking.bookingCode} • {inv.issuedAt.slice(0, 10)}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <PdfDownloadButton kind="invoice" targetId={inv.id} label="Invoice PDF" />
              <Link
                href={`/invoices/print?type=invoice&id=${inv.id}`}
                className="btn-secondary-outline px-3 py-1.5 text-xs inline-flex items-center gap-1"
              >
                <Printer weight="regular" className="w-3.5 h-3.5" /> Print
              </Link>
            </div>
          </article>
        ))}
      </div>

      {/* Pagination Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <p className="text-xs text-[#6B7280]">
          Showing {(currentPage - 1) * pageSize + (pageItems.length > 0 ? 1 : 0)}–
          {(currentPage - 1) * pageSize + pageItems.length} of {filtered.length} invoices
        </p>

        <div className="flex items-center gap-1.5">
          <Button
            variant="secondary"
            size="sm"
            disabled={currentPage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <CaretLeft weight="regular" className="w-3.5 h-3.5" /> Prev
          </Button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((pg) => (
            <button
              key={pg}
              type="button"
              onClick={() => setPage(pg)}
              className={`min-w-[40px] h-10 rounded-full text-xs font-bold cursor-pointer border ${
                pg === currentPage
                  ? 'bg-[#FFC83D] border-[#FFC83D] text-[#1A1A1A]'
                  : 'bg-white border-[#D1D5DB] text-[#374151]'
              }`}
            >
              {pg}
            </button>
          ))}
          <Button
            variant="secondary"
            size="sm"
            disabled={currentPage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next <CaretRight weight="regular" className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}

export function AdminReportsTab({ rows }: { rows: AdminReportRow[] }) {
  const handleCsv = () => {
    downloadCsv(
      'highland-monthly-gst-report.csv',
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
        <Button variant="primary" size="sm" onClick={handleCsv}>
          <DownloadSimple weight="regular" className="w-4 h-4" /> Export CSV
        </Button>
      </div>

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

      <div className="md:hidden space-y-3">
        {rows.map((r) => (
          <article key={r.month} className="rounded-[16px] border border-[#E5E7EB] bg-white p-4 space-y-1.5 text-xs">
            <div className="flex justify-between font-bold text-[#1A1A1A]">
              <span className="font-mono">{r.month}</span>
              <span className="text-[#168A4A]">{formatInr(r.totalRevenueInr)}</span>
            </div>
            <p className="text-[#6B7280]">{r.bookingsCount} issued GST invoices</p>
            <p className="text-[#374151]">
              Taxable {formatInrExact(r.taxableInr)} • GST {formatInrExact(r.gstInr)}
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}

export function AdminSettingsTab({
  initial,
  isSuperAdmin,
  accounts,
  auditLogs,
  onSaved,
}: {
  initial: DemoSettingsRecord;
  isSuperAdmin: boolean;
  accounts: DemoCustomerRecord[];
  auditLogs: DemoAuditLogRecord[];
  onSaved: () => Promise<void>;
}) {
  const [form, setForm] = useState<DemoSettingsRecord>(initial);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // Create staff / user form (Super Admin)
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('HOSPITALITY');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    setErr(null);
    try {
      await api.admin.updateSettings(form);
      setMsg('Settings updated.');
      await onSaved();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleMatrix = async (role: UserRole, perm: PermissionKey) => {
    if (!isSuperAdmin || role === 'SUPER_ADMIN') return;
    const matrix: RolePermissionMatrix = { ...form.rolePermissions };
    const current = matrix[role] || [];
    matrix[role] = current.includes(perm)
      ? current.filter((p) => p !== perm)
      : [...current, perm];
    setForm((prev) => ({ ...prev, rolePermissions: matrix }));
    await api.admin.updateSettings({ rolePermissions: matrix });
    await onSaved();
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErr(null);
    setMsg(null);
    try {
      await api.admin.createStaffOrUserAccount({
        name: newName,
        email: newEmail,
        phone: newPhone,
        role: newRole,
      });
      setNewName('');
      setNewEmail('');
      setNewPhone('');
      setMsg('Account created.');
      await onSaved();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Could not create account.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDemo = async () => {
    if (
      !window.confirm(
        'Reset all demo data? This restores Rooms 101–105, 6 demo customers, 4 staff accounts, bookings, screenshots, reviews, parking, and GST invoices.'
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

  const rolesList: UserRole[] = ['SUPER_ADMIN', 'ADMIN', 'HOSPITALITY', 'SECURITY', 'CUSTOMER'];

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="rounded-[20px] border border-[#E5E7EB] bg-white p-5 sm:p-6 space-y-5">
        <h2 className="text-xl font-bold text-[#1A1A1A]">Property, Check-Out, Alarm, Parking &amp; GST Settings</h2>
        {msg && <p className="rounded-xl bg-[#DCFCE7] border border-[#BBF7D0] p-3 text-xs font-semibold text-[#166534]">{msg}</p>}
        {err && <p className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3 text-xs font-semibold text-[#991B1B]">{err}</p>}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs font-semibold">
          <label>
            Property Name
            <input suppressHydrationWarning type="text" value={form.propertyName} onChange={(e) => setForm({ ...form, propertyName: e.target.value })} className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-normal" />
          </label>
          <label>
            UPI ID (Demo: highland@upi)
            <input suppressHydrationWarning type="text" value={form.upiId} onChange={(e) => setForm({ ...form, upiId: e.target.value })} className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-mono font-normal" />
          </label>
          <label>
            GSTIN
            <input suppressHydrationWarning type="text" value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-mono font-normal" />
          </label>
          <label>
            Standard Check-Out Hour (IST 24h)
            <input suppressHydrationWarning type="time" value={form.checkOutHour || '11:00'} onChange={(e) => setForm({ ...form, checkOutHour: e.target.value })} className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-normal" />
          </label>
          <label>
            Alarm Snooze Duration (minutes)
            <input suppressHydrationWarning type="number" min={1} max={60} value={form.alarmSnoozeMinutes ?? 10} onChange={(e) => setForm({ ...form, alarmSnoozeMinutes: Number(e.target.value) })} className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-normal" />
          </label>
          <label>
            Parking Slots Count (Security Board)
            <input suppressHydrationWarning type="number" min={1} max={40} value={form.parkingSlotsCount ?? 10} onChange={(e) => setForm({ ...form, parkingSlotsCount: Number(e.target.value) })} className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-normal" />
          </label>
          <label>
            Bookings Phone
            <input suppressHydrationWarning type="text" value={form.bookingsPhone} onChange={(e) => setForm({ ...form, bookingsPhone: e.target.value })} className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-normal" />
          </label>
          <label>
            Contact Email
            <input suppressHydrationWarning type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-normal" />
          </label>
          <label>
            Weekend Deal % (0 hides deal badge)
            <input suppressHydrationWarning type="number" min={0} max={80} value={form.weekendDealPercent} onChange={(e) => setForm({ ...form, weekendDealPercent: Number(e.target.value) })} className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-normal" />
          </label>
          <label className="sm:col-span-2">
            Property Address
            <input suppressHydrationWarning type="text" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-normal" />
          </label>
          <label>
            Low / High Slab GST % (₹{form.gstLowSlabMaxInr})
            <div className="mt-1 flex gap-2">
              <input suppressHydrationWarning type="number" value={form.gstLowPct} onChange={(e) => setForm({ ...form, gstLowPct: Number(e.target.value) })} className="w-1/2 min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-normal" />
              <input suppressHydrationWarning type="number" value={form.gstHighPct} onChange={(e) => setForm({ ...form, gstHighPct: Number(e.target.value) })} className="w-1/2 min-h-[42px] rounded-xl border border-[#D1D5DB] px-3 text-sm font-normal" />
            </div>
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
          <Button type="submit" loading={saving}>
            {saving ? 'Saving...' : 'Save all settings'}
          </Button>
        </div>
      </form>

      {/* SUPER ADMIN ONLY: Users & Roles + Permission Matrix + Audit Log + Reset Demo */}
      {isSuperAdmin && (
        <>
          <div className="rounded-[20px] border border-[#E5E7EB] bg-white p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2">
              <ShieldCheck weight="regular" className="w-5 h-5 text-[#168A4A]" />
              <h3 className="text-lg font-bold text-[#1A1A1A]">Users &amp; Roles (Super Admin)</h3>
            </div>

            <form onSubmit={handleCreateAccount} className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end bg-[#FAFAFA] border border-[#E5E7EB] rounded-2xl p-4">
              <label className="text-xs font-semibold">
                Name
                <input suppressHydrationWarning required type="text" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Staff Name" className="mt-1 w-full min-h-[40px] rounded-xl border border-[#D1D5DB] bg-white px-3 text-sm font-normal" />
              </label>
              <label className="text-xs font-semibold">
                Email
                <input suppressHydrationWarning required type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="staff@highland.com" className="mt-1 w-full min-h-[40px] rounded-xl border border-[#D1D5DB] bg-white px-3 text-sm font-normal" />
              </label>
              <label className="text-xs font-semibold">
                Phone
                <input suppressHydrationWarning type="tel" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} placeholder="9845000000" className="mt-1 w-full min-h-[40px] rounded-xl border border-[#D1D5DB] bg-white px-3 text-sm font-normal" />
              </label>
              <label className="text-xs font-semibold">
                Role
                <select suppressHydrationWarning value={newRole} onChange={(e) => setNewRole(e.target.value as UserRole)} className="mt-1 w-full min-h-[40px] rounded-xl border border-[#D1D5DB] bg-white px-2.5 text-sm font-normal">
                  {rolesList.map((r) => (
                    <option key={r} value={r}>{roleDisplayLabel(r)}</option>
                  ))}
                </select>
              </label>
              <Button type="submit" size="sm" loading={saving}>
                <UserPlus weight="regular" className="w-4 h-4" /> Add account
              </Button>
            </form>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#E5E7EB] text-[#6B7280]">
                    <th className="py-2 pr-3">Name</th>
                    <th className="py-2 pr-3">Email</th>
                    <th className="py-2 pr-3">Role</th>
                    <th className="py-2 pr-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3F4F6]">
                  {accounts.map((acc) => (
                    <tr key={acc.id}>
                      <td className="py-2.5 pr-3 font-semibold text-[#1A1A1A]">{acc.name}</td>
                      <td className="py-2.5 pr-3 font-mono text-xs">{acc.email}</td>
                      <td className="py-2.5 pr-3">
                        <select
                          suppressHydrationWarning
                          value={acc.role}
                          aria-label={`Role for ${acc.email}`}
                          onChange={async (e) => {
                            await api.admin.updateAccountRoleOrStatus(acc.id, {
                              role: e.target.value as UserRole,
                            });
                            await onSaved();
                          }}
                          className="min-h-[36px] rounded-lg border border-[#D1D5DB] bg-white px-2 text-xs"
                        >
                          {rolesList.map((r) => (
                            <option key={r} value={r}>{roleDisplayLabel(r)}</option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2.5 pr-3">
                        <select
                          suppressHydrationWarning
                          value={acc.status || 'ACTIVE'}
                          aria-label={`Status for ${acc.email}`}
                          onChange={async (e) => {
                            await api.admin.updateAccountRoleOrStatus(acc.id, {
                              status: e.target.value as AccountStatus,
                            });
                            await onSaved();
                          }}
                          className="min-h-[36px] rounded-lg border border-[#D1D5DB] bg-white px-2 text-xs"
                        >
                          <option value="ACTIVE">ACTIVE</option>
                          <option value="INACTIVE">INACTIVE</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Editable Permission Matrix */}
          <div className="rounded-[20px] border border-[#E5E7EB] bg-white p-5 sm:p-6 space-y-4">
            <h3 className="text-lg font-bold text-[#1A1A1A]">Role Permission Matrix</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E5E7EB] text-[#6B7280]">
                    <th className="py-2 pr-4">Permission</th>
                    {rolesList.map((r) => (
                      <th key={r} className="py-2 px-2 text-center">{roleDisplayLabel(r)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3F4F6]">
                  {PERMISSION_DEFINITIONS.map((def) => (
                    <tr key={def.key}>
                      <td className="py-2.5 pr-4">
                        <p className="font-semibold text-[#1A1A1A]">{def.label}</p>
                        <p className="text-[11px] text-[#6B7280]">{def.description}</p>
                      </td>
                      {rolesList.map((role) => {
                        const checked =
                          role === 'SUPER_ADMIN' ||
                          (form.rolePermissions?.[role] || []).includes(def.key);
                        return (
                          <td key={role} className="py-2.5 px-2 text-center">
                            <input
                              suppressHydrationWarning
                              type="checkbox"
                              disabled={role === 'SUPER_ADMIN'}
                              checked={checked}
                              onChange={() => handleToggleMatrix(role, def.key)}
                              aria-label={`${roleDisplayLabel(role)} — ${def.label}`}
                              className="w-4 h-4 accent-[#FFC83D] cursor-pointer disabled:opacity-50"
                            />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Audit Log */}
          <div className="rounded-[20px] border border-[#E5E7EB] bg-white p-5 sm:p-6 space-y-3">
            <h3 className="text-lg font-bold text-[#1A1A1A]">System Audit Log (Latest 25)</h3>
            <div className="max-h-72 overflow-y-auto divide-y divide-[#F3F4F6] text-xs">
              {auditLogs.slice(0, 25).map((log) => (
                <div key={log.id} className="py-2.5 flex flex-wrap justify-between gap-2">
                  <div>
                    <span className="font-bold text-[#1A1A1A]">{log.actorName}</span> ({roleDisplayLabel(log.actorRole)}) •{' '}
                    <span className="font-mono text-[#168A4A]">{log.action}</span> — {log.summary}
                  </div>
                  <span className="text-[#6B7280] font-mono">
                    {new Date(log.createdAt).toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Demo Data Reset (Super Admin only) */}
          <div className="rounded-[20px] border border-[#E6C79C] bg-[#FFF8E1] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-[#1A1A1A]">Reset Demo Data</h3>
              <p className="text-xs text-[#374151]">
                Restores Rooms 101–105, 6 customers, 4 staff roles, expiring timer on #102, reviews, parking, and GST invoices.
              </p>
            </div>
            <Button
              variant="secondary"
              loading={resetting}
              onClick={handleResetDemo}
              className="bg-white shrink-0"
            >
              <ArrowCounterClockwise weight="regular" className="w-4 h-4" />
              {resetting ? 'Resetting...' : 'Reset demo data'}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
