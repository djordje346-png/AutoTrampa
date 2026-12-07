import type { MetadataRoute } from 'next';
import { PUBLIC_DEMO_CARS } from '@/lib/cars';
import { fetchRecentListings } from '@/lib/listings';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://autotrampa.vercel.app';

/** Rebuilt hourly, so new user listings reach search engines without a deploy. */
export const revalidate = 3600;

/** Well above today's volume; Google accepts up to 50,000 URLs per sitemap. */
const SITEMAP_LISTING_LIMIT = 5000;

/** Only the publicly browsable surface — the personal screens are noindex. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const realCars = await fetchRecentListings(SITEMAP_LISTING_LIMIT);
  const listingUrl = (id: string) => ({
    url: `${siteUrl}/car/${id}`,
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  });

  return [
    { url: siteUrl, lastModified: now, changeFrequency: 'daily', priority: 1 },
    { url: `${siteUrl}/search`, lastModified: now, changeFrequency: 'daily', priority: 0.8 },
    { url: `${siteUrl}/terms`, lastModified: new Date('2026-11-04'), changeFrequency: 'yearly', priority: 0.3 },
    { url: `${siteUrl}/privacy`, lastModified: new Date('2026-11-04'), changeFrequency: 'yearly', priority: 0.3 },
    ...realCars.map((car) => listingUrl(car.id)),
    ...PUBLIC_DEMO_CARS.map((car) => listingUrl(car.id)),
  ];
}
