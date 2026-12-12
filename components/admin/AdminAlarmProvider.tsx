'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { BellRinging, SpeakerHigh, SpeakerSlash, WarningCircle } from '@phosphor-icons/react';
import { api, DemoAlarmState, DemoBookingView, subscribeDemoStoreChange } from '@/src/lib/api';
import { formatInr } from '@/src/utils/dateAndPrice';
import { Button } from '@/components/Button';

interface OverdueAlertItem {
  booking: DemoBookingView;
  overdueMs: number;
}

interface AlarmContextValue {
  soundEnabled: boolean;
  toggleSound: () => Promise<void>;
  activeAlarms: OverdueAlertItem[];
  nowMs: number;
}

const AlarmContext = createContext<AlarmContextValue | undefined>(undefined);

function formatOverdue(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) {
    return `+${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `+${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatCountdownIst(targetIso: string, nowMs: number): {
  label: string;
  isOverdue: boolean;
  isSoon: boolean;
  diffMs: number;
} {
  if (!nowMs) {
    return {
      label: '--:--:--',
      isOverdue: false,
      isSoon: false,
      diffMs: 1,
    };
  }
  const targetMs = new Date(targetIso).getTime();
  const diffMs = targetMs - nowMs;
  if (diffMs <= 0) {
    return {
      label: formatOverdue(Math.abs(diffMs)),
      isOverdue: true,
      isSoon: false,
      diffMs,
    };
  }
  const totalSec = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const remAfterDays = totalSec % 86400;
  const hrs = Math.floor(remAfterDays / 3600);
  const mins = Math.floor((remAfterDays % 3600) / 60);
  const secs = remAfterDays % 60;
  const clock = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  return {
    label: days > 0 ? `${days}d ${clock}` : clock,
    isOverdue: false,
    isSoon: diffMs < 60 * 60 * 1000,
    diffMs,
  };
}

export function AdminAlarmProvider({ children }: { children: React.ReactNode }) {
  const [checkedInBookings, setCheckedInBookings] = useState<DemoBookingView[]>([]);
  const [alarmState, setAlarmState] = useState<DemoAlarmState>({
    soundEnabled: false,
    snoozedUntilByBookingId: {},
    dismissedByBookingId: {},
  });
  const [nowMs, setNowMs] = useState<number>(0);
  const [extendingId, setExtendingId] = useState<string | null>(null);
  const [extendDays, setExtendDays] = useState(1);
  const [suppInvoice, setSuppInvoice] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const notifiedIdsRef = useRef<Set<string>>(new Set());

  const loadAlarmData = useCallback(async () => {
    try {
      const [ov, al] = await Promise.all([api.admin.getOverview(), api.alarm.getState()]);
      const active = ov.roomBoard
        .map((rb) => rb.activeBooking)
        .filter((b): b is DemoBookingView => Boolean(b));
      setCheckedInBookings(active);
      setAlarmState(al);
    } catch {
      // Ignore transient/permission transitions
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadAlarmData();
    }, 0);
    const unsub = subscribeDemoStoreChange(() => {
      void loadAlarmData();
    });
    return () => {
      clearTimeout(t);
      unsub();
    };
  }, [loadAlarmData]);

  useEffect(() => {
    const immediate = setTimeout(() => setNowMs(Date.now()), 0);
    const tick = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => {
      clearTimeout(immediate);
      clearInterval(tick);
    };
  }, []);

  const playBeep = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      const now = ctx.currentTime;
      const notes = [880, 1046.5];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.18);
        gain.gain.setValueAtTime(0.001, now + idx * 0.18);
        gain.gain.exponentialRampToValueAtTime(0.16, now + idx * 0.18 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.18 + 0.24);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.18);
        osc.stop(now + idx * 0.18 + 0.26);
      });
    } catch {
      // AudioContext blocked until user gesture
    }
  }, []);

  const toggleSound = async () => {
    const next = !alarmState.soundEnabled;
    if (next) {
      playBeep();
      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission().catch(() => {});
      }
    }
    const updated = await api.alarm.setSoundEnabled(next);
    setAlarmState(updated);
  };

  const activeAlarms: OverdueAlertItem[] = (nowMs === 0 ? [] : checkedInBookings)
    .map((booking) => {
      const targetMs = new Date(booking.checkOutAt).getTime();
      const overdueMs = nowMs - targetMs;
      if (overdueMs <= 0) return null;

      const dismissedStamp = alarmState.dismissedByBookingId[booking.id];
      if (dismissedStamp && dismissedStamp === booking.checkOutAt) return null;

      const snoozeIso = alarmState.snoozedUntilByBookingId[booking.id];
      if (snoozeIso && nowMs < new Date(snoozeIso).getTime()) return null;

      return { booking, overdueMs };
    })
    .filter((x): x is OverdueAlertItem => Boolean(x));

  // Periodic Web Audio alert + Browser Notification when overdue alarms exist
  useEffect(() => {
    if (activeAlarms.length === 0) return;

    for (const item of activeAlarms) {
      const key = `${item.booking.id}-${item.booking.checkOutAt}`;
      if (!notifiedIdsRef.current.has(key)) {
        notifiedIdsRef.current.add(key);
        if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
          try {
            new Notification(`Room ${item.booking.assignedRoomNumber} Check-Out Time Out`, {
              body: `${item.booking.guestName} (${item.booking.bookingCode}) is due for check-out.`,
            });
          } catch {
            // ignore notification errors
          }
        }
      }
    }

    if (!alarmState.soundEnabled) return;
    playBeep();
    const timer = setInterval(playBeep, 2800);
    return () => clearInterval(timer);
  }, [activeAlarms, alarmState.soundEnabled, playBeep]);

  const topAlarm = activeAlarms[0];

  const handleStop = async (item: OverdueAlertItem) => {
    setBusyId(item.booking.id);
    try {
      const next = await api.alarm.dismissBooking(item.booking.id, item.booking.checkOutAt);
      setAlarmState(next);
    } finally {
      setBusyId(null);
    }
  };

  const handleSnooze = async (item: OverdueAlertItem) => {
    setBusyId(item.booking.id);
    try {
      const next = await api.alarm.snoozeBooking(item.booking.id, 10);
      setAlarmState(next);
    } finally {
      setBusyId(null);
    }
  };

  const handleCheckOut = async (item: OverdueAlertItem) => {
    setBusyId(item.booking.id);
    try {
      await api.admin.checkOutRoomBooking(item.booking.id);
      await loadAlarmData();
    } finally {
      setBusyId(null);
    }
  };

  const handleExtendSubmit = async (item: OverdueAlertItem) => {
    setBusyId(item.booking.id);
    try {
      await api.admin.extendBookingStay({
        bookingId: item.booking.id,
        extraDays: extendDays,
        issueSupplementaryInvoice: suppInvoice,
      });
      setExtendingId(null);
      await loadAlarmData();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AlarmContext.Provider
      value={{
        soundEnabled: alarmState.soundEnabled,
        toggleSound,
        activeAlarms,
        nowMs,
      }}
    >
      {children}

      {/* Full-Screen / High-Priority Check-Out Time Out Alert Dialog */}
      {topAlarm && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="alarm-dialog-title"
          className="fixed inset-0 z-[95] bg-black/70 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg rounded-[24px] border-2 border-[#DC2626] bg-white shadow-2xl overflow-hidden">
            <div className="bg-[#FEE2E2] px-6 py-4 flex items-center justify-between gap-3 border-b border-[#FECACA]">
              <div className="flex items-center gap-2.5 text-[#991B1B]">
                <BellRinging weight="fill" className="w-6 h-6 animate-bounce shrink-0" />
                <div>
                  <h2 id="alarm-dialog-title" className="text-lg font-bold leading-tight">
                    Room {topAlarm.booking.assignedRoomNumber} Check-Out Time Out
                  </h2>
                  <p className="text-xs font-semibold">
                    Overdue by {formatOverdue(topAlarm.overdueMs)}
                  </p>
                </div>
              </div>
              <Button variant="secondary" size="sm" onClick={toggleSound}>
                {alarmState.soundEnabled ? (
                  <>
                    <SpeakerHigh weight="regular" className="w-4 h-4 text-[#168A4A]" />
                    Sound On
                  </>
                ) : (
                  <>
                    <SpeakerSlash weight="regular" className="w-4 h-4 text-[#6B7280]" />
                    Sound Off
                  </>
                )}
              </Button>
            </div>

            <div className="p-6 space-y-4">
              <div className="rounded-2xl bg-[#FAFAFA] border border-[#E5E7EB] p-4 space-y-1.5 text-sm">
                <p className="font-bold text-[#1A1A1A]">
                  Room {topAlarm.booking.assignedRoomNumber} — {topAlarm.booking.roomName}
                </p>
                <p className="text-[#374151]">
                  Guest: <strong>{topAlarm.booking.guestName}</strong> ({topAlarm.booking.guestPhone})
                </p>
                <p className="text-xs text-[#6B7280]">
                  Booking: <span className="font-mono font-bold">{topAlarm.booking.bookingCode}</span> • Balance due:{' '}
                  <strong className={topAlarm.booking.balanceDueInr > 0 ? 'text-[#DC2626]' : 'text-[#168A4A]'}>
                    {formatInr(topAlarm.booking.balanceDueInr)}
                  </strong>
                </p>
              </div>

              {extendingId === topAlarm.booking.id ? (
                <div className="rounded-2xl border border-[#E6C79C] bg-[#FFFDF7] p-4 space-y-3">
                  <p className="text-xs font-bold uppercase text-[#1A1A1A]">Extend Stay</p>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="text-xs font-semibold flex items-center gap-2">
                      Extra nights
                      <input
                        suppressHydrationWarning
                        type="number"
                        min={1}
                        max={14}
                        value={extendDays}
                        onChange={(e) => setExtendDays(Math.max(1, Number(e.target.value)))}
                        className="w-20 min-h-[40px] rounded-xl border border-[#D1D5DB] px-2.5 text-sm bg-white"
                      />
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                      <input
                        suppressHydrationWarning
                        type="checkbox"
                        checked={suppInvoice}
                        onChange={(e) => setSuppInvoice(e.target.checked)}
                        className="w-4 h-4 accent-[#FFC83D]"
                      />
                      Issue supplementary GST invoice
                    </label>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      loading={busyId === topAlarm.booking.id}
                      onClick={() => handleExtendSubmit(topAlarm)}
                    >
                      Confirm Extend (+{extendDays}d)
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => setExtendingId(null)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <Button
                    variant="secondary"
                    loading={busyId === topAlarm.booking.id}
                    onClick={() => handleStop(topAlarm)}
                  >
                    Stop
                  </Button>
                  <Button
                    variant="secondary"
                    loading={busyId === topAlarm.booking.id}
                    onClick={() => handleSnooze(topAlarm)}
                  >
                    Snooze 10m
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => setExtendingId(topAlarm.booking.id)}
                  >
                    Extend stay
                  </Button>
                  <Button
                    variant="primary"
                    loading={busyId === topAlarm.booking.id}
                    onClick={() => handleCheckOut(topAlarm)}
                  >
                    Mark checked out
                  </Button>
                </div>
              )}

              {activeAlarms.length > 1 && (
                <p className="text-xs text-[#DC2626] flex items-center gap-1.5 font-medium">
                  <WarningCircle weight="regular" className="w-4 h-4 shrink-0" />
                  +{activeAlarms.length - 1} more overdue room check-out(s) queued.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </AlarmContext.Provider>
  );
}

export function useAdminAlarm(): AlarmContextValue {
  const ctx = useContext(AlarmContext);
  if (!ctx) throw new Error('useAdminAlarm must be used inside AdminAlarmProvider');
  return ctx;
}
