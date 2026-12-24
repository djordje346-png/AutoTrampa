'use client';

// Temporary: compares Google's button variants on the preview. Delete before merging.
import { useEffect, useRef } from 'react';

const VARIANTS = [
  { label: '1. Bela, blago zaobljena (sadašnja)', theme: 'outline', shape: 'rectangular' },
  { label: '2. Bela, okrugla', theme: 'outline', shape: 'pill' },
  { label: '3. Plava, blago zaobljena', theme: 'filled_blue', shape: 'rectangular' },
  { label: '4. Plava, okrugla', theme: 'filled_blue', shape: 'pill' },
  { label: '5. Crna, blago zaobljena', theme: 'filled_black', shape: 'rectangular' },
  { label: '6. Crna, okrugla', theme: 'filled_black', shape: 'pill' },
];

export default function ButtonPreview() {
  const holders = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const tag = document.createElement('script');
    tag.src = 'https://accounts.google.com/gsi/client?hl=sr-Latn';
    tag.onload = () => {
      const google = (window as any).google.accounts.id;
      google.initialize({ client_id: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID, callback: () => {} });
      VARIANTS.forEach(({ theme, shape }, index) => {
        const parent = holders.current[index];
        if (!parent) return;
        parent.replaceChildren();
        google.renderButton(parent, {
          type: 'standard', size: 'large', text: 'continue_with', logo_alignment: 'center', locale: 'sr-Latn',
          theme, shape, width: Math.min(400, Math.round(parent.clientWidth)),
        });
      });
    };
    document.head.appendChild(tag);
    return () => tag.remove();
  }, []);

  return (
    <section className="mx-auto max-w-[420px] space-y-4 px-4 py-6">
      {VARIANTS.map((variant, index) => (
        <div key={variant.label} className="rounded-2xl border border-surface bg-card-surface p-4">
          <p className="mb-3 text-sm font-semibold text-app-primary">{variant.label}</p>
          <div ref={element => { holders.current[index] = element; }} className="flex min-h-[44px] w-full justify-center [color-scheme:light]" />
        </div>
      ))}
    </section>
  );
}
