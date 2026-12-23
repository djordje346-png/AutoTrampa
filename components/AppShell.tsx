'use client';

import { Suspense } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { useAppPathname } from '@/hooks/use-app-pathname';
import AuthOverlay from '@/components/AuthOverlay';
import Footer from '@/components/Footer';
import { DesktopFooter } from '@/components/DesktopFooter';
import { Toaster } from '@/components/ui/sonner';
import PhoneGateHost from '@/components/PhoneGateHost';
import PublicHeader from '@/components/PublicHeader';

/**
 * Browsing is public: listings render on the server so they can be shared and
 * indexed. Sign-in is asked for at the moment an action needs an identity —
 * see `requireAuth` in use-auth — not as a wall in front of the app.
 */
export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = useAppPathname();
  const { promptOpen, isLoggedIn, mounted: authReady, requireAuth } = useAuth();
  const isPublicLanding = pathname === '/' && !isLoggedIn;
  const isPublicSearch = pathname === '/search' && !isLoggedIn;
  const isListing = pathname.startsWith('/car/');
  const isPublicListing = isListing && !isLoggedIn;
  // Account screens use the app navigation; everything else (help, safety,
  // /zamena, SEO pages and any unknown address, so the 404 too) is public.
  const isAppRoute = pathname === '/' || ['/garage', '/messages', '/profile', '/saved', '/search', '/car/', '/auth'].some((prefix) => pathname.startsWith(prefix));
  const isLegalPage = !isAppRoute;
  const isPublicLegalPage = isLegalPage && !isLoggedIn;
  // Personal screens seen by a guest: the public header on desktop, the bottom bar on phones.
  const isGuestAccountPage = !isLoggedIn && ['/garage', '/messages', '/profile', '/saved'].some((prefix) => pathname.startsWith(prefix));
  const hasPublicHeader = authReady && (isPublicSearch || isPublicListing || isPublicLegalPage || isGuestAccountPage);
  const hasDesktopAppNavigation = authReady && !isPublicLanding && (!hasPublicHeader || isGuestAccountPage);

  return (
    <div className={`theme-atmosphere ${hasDesktopAppNavigation ? 'app-navigation-shell' : ''} ${hasDesktopAppNavigation && !isLoggedIn ? 'app-navigation-signed-out' : ''} flex min-h-screen w-full flex-col text-app-primary dark:text-app-primary`}>
      <a
        href="#sadrzaj"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[200] focus:rounded-lg focus:bg-brand-500 focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-on-accent"
      >
        Preskoči na sadržaj
      </a>

      {hasDesktopAppNavigation && <Suspense fallback={null}><Footer hideDesktopHeader={isGuestAccountPage} /></Suspense>}
      {!authReady && (isListing || pathname === '/search' || isLegalPage) && <div aria-label="Učitavanje navigacije" className="h-16 border-b border-brand-dark bg-brand-dark lg:h-[72px]" />}
      {hasPublicHeader && (
          <PublicHeader
            desktopOnly={isGuestAccountPage}
            onAddCar={() => requireAuth('Prijavi se i dodaj svoj oglas', undefined, '/?intent=add-car')}
            onSignIn={() => requireAuth('Prijavi se na AutoTrampu', undefined, undefined, 'login')}
            onRegister={() => requireAuth('Napravi AutoTrampa nalog', undefined, undefined, 'register')}
          />
      )}
      <main id="sadrzaj" className={`w-full flex-1 ${isPublicLanding ? 'pb-0' : isPublicSearch || isPublicListing || isPublicLegalPage ? 'pb-8' : 'pb-28 md:pb-24 lg:pb-8'} ${hasDesktopAppNavigation ? (isLoggedIn ? 'pt-16 lg:pt-[72px]' : isGuestAccountPage ? '' : 'lg:pt-[72px]') : ''} ${isPublicSearch ? 'public-search-content' : ''}`}>
        {children}
      </main>

      {!isPublicLanding && <DesktopFooter showOnMobile={isLegalPage} />}

      {promptOpen && <AuthOverlay />}
      <PhoneGateHost />
      <Toaster />
    </div>
  );
}
