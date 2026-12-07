import React from 'react';

export function CardSkeleton() {
  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-3 animate-pulse">
      <div className="h-48 rounded-xl bg-[#F3F4F6]" />
      <div className="mt-4 h-5 w-3/4 rounded bg-[#F3F4F6]" />
      <div className="mt-2 h-4 w-1/2 rounded bg-[#F3F4F6]" />
      <div className="mt-4 grid grid-cols-2 gap-2">
        <div className="h-4 rounded bg-[#F3F4F6]" />
        <div className="h-4 rounded bg-[#F3F4F6]" />
        <div className="h-4 rounded bg-[#F3F4F6]" />
        <div className="h-4 rounded bg-[#F3F4F6]" />
      </div>
      <div className="mt-4 pt-3 border-t border-[#F3F4F6] flex items-center justify-between">
        <div className="h-5 w-28 rounded bg-[#F3F4F6]" />
        <div className="h-8 w-16 rounded-full bg-[#F3F4F6]" />
      </div>
    </div>
  );
}

export function PropertyDetailSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-pulse">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 h-80 md:h-[420px] rounded-2xl overflow-hidden">
        <div className="bg-[#F3F4F6]" />
        <div className="hidden md:grid grid-cols-2 gap-2">
          <div className="bg-[#F3F4F6]" />
          <div className="bg-[#F3F4F6]" />
          <div className="bg-[#F3F4F6]" />
          <div className="bg-[#F3F4F6]" />
        </div>
      </div>
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          <div className="h-36 rounded-2xl bg-[#F3F4F6]" />
          <div className="h-6 w-2/3 rounded bg-[#F3F4F6]" />
          <div className="h-4 w-full rounded bg-[#F3F4F6]" />
        </div>
        <div className="h-72 rounded-2xl bg-[#F3F4F6]" />
      </div>
    </div>
  );
}
