'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Broom,
  CheckCircle,
  ClipboardText,
  SignOut,
  UploadSimple,
  WarningCircle,
} from '@phosphor-icons/react';
import { SITE_CONFIG } from '@/src/config';
import {
  api,
  DemoBookingView,
  DemoCleaningChecklistItem,
  DemoCleaningLogRecord,
  DemoIssueRecord,
  DemoRoomRecord,
  RoomBoardItem,
  subscribeDemoStoreChange,
} from '@/src/lib/api';
import { getDefaultRouteForRole } from '@/src/lib/permissions';
import { useAuth } from '@/components/AuthProvider';
import { Button } from '@/components/Button';

export default function HousekeepingPanelPage() {
  const router = useRouter();
  const { user, loading: authLoading, logout } = useAuth();

  const [rooms, setRooms] = useState<DemoRoomRecord[]>([]);
  const [roomBoard, setRoomBoard] = useState<RoomBoardItem[]>([]);
  const [arrivals, setArrivals] = useState<DemoBookingView[]>([]);
  const [departures, setDepartures] = useState<DemoBookingView[]>([]);
  const [checklist, setChecklist] = useState<DemoCleaningChecklistItem[]>([]);
  const [logs, setLogs] = useState<DemoCleaningLogRecord[]>([]);
  const [issues, setIssues] = useState<DemoIssueRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [notesByRoom, setNotesByRoom] = useState<Record<string, string>>({});
  const [issueRoom, setIssueRoom] = useState('103');
  const [issueCategory, setIssueCategory] = useState<'CLEANING' | 'MAINTENANCE'>('MAINTENANCE');
  const [issueNote, setIssueNote] = useState('');
  const [issueFile, setIssueFile] = useState<File | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const allowed =
    user?.role === 'HOSPITALITY' || user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';

  useEffect(() => {
    document.title = `Housekeeping | ${SITE_CONFIG.hotelName}`;
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace('/signin?redirect=/staff/housekeeping');
      return;
    }
    if (!allowed) {
      router.replace(getDefaultRouteForRole(user.role));
    }
  }, [authLoading, user, allowed, router]);

  const loadData = useCallback(async () => {
    try {
      const data = await api.housekeeping.getPanelData();
      setRooms(data.rooms);
      setRoomBoard(data.roomBoard);
      setArrivals(data.arrivalsToday);
      setDepartures(data.departuresToday);
      setChecklist(data.checklist);
      setLogs(data.cleaningLogs);
      setIssues(data.issues);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!allowed) return;
    const t = setTimeout(() => {
      void loadData();
    }, 0);
    const unsub = subscribeDemoStoreChange(() => {
      void loadData();
    });
    return () => {
      clearTimeout(t);
      unsub();
    };
  }, [allowed, loadData]);

  if (authLoading || !user || !allowed) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center text-sm text-[#6B7280]">
        {authLoading ? 'Checking access...' : 'Redirecting...'}
      </div>
    );
  }

  const handleMarkClean = async (roomId: string, roomNumber: string) => {
    setBusy(true);
    setMsg(null);
    try {
      await api.housekeeping.markRoomClean(roomId, notesByRoom[roomId]);
      setNotesByRoom((prev) => ({ ...prev, [roomId]: '' }));
      setMsg(`Room #${roomNumber} marked CLEAN & Available.`);
      await loadData();
    } finally {
      setBusy(false);
    }
  };

  const handleReportIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueNote.trim()) return;
    setBusy(true);
    setMsg(null);
    try {
      await api.housekeeping.reportIssue({
        roomNumber: issueRoom,
        category: issueCategory,
        note: issueNote,
        file: issueFile,
      });
      setIssueNote('');
      setIssueFile(null);
      setMsg(`Issue reported for Room #${issueRoom}.`);
      await loadData();
    } finally {
      setBusy(false);
    }
  };

  const needsCleaning = rooms.filter((r) => r.cleaningStatus === 'CLEANING');

  return (
    <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E7EB] pb-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#168A4A]">
            {SITE_CONFIG.propertyName} • Housekeeping Panel
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1A1A1A]">
            Room Turnover &amp; Cleaning
          </h1>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="text-xs text-[#6B7280]">Signed in as {user.name}</span>
          <Button
            variant="secondary"
            size="sm"
            onClick={async () => {
              await logout();
              router.push('/');
            }}
          >
            <SignOut weight="regular" className="w-4 h-4" />
            Sign out
          </Button>
        </div>
      </div>

      {msg && (
        <div className="rounded-xl bg-[#DCFCE7] border border-[#BBF7D0] p-3 text-xs font-semibold text-[#166534]">
          {msg}
        </div>
      )}

      {/* Room Status Boxes (101-105) */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[#1A1A1A]">Rooms Overview (101–105)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {roomBoard.map((item) => {
            const isPink = item.boardStatus === 'CLEANING';
            const isRed = item.boardStatus === 'BOOKED';
            return (
              <div
                key={item.room.id}
                className={`rounded-[16px] border p-4 space-y-2 ${
                  isPink
                    ? 'bg-[#FDF2F8] border-[#EC4899] text-[#831843]'
                    : isRed
                    ? 'bg-[#FEF2F2] border-[#DC2626] text-[#7F1D1D]'
                    : 'bg-[#F0FDF4] border-[#168A4A] text-[#14532D]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xl font-bold">#{item.room.roomNumber}</span>
                  <span className="rounded-full bg-white/85 px-2.5 py-0.5 text-[10px] font-bold uppercase">
                    {item.boardStatus}
                  </span>
                </div>
                <p className="text-xs font-semibold">{item.room.name}</p>
                {isPink ? (
                  <p className="text-[11px] font-bold">Needs cleaning</p>
                ) : isRed ? (
                  <p className="text-[11px]">Occupied</p>
                ) : (
                  <p className="text-[11px]">Clean &amp; ready</p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Needs Cleaning Action Queue */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[#1A1A1A] flex items-center gap-2">
          <Broom weight="regular" className="w-5 h-5 text-[#EC4899]" />
          Needs Cleaning Queue ({needsCleaning.length})
        </h2>

        {loading ? (
          <p className="text-sm text-[#6B7280]">Loading housekeeping tasks...</p>
        ) : needsCleaning.length === 0 ? (
          <div className="rounded-2xl border border-[#E5E7EB] bg-[#F0FDF4] p-5 text-sm font-semibold text-[#166534]">
            All rooms are currently clean!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {needsCleaning.map((rm) => (
              <div
                key={rm.id}
                className="rounded-[20px] border border-[#FBCFE8] bg-[#FDF2F8] p-5 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-[#831843]">
                    Room #{rm.roomNumber} — {rm.name}
                  </h3>
                  <span className="text-xs font-semibold text-[#9D174D]">
                    Since{' '}
                    {rm.needsCleaningSince
                      ? new Date(rm.needsCleaningSince).toLocaleTimeString('en-IN', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : 'today'}
                  </span>
                </div>
                <input
                  suppressHydrationWarning
                  type="text"
                  value={notesByRoom[rm.id] || ''}
                  onChange={(e) => setNotesByRoom((prev) => ({ ...prev, [rm.id]: e.target.value }))}
                  placeholder="Optional cleaning note..."
                  className="w-full min-h-[42px] rounded-xl border border-[#D1D5DB] bg-white px-3 text-sm"
                />
                <Button
                  variant="primary"
                  loading={busy}
                  onClick={() => handleMarkClean(rm.id, rm.roomNumber)}
                >
                  <CheckCircle weight="regular" className="w-4 h-4" />
                  Mark cleaned
                </Button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Arrivals & Departures Today (Name + Room # ONLY) + Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-[20px] border border-[#E5E7EB] bg-white p-5 space-y-4">
          <h2 className="text-lg font-bold text-[#1A1A1A]">Today&apos;s Arrivals &amp; Departures</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs font-bold uppercase text-[#168A4A] mb-2">
                Arrivals ({arrivals.length})
              </p>
              {arrivals.length === 0 ? (
                <p className="text-xs text-[#6B7280]">No arrivals today.</p>
              ) : (
                <ul className="space-y-1.5">
                  {arrivals.map((b) => (
                    <li key={b.id} className="rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] px-3 py-2 text-xs font-semibold">
                      #{b.assignedRoomNumber || b.room.roomNumber} — {b.guestName}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              <p className="text-xs font-bold uppercase text-[#B45309] mb-2">
                Departures ({departures.length})
              </p>
              {departures.length === 0 ? (
                <p className="text-xs text-[#6B7280]">No departures today.</p>
              ) : (
                <ul className="space-y-1.5">
                  {departures.map((b) => (
                    <li key={b.id} className="rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] px-3 py-2 text-xs font-semibold">
                      #{b.assignedRoomNumber || b.room.roomNumber} — {b.guestName}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>

        <section className="rounded-[20px] border border-[#E5E7EB] bg-white p-5 space-y-3">
          <h2 className="text-lg font-bold text-[#1A1A1A] flex items-center gap-2">
            <ClipboardText weight="regular" className="w-5 h-5 text-[#168A4A]" />
            Room Turnover Checklist
          </h2>
          <div className="space-y-2">
            {checklist.map((item) => (
              <label
                key={item.id}
                className="flex items-center gap-3 rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] px-3.5 py-2.5 text-sm cursor-pointer"
              >
                <input
                  suppressHydrationWarning
                  type="checkbox"
                  checked={item.completed}
                  onChange={async () => {
                    await api.housekeeping.toggleChecklistItem(item.id);
                    await loadData();
                  }}
                  className="w-4 h-4 accent-[#FFC83D]"
                />
                <span className={item.completed ? 'line-through text-[#6B7280]' : 'text-[#1A1A1A]'}>
                  <strong>#{item.roomNumber}:</strong> {item.task}
                </span>
              </label>
            ))}
          </div>
        </section>
      </div>

      {/* Report Issue Form + Cleaning Log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleReportIssue}
          className="rounded-[20px] border border-[#E5E7EB] bg-white p-5 space-y-4"
        >
          <h2 className="text-lg font-bold text-[#1A1A1A] flex items-center gap-2">
            <WarningCircle weight="regular" className="w-5 h-5 text-[#D97706]" />
            Report Room Issue
          </h2>
          <div className="grid grid-cols-2 gap-3 text-xs font-semibold">
            <label>
              Room #
              <select
                suppressHydrationWarning
                value={issueRoom}
                onChange={(e) => setIssueRoom(e.target.value)}
                className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] bg-white px-3 text-sm font-normal"
              >
                {rooms.map((r) => (
                  <option key={r.id} value={r.roomNumber}>
                    #{r.roomNumber} {r.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Category
              <select
                suppressHydrationWarning
                value={issueCategory}
                onChange={(e) => setIssueCategory(e.target.value as 'CLEANING' | 'MAINTENANCE')}
                className="mt-1 w-full min-h-[42px] rounded-xl border border-[#D1D5DB] bg-white px-3 text-sm font-normal"
              >
                <option value="MAINTENANCE">Maintenance</option>
                <option value="CLEANING">Cleaning</option>
              </select>
            </label>
          </div>
          <textarea
            suppressHydrationWarning
            required
            rows={3}
            value={issueNote}
            onChange={(e) => setIssueNote(e.target.value)}
            placeholder="Describe what needs repair or attention..."
            className="w-full rounded-xl border border-[#D1D5DB] p-3 text-sm"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 rounded-full border border-[#D1D5DB] bg-white px-4 min-h-[44px] text-xs font-semibold cursor-pointer">
              <UploadSimple weight="regular" className="w-4 h-4" />
              {issueFile ? issueFile.name : 'Optional photo'}
              <input
                suppressHydrationWarning
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setIssueFile(e.target.files?.[0] || null)}
                className="sr-only"
              />
            </label>
            <Button type="submit" variant="primary" loading={busy}>
              Submit issue
            </Button>
          </div>
        </form>

        <section className="rounded-[20px] border border-[#E5E7EB] bg-white p-5 space-y-4">
          <h2 className="text-lg font-bold text-[#1A1A1A]">Cleaning Log &amp; Open Issues</h2>
          <div className="max-h-72 overflow-y-auto divide-y divide-[#F3F4F6] text-xs space-y-1">
            {logs.slice(0, 10).map((lg) => (
              <div key={lg.id} className="py-2 flex justify-between gap-2">
                <span>
                  <strong>#{lg.roomNumber}</strong> ({lg.action}): {lg.note}
                </span>
                <span className="text-[#6B7280] shrink-0">
                  {new Date(lg.createdAt).toLocaleTimeString('en-IN', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            ))}
          </div>

          {issues.length > 0 && (
            <div className="pt-2 border-t border-[#E5E7EB] space-y-2">
              <p className="text-xs font-bold uppercase text-[#6B7280]">Reported Issues</p>
              {issues.slice(0, 5).map((iss) => (
                <div
                  key={iss.id}
                  className="rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] p-3 flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#1A1A1A]">
                      #{iss.roomNumber} • {iss.category} ({iss.status})
                    </p>
                    <p className="text-[#374151]">{iss.note}</p>
                  </div>
                  {iss.status === 'OPEN' && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={async () => {
                        await api.housekeeping.resolveIssue(iss.id);
                        await loadData();
                      }}
                    >
                      Resolve
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
