'use client';

import { useCallback, useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Car } from '@/types';
import { PUBLIC_DEMO_CARS } from '@/lib/cars';
import { useMarketplace } from '@/hooks/use-marketplace';
import { useAuth } from '@/hooks/use-auth';
import CarForm from '@/components/CarForm';
import { TradeOfferSheet } from '@/components/TradeOfferSheet';
import PublicLanding from '@/components/PublicLanding';
import { MobilePreferences } from '@/components/MobilePreferences';
import { useFeedState } from '@/components/feed/use-feed-state';
import { FeedHeader } from '@/components/feed/FeedHeader';
import { FeedNotices } from '@/components/feed/FeedNotices';
import { FeedFilterSheet } from '@/components/feed/FeedFilterSheet';
import { FeedSwipeView } from '@/components/feed/FeedSwipeView';
import { FeedGrid } from '@/components/feed/FeedGrid';

/**
 * Supabase (@supabase/ssr) keeps the session in an `sb-<ref>-auth-token` cookie,
 * possibly chunked. Its presence is a cheap, synchronous hint that the visitor
 * is probably signed in, read before the real session check finishes.
 */
function hasAuthCookieHint(): boolean {
  if (typeof document === 'undefined') return false;
  return /(?:^|;\s*)sb-[^=]+-auth-token/.test(document.cookie);
}

/**
 * What the server renders for `/`. `useSearchParams` makes the feed bail out to
 * client rendering, so the Suspense fallback is the only HTML crawlers and link
 * previews ever see: it is the full public landing with server-fetched listings,
 * not a loading line. Actions go through the normal sign-in prompt.
 */
export function LandingFallback({ initialCars }: { initialCars: Car[] }) {
  const { requireAuth } = useAuth();
  return (
    <PublicLanding
      cars={[...initialCars, ...PUBLIC_DEMO_CARS]}
      listingsReady
      onAddCar={() => { requireAuth('Prijavi se i dodaj svoj oglas', undefined, '/?intent=add-car'); }}
      onSignIn={() => requireAuth('Prijavi se na AutoTrampu', undefined, undefined, 'login')}
      onRegister={() => requireAuth('Napravi AutoTrampa nalog', undefined, undefined, 'register')}
    />
  );
}

export default function FeedClient({ initialCars }: { initialCars: Car[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const { isLoggedIn, mounted: authReady, requireAuth } = useAuth();
  const { cars: marketplaceCars, ready: marketplaceReady } = useMarketplace(authReady);
  const [pendingAddCar, setPendingAddCar] = useState(false);
  const [likelySignedIn] = useState(hasAuthCookieHint);
  // Until the live query answers, the landing shows the listings the server
  // already fetched, so it never starts out emptier than the HTML it replaced.
  const landingCars = marketplaceReady ? marketplaceCars : [...initialCars, ...PUBLIC_DEMO_CARS];

  const resumeAddCar = useCallback(() => setPendingAddCar(true), []);
  const handlePublicAddCar = useCallback(() => {
    if (requireAuth('Prijavi se i dodaj svoj oglas', resumeAddCar, '/?intent=add-car')) resumeAddCar();
  }, [requireAuth, resumeAddCar]);
  const handlePendingAddCarHandled = useCallback(() => setPendingAddCar(false), []);

  useEffect(() => {
    if (!authReady || typeof window === 'undefined') return;

    const url = new URL(window.location.href);
    const pendingIntent = url.searchParams.get('intent');
    const hasCallbackStatus = url.searchParams.has('auth');
    if (pendingIntent !== 'add-car' && !hasCallbackStatus) return;

    if (pendingIntent === 'add-car' && isLoggedIn) setPendingAddCar(true);
    url.searchParams.delete('intent');
    url.searchParams.delete('auth');
    const cleanUrl = `${url.pathname}${url.search}${url.hash}`;
    router.replace(cleanUrl, { scroll: false });
  }, [authReady, isLoggedIn, params, router]);

  // Signed-out visitors (and crawlers) keep seeing the server-rendered landing
  // while the session check runs; only a likely-signed-in visitor gets the
  // spinner, so the feed does not flash the landing before replacing it.
  if (!authReady && !likelySignedIn) {
    return (
      <PublicLanding
        cars={landingCars}
        listingsReady
        onAddCar={handlePublicAddCar}
        onSignIn={() => requireAuth('Prijavi se na AutoTrampu', undefined, undefined, 'login')}
        onRegister={() => requireAuth('Napravi AutoTrampa nalog', undefined, undefined, 'register')}
      />
    );
  }

  if (!authReady) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-card-surface" role="status" aria-label="Učitavanje početne stranice">
        <span className="h-8 w-8 animate-spin rounded-full border-2 border-surface border-t-brand-500" />
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <PublicLanding
        cars={landingCars}
        listingsReady={marketplaceReady || initialCars.length > 0}
        onAddCar={handlePublicAddCar}
        onSignIn={() => requireAuth('Prijavi se na AutoTrampu', undefined, undefined, 'login')}
        onRegister={() => requireAuth('Napravi AutoTrampa nalog', undefined, undefined, 'register')}
      />
    );
  }

  return (
    <AuthenticatedFeed
      marketplaceCars={marketplaceCars}
      marketplaceReady={marketplaceReady}
      pendingAddCar={pendingAddCar}
      onPendingAddCarHandled={handlePendingAddCarHandled}
    />
  );
}

function AuthenticatedFeed(props: {
  marketplaceCars: Car[];
  marketplaceReady: boolean;
  pendingAddCar: boolean;
  onPendingAddCarHandled: () => void;
}) {
  const feed = useFeedState(props);
  const { selectedCar, mounted, offerCar, setOfferCar, showAddForm, setShowAddForm, newCarPreferencesId, setNewCarPreferencesId, handleAddCar } = feed;

  if (!mounted) {
    return (
      <div role="status" aria-label="Učitavam garažu">
        <div className="h-[220px] bg-brand-dark lg:h-[196px]" />
        <div className="app-container">
          <div className="relative -mt-6 h-[62px] rounded-2xl border border-surface bg-card-surface" />
          <div className="mt-9 grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3 desktop:grid-cols-4">
            {[0, 1, 2, 3].map((item) => (
              <div key={item} className="aspect-[3/4] animate-pulse rounded-xl border border-surface bg-card-surface sm:aspect-[4/5]" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      <FeedHeader feed={feed} />
      <FeedNotices feed={feed} />
      <FeedFilterSheet feed={feed} />
      <FeedSwipeView feed={feed} />
      <FeedGrid feed={feed} />

      {/* CarForm renders its own full-screen portal — no sheet wrapper. */}
      {showAddForm && (
        <CarForm onSave={handleAddCar} onCancel={() => setShowAddForm(false)} />
      )}

      {newCarPreferencesId && selectedCar?.id === newCarPreferencesId && (
        <MobilePreferences key={newCarPreferencesId} hasGarageCar autoOpen hideTrigger onDismiss={() => setNewCarPreferencesId(null)} />
      )}

      <TradeOfferSheet car={offerCar} myCar={selectedCar} onClose={() => setOfferCar(null)} />
    </div>
  );
}
