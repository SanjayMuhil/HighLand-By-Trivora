'use client';

import React from 'react';
import { Minus, Plus, Trash } from '@phosphor-icons/react';
import { RoomSearchTravelerConfig } from '@/lib/types';

interface TravelersPopoverProps {
  rooms: RoomSearchTravelerConfig[];
  onChange: (nextRooms: RoomSearchTravelerConfig[]) => void;
  onClose: () => void;
}

export function TravelersPopover({ rooms, onChange, onClose }: TravelersPopoverProps) {
  const updateRoom = (index: number, updater: (r: RoomSearchTravelerConfig) => RoomSearchTravelerConfig) => {
    onChange(rooms.map((r, i) => (i === index ? updater(r) : r)));
  };

  const addRoom = () => {
    if (rooms.length >= 6) return;
    onChange([...rooms, { adults: 2, childrenAges: [] }]);
  };

  const removeRoom = (index: number) => {
    if (rooms.length <= 1) return;
    onChange(rooms.filter((_, i) => i !== index));
  };

  return (
    <div className="bg-white border border-[#E5E7EB] rounded-2xl shadow-2xl p-4 sm:p-5 w-full max-w-sm space-y-4">
      <div className="max-h-80 overflow-y-auto space-y-4 pr-1">
        {rooms.map((room, idx) => (
          <div key={idx} className={idx > 0 ? 'pt-4 border-t border-[#F3F4F6]' : ''}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-bold text-[#1A1A1A]">Room {idx + 1}</span>
              {rooms.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeRoom(idx)}
                  aria-label={`Remove Room ${idx + 1}`}
                  className="text-xs text-[#6B7280] hover:text-[#1A1A1A] inline-flex items-center gap-1 min-h-[32px] cursor-pointer"
                >
                  <Trash weight="regular" className="w-3.5 h-3.5" />
                  Remove
                </button>
              )}
            </div>

            <div className="flex items-center justify-between py-1.5">
              <div>
                <p className="text-sm font-medium text-[#1A1A1A]">Adults</p>
                <p className="text-xs text-[#6B7280]">Max 2 adults per room</p>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={room.adults <= 1}
                  onClick={() => updateRoom(idx, (r) => ({ ...r, adults: Math.max(1, r.adults - 1) }))}
                  aria-label={`Decrease adults in room ${idx + 1}`}
                  className="w-10 h-10 rounded-full border border-[#D1D5DB] inline-flex items-center justify-center text-[#1A1A1A] disabled:opacity-35 cursor-pointer"
                >
                  <Minus weight="regular" className="w-4 h-4" />
                </button>
                <span className="w-5 text-center text-sm font-semibold text-[#1A1A1A]">{room.adults}</span>
                <button
                  type="button"
                  disabled={room.adults >= 2}
                  onClick={() => updateRoom(idx, (r) => ({ ...r, adults: Math.min(2, r.adults + 1) }))}
                  aria-label={`Increase adults in room ${idx + 1}`}
                  className="w-10 h-10 rounded-full border border-[#D1D5DB] inline-flex items-center justify-center text-[#1A1A1A] disabled:opacity-35 cursor-pointer"
                >
                  <Plus weight="regular" className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between py-1.5 mt-1">
              <div>
                <p className="text-sm font-medium text-[#1A1A1A]">Children</p>
                <p className="text-xs text-[#6B7280]">Ages 0 to 17</p>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={room.childrenAges.length <= 0}
                  onClick={() =>
                    updateRoom(idx, (r) => ({ ...r, childrenAges: r.childrenAges.slice(0, -1) }))
                  }
                  aria-label={`Decrease children in room ${idx + 1}`}
                  className="w-10 h-10 rounded-full border border-[#D1D5DB] inline-flex items-center justify-center text-[#1A1A1A] disabled:opacity-35 cursor-pointer"
                >
                  <Minus weight="regular" className="w-4 h-4" />
                </button>
                <span className="w-5 text-center text-sm font-semibold text-[#1A1A1A]">
                  {room.childrenAges.length}
                </span>
                <button
                  type="button"
                  disabled={room.childrenAges.length >= 2}
                  onClick={() =>
                    updateRoom(idx, (r) => ({ ...r, childrenAges: [...r.childrenAges, 6] }))
                  }
                  aria-label={`Increase children in room ${idx + 1}`}
                  className="w-10 h-10 rounded-full border border-[#D1D5DB] inline-flex items-center justify-center text-[#1A1A1A] disabled:opacity-35 cursor-pointer"
                >
                  <Plus weight="regular" className="w-4 h-4" />
                </button>
              </div>
            </div>

            {room.childrenAges.length > 0 && (
              <div className="mt-2 grid grid-cols-2 gap-2">
                {room.childrenAges.map((age, childIdx) => (
                  <label key={childIdx} className="block">
                    <span className="text-[11px] font-medium text-[#6B7280]">Child {childIdx + 1} age</span>
                    <select
                      suppressHydrationWarning
                      value={age}
                      onChange={(e) =>
                        updateRoom(idx, (r) => {
                          const copy = [...r.childrenAges];
                          copy[childIdx] = Number(e.target.value);
                          return { ...r, childrenAges: copy };
                        })
                      }
                      className="mt-0.5 w-full rounded-xl border border-[#D1D5DB] px-2.5 py-2 text-xs text-[#1A1A1A] bg-white min-h-[38px]"
                    >
                      {Array.from({ length: 18 }, (_, i) => (
                        <option key={i} value={i}>
                          {i} {i === 1 ? 'year' : 'years'}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-[#E5E7EB]">
        <button
          type="button"
          onClick={addRoom}
          disabled={rooms.length >= 6}
          className="text-sm font-medium text-[#374151] underline underline-offset-4 hover:text-[#1A1A1A] disabled:opacity-40 cursor-pointer min-h-[44px]"
        >
          Add another room
        </button>

        <button
          type="button"
          onClick={onClose}
          className="btn-primary-yellow px-6 py-2.5 text-sm cursor-pointer"
        >
          Done
        </button>
      </div>
    </div>
  );
}
