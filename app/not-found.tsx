import Link from 'next/link';
import { Compass } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
      <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-elevated">
        <Compass size={34} className="text-app-muted" />
      </div>
      <p className="text-4xl font-black tracking-tight text-brand-text">404</p>
      <h1 className="app-page-title mt-3 text-app-primary">Stranica nije pronađena</h1>
      <p className="mt-2 max-w-xs text-sm leading-relaxed text-app-secondary dark:text-app-secondary">
        Oglas je možda uklonjen ili adresa nije ispravna.
      </p>
      <Link
        href="/search"
        className="btn-primary text-[14px] mt-6"
      >
        Pogledaj oglase
      </Link>
    </div>
  );
}
