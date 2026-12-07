import { Suspense } from 'react';
import { fetchRecentListings } from '@/lib/listings';
import FeedClient, { LandingFallback } from './FeedClient';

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
    <Suspense fallback={<LandingFallback initialCars={initialCars} />}>
      <FeedClient initialCars={initialCars} />
    </Suspense>
  );
}
