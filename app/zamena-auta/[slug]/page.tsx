import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import MarketplaceV13Card from '@/components/MarketplaceV13Card';
import { PUBLIC_DEMO_CARS } from '@/lib/cars';
import { fetchRecentListings } from '@/lib/listings';
import { SEO_BRANDS, SEO_CITIES, SEO_PAGES, SITE_URL, matchesSeoPage, seoDescription, seoHeading, seoIntro, seoPage, seoTitle } from '@/lib/seo';

/** Only the cities and brands listed in lib/seo.ts; anything else is a 404. */
export const dynamicParams = false;
/** New listings appear within the hour without a deploy. */
export const revalidate = 3600;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return SEO_PAGES.map(page => ({ slug: page.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = seoPage(slug);
  if (!page) return {};
  const title = seoTitle(page);
  const description = seoDescription(page);
  return {
    title,
    description,
    alternates: { canonical: `/zamena-auta/${page.slug}` },
    openGraph: { title, description, url: `/zamena-auta/${page.slug}`, type: 'website', images: '/opengraph-image.png' },
  };
}

const STEPS = [
  { title: 'Dodaj svoj auto', text: 'Fotografije, godište, kilometraža i vrednost. Oglas je besplatan.' },
  { title: 'Uporedi zamene', text: 'Kod svakog oglasa vidiš da li je zamena ravna ili ko kome doplaćuje.' },
  { title: 'Dogovori se direktno', text: 'Pošalji ponudu, dopisuj se sa vlasnikom i dogovorite pregled.' },
];

export default async function SeoLandingPage({ params }: PageProps) {
  const { slug } = await params;
  const page = seoPage(slug);
  if (!page) notFound();

  const realCars = await fetchRecentListings(300);
  const cars = [...realCars, ...PUBLIC_DEMO_CARS].filter(car => matchesSeoPage(car, page)).slice(0, 24);
  const heading = seoHeading(page);
  const related = page.kind === 'city' ? SEO_CITIES : SEO_BRANDS;
  const other = page.kind === 'city' ? SEO_BRANDS : SEO_CITIES;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'AutoTrampa', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Zamena automobila', item: `${SITE_URL}/zamena-auta` },
          { '@type': 'ListItem', position: 3, name: heading, item: `${SITE_URL}/zamena-auta/${page.slug}` },
        ],
      },
      ...(cars.some(car => car.ownerId)
        ? [{
            '@type': 'ItemList',
            name: heading,
            itemListElement: cars.filter(car => car.ownerId).map((car, index) => ({
              '@type': 'ListItem',
              position: index + 1,
              url: `${SITE_URL}/car/${car.id}`,
            })),
          }]
        : []),
    ],
  };

  return (
    <article className="app-container py-6 sm:py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <nav aria-label="Putanja" className="mb-4 flex flex-wrap items-center gap-2 text-xs text-app-muted">
        <Link href="/" className="-my-2 py-2 hover:text-app-primary">Početna</Link>
        <span aria-hidden="true">/</span>
        <Link href="/zamena-auta" className="-my-2 py-2 hover:text-app-primary">Zamena automobila</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{page.name}</span>
      </nav>

      <header className="max-w-3xl">
        <h1 className="app-page-title text-app-primary">{heading}</h1>
        {seoIntro(page).map(paragraph => (
          <p key={paragraph} className="mt-4 text-base leading-relaxed text-app-secondary">{paragraph}</p>
        ))}
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/?intent=add-car" className="btn-primary text-[16px] min-h-[48px] px-5">Dodaj svoj auto</Link>
          <Link href="/search" className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-surface bg-card-surface px-5 text-[16px] font-semibold text-app-primary hover:bg-hover-surface">
            Svi oglasi<ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </header>

      <section aria-labelledby="oglasi" className="mt-10">
        <h2 id="oglasi" className="font-heading text-2xl font-bold text-app-primary sm:text-3xl">
          {page.kind === 'city' ? `Automobili za zamenu ${page.locative}` : `${page.name} automobili za zamenu`}
        </h2>
        {cars.length ? (
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cars.map(car => <MarketplaceV13Card key={car.id} car={car} />)}
          </div>
        ) : (
          <div className="mt-5 rounded-2xl border border-surface bg-card-surface p-6">
            <p className="text-base font-semibold text-app-primary">Trenutno nema oglasa {page.kind === 'city' ? page.locative : `za ${page.name}`}.</p>
            <p className="mt-2 text-sm leading-relaxed text-app-secondary">
              Budi prvi: dodaj svoj auto, pa će ga videti svi koji traže zamenu. U međuvremenu pogledaj oglase iz cele Srbije.
            </p>
            <Link href="/search" className="mt-4 inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-brand-text underline underline-offset-4">Pogledaj sve oglase</Link>
          </div>
        )}
      </section>

      <section aria-labelledby="kako" className="mt-12 max-w-3xl">
        <h2 id="kako" className="font-heading text-2xl font-bold text-app-primary sm:text-3xl">Kako izgleda zamena na AutoTrampi</h2>
        <ol className="mt-5 grid gap-3 sm:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className="rounded-2xl border border-surface bg-card-surface p-4">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-dark font-heading text-base font-bold text-brand-dark-primary" aria-hidden="true">{index + 1}</span>
              <h3 className="mt-3 text-base font-semibold text-app-primary">{step.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-app-secondary">{step.text}</p>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm leading-relaxed text-app-secondary">
          Pre dogovora proveri vlasništvo, stanje vozila i uslove doplate. Saveti su na stranici{' '}
          <Link href="/safety" className="font-semibold text-brand-text underline underline-offset-4">Bezbedna zamena</Link>.
        </p>
      </section>

      <section aria-labelledby="jos" className="mt-12">
        <h2 id="jos" className="font-heading text-xl font-bold text-app-primary">{page.kind === 'city' ? 'Zamena automobila u drugim gradovima' : 'Zamena drugih marki'}</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {related.filter(item => item.slug !== page.slug).map(item => (
            <li key={item.slug}><Link href={`/zamena-auta/${item.slug}`} className="inline-flex min-h-[40px] items-center rounded-lg border border-surface bg-card-surface px-4 text-sm font-medium text-app-secondary hover:bg-hover-surface hover:text-app-primary">{item.name}</Link></li>
          ))}
        </ul>
        <h2 className="mt-8 font-heading text-xl font-bold text-app-primary">{page.kind === 'city' ? 'Zamena po marki' : 'Zamena po gradu'}</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {other.map(item => (
            <li key={item.slug}><Link href={`/zamena-auta/${item.slug}`} className="inline-flex min-h-[40px] items-center rounded-lg border border-surface bg-card-surface px-4 text-sm font-medium text-app-secondary hover:bg-hover-surface hover:text-app-primary">{item.name}</Link></li>
          ))}
        </ul>
      </section>
    </article>
  );
}
