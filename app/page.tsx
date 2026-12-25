import type { Metadata } from 'next';
import { Suspense } from 'react';
import { fetchRecentListings } from '@/lib/listings';
import FeedClient, { LandingFallback } from './FeedClient';
import { SITE_URL } from '@/lib/seo';

/** Who runs the site and what it is, for search engines. */
const HOME_JSON_LD = JSON.stringify({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: SITE_URL,
      name: 'AutoTrampa',
      inLanguage: 'sr-Latn-RS',
      description: 'Platforma za zamenu automobila uz doplatu u Srbiji.',
    },
    {
      '@type': 'Organization',
      '@id': `${SITE_URL}/#organization`,
      name: 'AutoTrampa',
      url: SITE_URL,
      logo: `${SITE_URL}/brand/autotrampa-mark.svg`,
      areaServed: 'RS',
    },
  ],
}).replace(/</g, '\\u003c');

export const metadata: Metadata = { alternates: { canonical: '/' } };

/** Same freshness as a listing page: a new car reaches the landing within a minute. */
export const revalidate = 60;

/** The landing shows a handful; the live feed takes over on the client. */
const SERVER_LISTING_LIMIT = 12;

/**
 * Server shell for `/`. The feed itself is a client view (it reads the URL and
 * the session), so the server's job is to make the first HTML useful: the
 * public landing with real listings, which is what search engines, link
 * previews and slow phones see before the client takes over.
 */
export default async function Page() {
  const initialCars = await fetchRecentListings(SERVER_LISTING_LIMIT);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: HOME_JSON_LD }} />
      <Suspense fallback={<LandingFallback initialCars={initialCars} />}>
        <FeedClient initialCars={initialCars} />
      </Suspense>
    </>
  );
}
