import type { Metadata } from 'next';
import SwapFinderClient from './SwapFinderClient';

export const metadata: Metadata = {
  title: 'Šta mogu da dobijem za svoj auto?',
  description: 'Unesi svoj auto i odmah vidi koje automobile možeš da dobiješ u zamenu: ravna zamena, uz tvoju doplatu ili uz doplatu tebi. Bez registracije.',
  alternates: { canonical: '/zamena' },
  robots: { index: true, follow: true },
};

export default function Page() {
  return <SwapFinderClient />;
}
