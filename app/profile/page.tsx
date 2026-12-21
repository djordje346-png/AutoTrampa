import type { Metadata } from 'next';
import ProfileClient from './ProfileClient';

export const metadata: Metadata = {
  title: 'Profil',
  description: 'Podešavanja naloga i uslovi zamene.',
  robots: { index: false, follow: false },
};

export default function Page() {
  return <ProfileClient />;
}
