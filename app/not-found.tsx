import React from 'react';
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-[65vh] bg-white flex flex-col items-center justify-center px-4 text-center space-y-4">
      <span className="rounded-full bg-[#FFF3C4] text-[#1A1A1A] text-xs font-bold px-3.5 py-1">
        404
      </span>
      <h1 className="text-3xl font-bold text-[#1A1A1A]">
        This misty trail doesn&apos;t lead to a stay
      </h1>
      <p className="text-sm sm:text-base text-[#6B7280] max-w-md">
        The page you requested may have moved or is no longer available. Explore our Munnar properties or visit Help Center.
      </p>
      <div className="flex flex-wrap gap-3 pt-2">
        <Link href="/" className="btn-primary-yellow px-6 py-3 text-sm inline-flex items-center">
          Back to home
        </Link>
        <Link href="/properties" className="btn-secondary-outline px-6 py-3 text-sm inline-flex items-center">
          Browse Munnar stays
        </Link>
      </div>
    </div>
  );
}
