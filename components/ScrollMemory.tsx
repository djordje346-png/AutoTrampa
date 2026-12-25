'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

const GIVE_UP_AFTER = 4000;
const SETTLED_AFTER = 800;
const USER_TOOK_OVER = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;

/**
 * "Nazad" returns to the listing you left, not to the top.
 *
 * The browser restores the position once, at the moment of navigation. Signed-in
 * lists are still short then (garage and terms are loading), so it lands too high.
 * This waits for the page to be tall enough, and stops as soon as the user touches it.
 */
export function ScrollMemory() {
  const pathname = usePathname();
  const positions = useRef(new Map<string, number>());
  const target = useRef<number | null>(null);
  const lastPath = useRef(pathname);

  useEffect(() => {
    const key = () => window.location.pathname + window.location.search;
    const onScroll = () => {
      if (target.current === null) positions.current.set(key(), window.scrollY);
    };
    const onPop = () => {
      // Paging within one screen is the list's own business.
      if (window.location.pathname === lastPath.current) return;
      target.current = positions.current.get(key()) ?? null;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('popstate', onPop);
    };
  }, []);

  useEffect(() => {
    lastPath.current = pathname;
    const wanted = target.current;
    if (wanted === null) return;

    const started = performance.now();
    let reached: number | null = null;
    let frame = 0;
    const stop = () => {
      cancelAnimationFrame(frame);
      USER_TOOK_OVER.forEach((name) => window.removeEventListener(name, stop));
      target.current = null;
    };
    const tick = () => {
      const now = performance.now();
      if (document.documentElement.scrollHeight - window.innerHeight >= wanted - 1) {
        if (Math.abs(window.scrollY - wanted) > 1) window.scrollTo({ top: wanted, behavior: 'instant' });
        reached ??= now;
      }
      if (now - started > GIVE_UP_AFTER || (reached !== null && now - reached > SETTLED_AFTER)) stop();
      else frame = requestAnimationFrame(tick);
    };
    USER_TOOK_OVER.forEach((name) => window.addEventListener(name, stop, { passive: true }));
    frame = requestAnimationFrame(tick);
    return stop;
  }, [pathname]);

  return null;
}
