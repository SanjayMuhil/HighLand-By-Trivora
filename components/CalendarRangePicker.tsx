'use client';

import React, { useMemo, useState } from 'react';
import { CaretLeft, CaretRight } from '@phosphor-icons/react';
import {
  addMonths,
  diffNights,
  getMonthDaysGrid,
  getMonthLabel,
  isPastDate,
  today,
} from '@/src/utils/dateAndPrice';

interface CalendarRangePickerProps {
  checkIn: string;
  checkOut: string;
  onChange: (nextCheckIn: string, nextCheckOut: string) => void;
  onClose?: () => void;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export function CalendarRangePicker({
  checkIn,
  checkOut,
  onChange,
  onClose,
}: CalendarRangePickerProps) {
  const todayIso = useMemo(() => today(), []);
  const [baseYear, baseMonth] = useMemo(() => {
    const [y, m] = todayIso.split('-').map(Number);
    return [y, m - 1];
  }, [todayIso]);

  const [viewOffset, setViewOffset] = useState<number>(() => {
    if (!checkIn) return 0;
    const [cy, cm] = checkIn.split('-').map(Number);
    const diff = (cy - baseYear) * 12 + (cm - 1 - baseMonth);
    return Math.max(0, diff);
  });

  const [pickingEnd, setPickingEnd] = useState(false);

  const month1 = addMonths(baseYear, baseMonth, viewOffset);
  const month2 = addMonths(baseYear, baseMonth, viewOffset + 1);

  const handleDayClick = (iso: string) => {
    if (isPastDate(iso, todayIso)) return;

    if (!pickingEnd || iso <= checkIn) {
      onChange(iso, iso);
      setPickingEnd(true);
      return;
    }

    onChange(checkIn, iso);
    setPickingEnd(false);
    onClose?.();
  };

  const renderMonth = (year: number, monthIndex: number) => {
    const cells = getMonthDaysGrid(year, monthIndex);
    return (
      <div className="w-full min-w-[240px]">
        <h4 className="text-sm font-bold text-[#1A1A1A] text-center mb-3">
          {getMonthLabel(year, monthIndex)}
        </h4>
        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-[#6B7280] mb-1.5">
          {WEEKDAYS.map((wd) => (
            <span key={wd} className="py-1">
              {wd}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((iso, idx) => {
            if (!iso) return <span key={`empty-${idx}`} className="h-10" />;
            const isPast = isPastDate(iso, todayIso);
            const isStart = iso === checkIn;
            const isEnd = iso === checkOut && checkOut > checkIn;
            const isInRange = checkOut > checkIn && iso > checkIn && iso < checkOut;

            return (
              <button
                key={iso}
                type="button"
                disabled={isPast}
                onClick={() => handleDayClick(iso)}
                aria-label={iso}
                aria-pressed={isStart || isEnd}
                className={`h-10 w-full rounded-full text-xs sm:text-sm font-medium transition-colors flex items-center justify-center ${
                  isPast
                    ? 'text-[#D1D5DB] cursor-not-allowed'
                    : isStart || isEnd
                      ? 'bg-[#FFC83D] text-[#1A1A1A] font-bold cursor-pointer'
                      : isInRange
                        ? 'bg-[#FFF8E1] text-[#1A1A1A] cursor-pointer hover:bg-[#FFE699]'
                        : 'text-[#1A1A1A] hover:bg-[#F3F4F6] cursor-pointer'
                }`}
              >
                {Number(iso.slice(8))}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const nights = checkOut > checkIn ? diffNights(checkIn, checkOut) : 0;

  return (
    <div className="bg-white border border-[#E5E7EB] rounded-2xl shadow-2xl p-4 sm:p-5 w-full max-w-[640px]">
      <div className="flex items-center justify-between mb-3">
        <button
          type="button"
          disabled={viewOffset <= 0}
          onClick={() => setViewOffset((v) => Math.max(0, v - 1))}
          aria-label="Previous month"
          className="w-10 h-10 rounded-full border border-[#D1D5DB] inline-flex items-center justify-center text-[#1A1A1A] disabled:opacity-30 hover:bg-[#F9FAFB] cursor-pointer"
        >
          <CaretLeft weight="regular" className="w-4 h-4" />
        </button>

        <span className="text-xs font-medium text-[#6B7280]">
          {pickingEnd ? 'Select check-out date' : nights > 0 ? `${nights} nights selected` : 'Select check-in'}
        </span>

        <button
          type="button"
          onClick={() => setViewOffset((v) => v + 1)}
          aria-label="Next month"
          className="w-10 h-10 rounded-full border border-[#D1D5DB] inline-flex items-center justify-center text-[#1A1A1A] hover:bg-[#F9FAFB] cursor-pointer"
        >
          <CaretRight weight="regular" className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        {renderMonth(month1.year, month1.monthIndex)}
        <div className="hidden sm:block">{renderMonth(month2.year, month2.monthIndex)}</div>
      </div>

      {onClose && (
        <div className="mt-4 pt-3 border-t border-[#E5E7EB] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="btn-primary-yellow px-5 py-2 text-xs sm:text-sm cursor-pointer"
          >
            Done
          </button>
        </div>
      )}
    </div>
  );
}
