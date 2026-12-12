import type { Metadata } from 'next';
import Link from 'next/link';
import { SEO_BRANDS, SEO_CITIES } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Zamena automobila po gradovima i markama',
  description: 'Oglasi za zamenu automobila u Beogradu, Novom Sadu, Nišu i drugim gradovima, i po marki: Volkswagen, BMW, Audi, Škoda i druge. Bez prodaje i bez provizije.',
  alternates: { canonical: '/zamena-auta' },
};

const linkClass = 'inline-flex min-h-[44px] items-center rounded-xl border border-surface bg-card-surface px-4 text-[15px] font-medium text-app-primary hover:bg-hover-surface';

export default function SeoIndexPage() {
  return (
    <article className="app-container py-6 sm:py-10">
      <header className="max-w-3xl">
        <h1 className="app-page-title text-app-primary">Zamena automobila</h1>
        <p className="mt-4 text-base leading-relaxed text-app-secondary">
          AutoTrampa je mesto za vlasnike koji žele drugi auto, a ne žele prvo da prodaju svoj. Izaberi grad ili marku i pogledaj ko nudi zamenu. Kad dodaš svoj auto, kod svakog oglasa vidiš da li je zamena ravna ili ko kome doplaćuje.
        </p>
      </header>
      <section aria-labelledby="gradovi" className="mt-10">
        <h2 id="gradovi" className="font-heading text-2xl font-bold text-app-primary">Po gradu</h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {SEO_CITIES.map(city => <li key={city.slug}><Link href={`/zamena-auta/${city.slug}`} className={linkClass}>Zamena auta {city.locative}</Link></li>)}
        </ul>
      </section>
      <section aria-labelledby="marke" className="mt-10">
        <h2 id="marke" className="font-heading text-2xl font-bold text-app-primary">Po marki</h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {SEO_BRANDS.map(brand => <li key={brand.slug}><Link href={`/zamena-auta/${brand.slug}`} className={linkClass}>Zamena {brand.name}</Link></li>)}
        </ul>
      </section>
    </article>
  );
}
