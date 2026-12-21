import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PUBLIC_DEMO_CARS, formatEuro, formatKm } from '@/lib/cars';
import { fetchListing, listingTitle } from '@/lib/listings';
import { bodyLabel, fuelLabel, transmissionLabel } from '@/lib/labels';
import { SITE_URL } from '@/lib/seo';
import type { Car } from '@/types';
import CarDetail from './CarDetail';
import { brandLabel, modelLabel } from '@/lib/car-brands';

/**
 * Server shell for a listing.
 *
 * There are two kinds of listing and the route has to serve both:
 *  - demo cars from `lib/cars.ts`, enumerated at build time;
 *  - real cars in Supabase, which cannot be enumerated because users add them
 *    at any moment.
 *
 * So `dynamicParams` stays true, and the 404 is decided by the lookup instead
 * of by the router: a listing that resolves is rendered (and gets its own
 * metadata), one that does not calls `notFound()`. That is what makes a shared
 * link to a user's own car work while a garbage id still answers a real 404.
 *
 * `cache` deduplicates the lookup, because `generateMetadata` and the page
 * render both need the same listing within one request.
 */
export function generateStaticParams() {
  return PUBLIC_DEMO_CARS.map((car) => ({ id: car.id }));
}

/** One minute: a fresh listing becomes shareable quickly without a rebuild. */
export const revalidate = 60;

/** Next 13.5 requires the prop to be declared when it is destructured. */
interface PageProps {
  params: Promise<{ id: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

const getCar = cache(async (id: string): Promise<Car | null> => {
  const demo = PUBLIC_DEMO_CARS.find((car) => car.id === id);
  if (demo) return demo;
  // Preserve links to the earlier repeated demo examples.
  const legacyDemo = id.startsWith('demo-dodatni-') ? PUBLIC_DEMO_CARS.find(car => car.id === id.slice('demo-dodatni-'.length)) : null;
  if (legacyDemo) return legacyDemo;
  // Everything else has to come from the database; a slug that is not in the
  // seed can never exist there, and the lookup returns null without a request.
  return fetchListing(id);
});

/** Readable city, or '' when the listing left it empty or as a placeholder like "-". */
const listingCity = (car: Car) => (/^[A-Za-zÀ-žА-я]/.test(car.city?.trim() ?? '') ? car.city.trim() : '');

/** "Mazda 6, 2014, 205.500 km, dizel, Novi Sad. Vlasnik ga nudi u zamenu, vrednost 9.700 €. …" without empty parts. */
function listingDescription(car: Car) {
  const facts = [
    `${brandLabel(car.brand)} ${modelLabel(car.model)}`.trim(),
    car.year ? String(car.year) : '',
    car.mileage != null ? formatKm(car.mileage) : '',
    car.specs.fuelType ? fuelLabel(car.specs.fuelType).toLowerCase() : '',
    listingCity(car),
  ].filter(Boolean).join(', ');
  return `${facts}. Vlasnik ga nudi u zamenu, vrednost ${formatEuro(car.price)}. Ponudi svoj auto i vidi doplatu na AutoTrampi.`;
}

/** Structured data for real listings; demo cars are illustrations and get none. */
function listingJsonLd(car: Car) {
  const url = `${SITE_URL}/car/${car.id}`;
  const breadcrumb = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'AutoTrampa', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Oglasi', item: `${SITE_URL}/search` },
      { '@type': 'ListItem', position: 3, name: `${brandLabel(car.brand)} ${modelLabel(car.model)}`, item: url },
    ],
  };
  if (!car.ownerId) return { '@context': 'https://schema.org', '@graph': [breadcrumb] };
  const vehicle: Record<string, unknown> = {
    '@type': 'Car',
    name: listingTitle(car),
    url,
    brand: { '@type': 'Brand', name: car.brand },
    model: car.model,
    description: listingDescription(car),
    image: car.images?.length ? car.images : car.image ? [car.image] : undefined,
    vehicleModelDate: car.year ? String(car.year) : undefined,
    mileageFromOdometer: car.mileage != null ? { '@type': 'QuantitativeValue', value: car.mileage, unitCode: 'KMT' } : undefined,
    fuelType: car.specs.fuelType ? fuelLabel(car.specs.fuelType) : undefined,
    vehicleTransmission: car.specs.transmission ? transmissionLabel(car.specs.transmission) : undefined,
    bodyType: car.bodyType ? bodyLabel(car.bodyType) : undefined,
    color: car.color || undefined,
    offers: {
      '@type': 'Offer',
      url,
      price: car.price,
      priceCurrency: 'EUR',
      availability: car.status === 'traded' ? 'https://schema.org/SoldOut' : 'https://schema.org/InStock',
      areaServed: listingCity(car) || 'Srbija',
    },
  };
  return { '@context': 'https://schema.org', '@graph': [breadcrumb, vehicle] };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const car = await getCar(id);
  if (!car) return { title: 'Oglas nije pronađen' };

  const title = listingTitle(car);
  const description = listingDescription(car);

  return {
    title,
    description,
    alternates: { canonical: `/car/${car.id}` },
    openGraph: {
      title,
      description,
      url: `/car/${car.id}`,
      type: 'article',
      images: car.image ? [{ url: car.image, alt: title }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: car.image ? [car.image] : undefined,
    },
  };
}

export default async function CarPage({ params }: PageProps) {
  const { id } = await params;
  const car = await getCar(id);
  if (!car) notFound();
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(listingJsonLd(car)).replace(/</g, '\\u003c') }} />
      <CarDetail car={car} />
    </>
  );
}
