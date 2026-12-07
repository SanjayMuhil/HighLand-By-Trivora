import { redirect } from 'next/navigation';

export default function BookingsLegacyPage() {
  redirect('/dashboard?tab=bookings');
}
