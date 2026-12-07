import React from 'react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Cookies Notice',
};

export default function CookiesPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6 text-sm sm:text-base text-[#374151]">
      <h1 className="text-3xl font-bold text-[#1A1A1A]">Cookies Notice</h1>
      <p>
        We use strictly necessary HTTP-only cookies (<code className="bg-[#F3F4F6] px-1.5 py-0.5 rounded">hbt_token</code>) to keep you signed in securely, and browser sessionStorage to remember when you dismiss the welcome member modal during your visit.
      </p>
    </div>
  );
}
