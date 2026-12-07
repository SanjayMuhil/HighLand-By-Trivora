import { redirect } from 'next/navigation';

export default function ProfileLegacyPage() {
  redirect('/dashboard?tab=profile');
}
