'use client';

import { Printer } from 'lucide-react';

export default function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="btn-primary text-[16px] inline-flex min-h-[48px] items-center gap-2 px-5 print:hidden">
      <Printer size={18} aria-hidden="true" />Štampaj ili sačuvaj kao PDF
    </button>
  );
}
