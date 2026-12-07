import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PUBLIC_DEMO_CARS, formatEuro, formatKm } from '@/lib/cars';
import { fetchListing, listingTitle } from '@/lib/listings';
import { fuelLabel } from '@/lib/labels';
import type { Car } from '@/types';
import CarDetail from './CarDetail';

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

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const car = await getCar(id);
  if (!car) return { title: 'Oglas nije pronađen' };

  const title = listingTitle(car);
  const description = `${title} · ${formatEuro(car.price)} · ${formatKm(car.mileage)} · ${fuelLabel(car.specs.fuelType)} · ${car.city}. Ponudi zamenu na AutoTrampi.`;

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
  return <CarDetail car={car} />;
}
