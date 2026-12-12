'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Car,
  IdentificationCard,
  ShieldWarning,
  SignOut,
  Users,
} from '@phosphor-icons/react';
import { SITE_CONFIG } from '@/src/config';
import {
  api,
  DemoBookingView,
  DemoIssueRecord,
  DemoParkingSlot,
  DemoVisitorRecord,
  subscribeDemoStoreChange,
} from '@/src/lib/api';
import { getDefaultRouteForRole } from '@/src/lib/permissions';
import { useAuth } from '@/components/AuthProvider';
import { Button } from '@/components/Button';

export default function SecurityPanelPage() {
  const router = useRouter();
  const { user, loading: authLoading, logout } = useAuth();

  const [slots, setSlots] = useState<DemoParkingSlot[]>([]);
  const [inHouse, setInHouse] = useState<DemoBookingView[]>([]);
  const [departures, setDepartures] = useState<DemoBookingView[]>([]);
  const [visitors, setVisitors] = useState<DemoVisitorRecord[]>([]);
  const [incidents, setIncidents] = useState<DemoIssueRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [assigningSlot, setAssigningSlot] = useState<string | null>(null);
  const [parkRoom, setParkRoom] = useState('101');
  const [parkGuest, setParkGuest] = useState('');
  const [parkVehicle, setParkVehicle] = useState('');

  const [visName, setVisName] = useState('');
  const [visPhone, setVisPhone] = useState('');
  const [visRoom, setVisRoom] = useState('101');
  const [visPurpose, setVisPurpose] = useState('');

  const [incRoom, setIncRoom] = useState('Gate');
  const [incNote, setIncNote] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const allowed =
    user?.role === 'SECURITY' || user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';

  useEffect(() => {
    document.title = `Security Desk | ${SITE_CONFIG.hotelName}`;
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace('/signin?redirect=/staff/security');
      return;
    }
    if (!allowed) {
      router.replace(getDefaultRouteForRole(user.role));
    }
  }, [authLoading, user, allowed, router]);

  const loadData = useCallback(async () => {
    try {
      const data = await api.security.getPanelData();
      setSlots(data.parkingSlots);
      setInHouse(data.inHouseGuests);
      setDepartures(data.departuresToday);
      setVisitors(data.visitors);
      setIncidents(data.incidents);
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

  const freeCount = slots.filter((s) => s.status === 'FREE').length;

  const handleAssignSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assigningSlot) return;
    setBusy(true);
    setMsg(null);
    try {
      await api.security.assignParkingSlot({
        slotCode: assigningSlot,
        roomNumber: parkRoom,
        guestName: parkGuest || `Room ${parkRoom} Guest`,
        vehicleNumber: parkVehicle,
      });
      setAssigningSlot(null);
      setParkGuest('');
      setParkVehicle('');
      setMsg(`Assigned parking slot ${assigningSlot}.`);
      await loadData();
    } finally {
      setBusy(false);
    }
  };

  const handleAddVisitor = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      await api.security.addVisitor({
        name: visName,
        phone: visPhone,
        visitingRoomNumber: visRoom,
        purpose: visPurpose,
      });
      setVisName('');
      setVisPhone('');
      setVisPurpose('');
      setMsg('Visitor logged.');
      await loadData();
    } finally {
      setBusy(false);
    }
  };

  const handleAddIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!incNote.trim()) return;
    setBusy(true);
    setMsg(null);
    try {
      await api.security.addIncidentNote({
        roomNumber: incRoom,
        note: incNote,
      });
      setIncNote('');
      setMsg('Security incident note logged.');
      await loadData();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E7EB] pb-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#168A4A]">
            {SITE_CONFIG.propertyName} • Security Desk
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1A1A1A]">
            Parking, Gate Visitors &amp; In-House Check-Outs
          </h1>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="rounded-full bg-[#DCFCE7] text-[#166534] px-3 py-1 text-xs font-bold">
            Free slots: {freeCount} of {slots.length}
          </span>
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

      {/* Parking Board */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#1A1A1A] flex items-center gap-2">
            <Car weight="regular" className="w-5 h-5 text-[#168A4A]" />
            Parking Board ({slots.length} Slots)
          </h2>
          <span className="text-sm font-bold text-[#168A4A]">
            Free slots: {freeCount} of {slots.length}
          </span>
        </div>

        {loading ? (
          <p className="text-sm text-[#6B7280]">Loading parking slots...</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {slots.map((slot) => {
              const occupied = slot.status === 'OCCUPIED';
              return (
                <div
                  key={slot.slotCode}
                  className={`rounded-[16px] border p-4 flex flex-col justify-between gap-3 ${
                    occupied
                      ? 'bg-[#FEF2F2] border-[#DC2626] text-[#7F1D1D]'
                      : 'bg-[#F0FDF4] border-[#168A4A] text-[#14532D]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-bold">{slot.slotCode}</span>
                      <span className="rounded-full bg-white/85 px-2 py-0.5 text-[10px] font-bold">
                        {slot.status}
                      </span>
                    </div>
                    {occupied ? (
                      <div className="mt-2 text-xs space-y-0.5">
                        <p className="font-bold">Room #{slot.roomNumber}</p>
                        <p className="truncate">{slot.guestName}</p>
                        <p className="font-mono font-bold">{slot.vehicleNumber}</p>
                      </div>
                    ) : (
                      <p className="mt-2 text-xs opacity-80">Ready for vehicle</p>
                    )}
                  </div>

                  {occupied ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={async () => {
                        await api.security.freeParkingSlot(slot.slotCode);
                        await loadData();
                      }}
                    >
                      Free slot
                    </Button>
                  ) : (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => setAssigningSlot(slot.slotCode)}
                    >
                      Assign
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {assigningSlot && (
          <form
            onSubmit={handleAssignSlot}
            className="rounded-2xl border border-[#E6C79C] bg-[#FFFDF7] p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
          >
            <label className="text-xs font-semibold">
              Room # (for {assigningSlot})
              <input
                suppressHydrationWarning
                required
                type="text"
                value={parkRoom}
                onChange={(e) => setParkRoom(e.target.value)}
                className="mt-1 w-full min-h-[40px] rounded-xl border border-[#D1D5DB] bg-white px-3 text-sm"
              />
            </label>
            <label className="text-xs font-semibold">
              Guest Name
              <input
                suppressHydrationWarning
                required
                type="text"
                value={parkGuest}
                onChange={(e) => setParkGuest(e.target.value)}
                placeholder="Arjun Nair"
                className="mt-1 w-full min-h-[40px] rounded-xl border border-[#D1D5DB] bg-white px-3 text-sm"
              />
            </label>
            <label className="text-xs font-semibold">
              Vehicle Number
              <input
                suppressHydrationWarning
                required
                type="text"
                value={parkVehicle}
                onChange={(e) => setParkVehicle(e.target.value)}
                placeholder="KL-07-XX-1234"
                className="mt-1 w-full min-h-[40px] rounded-xl border border-[#D1D5DB] bg-white px-3 text-sm uppercase"
              />
            </label>
            <div className="flex gap-2">
              <Button type="submit" size="sm" loading={busy}>
                Save
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setAssigningSlot(null)}>
                Cancel
              </Button>
            </div>
          </form>
        )}
      </section>

      {/* In-house guests & departures (Name + Room # + Check-out time ONLY) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-[20px] border border-[#E5E7EB] bg-white p-5 space-y-3">
          <h2 className="text-lg font-bold text-[#1A1A1A] flex items-center gap-2">
            <Users weight="regular" className="w-5 h-5 text-[#168A4A]" />
            In-House Guests ({inHouse.length})
          </h2>
          {inHouse.length === 0 ? (
            <p className="text-xs text-[#6B7280]">No guests currently checked in.</p>
          ) : (
            <div className="space-y-2">
              {inHouse.map((g) => (
                <div
                  key={g.id}
                  className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] px-4 py-2.5 flex items-center justify-between text-xs sm:text-sm"
                >
                  <span className="font-bold text-[#1A1A1A]">
                    #{g.assignedRoomNumber || g.room.roomNumber} — {g.guestName}
                  </span>
                  <span className="text-[#6B7280]">
                    Out:{' '}
                    {new Date(g.checkOutAt).toLocaleString('en-IN', {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    })}
                  </span>
                </div>
              ))}
            </div>
          )}

          {departures.length > 0 && (
            <div className="pt-2 border-t border-[#F3F4F6] space-y-1.5">
              <p className="text-xs font-bold uppercase text-[#B45309]">Today&apos;s Check-Outs</p>
              {departures.map((d) => (
                <p key={d.id} className="text-xs text-[#374151]">
                  #{d.assignedRoomNumber} — {d.guestName} ({d.checkOutDate})
                </p>
              ))}
            </div>
          )}
        </section>

        {/* Visitor Log */}
        <section className="rounded-[20px] border border-[#E5E7EB] bg-white p-5 space-y-4">
          <h2 className="text-lg font-bold text-[#1A1A1A] flex items-center gap-2">
            <IdentificationCard weight="regular" className="w-5 h-5 text-[#168A4A]" />
            Gate Visitor Log
          </h2>

          <form onSubmit={handleAddVisitor} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <input
              suppressHydrationWarning
              required
              type="text"
              value={visName}
              onChange={(e) => setVisName(e.target.value)}
              placeholder="Visitor Name"
              className="min-h-[40px] rounded-xl border border-[#D1D5DB] px-3 text-sm"
            />
            <input
              suppressHydrationWarning
              required
              type="tel"
              value={visPhone}
              onChange={(e) => setVisPhone(e.target.value)}
              placeholder="Phone"
              className="min-h-[40px] rounded-xl border border-[#D1D5DB] px-3 text-sm"
            />
            <input
              suppressHydrationWarning
              required
              type="text"
              value={visRoom}
              onChange={(e) => setVisRoom(e.target.value)}
              placeholder="Room # / Desk"
              className="min-h-[40px] rounded-xl border border-[#D1D5DB] px-3 text-sm"
            />
            <input
              suppressHydrationWarning
              required
              type="text"
              value={visPurpose}
              onChange={(e) => setVisPurpose(e.target.value)}
              placeholder="Purpose of visit"
              className="min-h-[40px] rounded-xl border border-[#D1D5DB] px-3 text-sm"
            />
            <Button type="submit" variant="primary" size="sm" loading={busy} className="sm:col-span-2">
              Log visitor check-in
            </Button>
          </form>

          <div className="max-h-60 overflow-y-auto divide-y divide-[#F3F4F6] text-xs">
            {visitors.map((v) => (
              <div key={v.id} className="py-2.5 flex items-center justify-between gap-2">
                <div>
                  <p className="font-bold text-[#1A1A1A]">
                    {v.name} ({v.phone}) → Room {v.visitingRoomNumber}
                  </p>
                  <p className="text-[#6B7280]">{v.purpose}</p>
                </div>
                {v.checkedOutAt ? (
                  <span className="text-[11px] font-semibold text-[#6B7280]">Signed out</span>
                ) : (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={async () => {
                      await api.security.signOutVisitor(v.id);
                      await loadData();
                    }}
                  >
                    Sign out visitor
                  </Button>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Security Incident Notes */}
      <section className="rounded-[20px] border border-[#E5E7EB] bg-white p-5 space-y-4">
        <h2 className="text-lg font-bold text-[#1A1A1A] flex items-center gap-2">
          <ShieldWarning weight="regular" className="w-5 h-5 text-[#DC2626]" />
          Security Incident Log
        </h2>
        <form onSubmit={handleAddIncident} className="flex flex-col sm:flex-row gap-3">
          <input
            suppressHydrationWarning
            type="text"
            value={incRoom}
            onChange={(e) => setIncRoom(e.target.value)}
            placeholder="Gate / Room #"
            className="sm:w-36 min-h-[44px] rounded-xl border border-[#D1D5DB] px-3 text-sm"
          />
          <input
            suppressHydrationWarning
            required
            type="text"
            value={incNote}
            onChange={(e) => setIncNote(e.target.value)}
            placeholder="Record security note, late vehicle arrival, lost key, etc."
            className="flex-1 min-h-[44px] rounded-xl border border-[#D1D5DB] px-3 text-sm"
          />
          <Button type="submit" variant="primary" loading={busy}>
            Log incident
          </Button>
        </form>

        {incidents.length > 0 && (
          <div className="space-y-2">
            {incidents.map((inc) => (
              <div
                key={inc.id}
                className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] px-4 py-2.5 flex justify-between gap-3 text-xs"
              >
                <span>
                  <strong>{inc.roomName}:</strong> {inc.note}
                </span>
                <span className="text-[#6B7280] shrink-0">
                  {new Date(inc.createdAt).toLocaleString('en-IN')}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
