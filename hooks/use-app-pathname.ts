'use client';

import { usePathname } from 'next/navigation';

/**
 * usePathname, with the home page always reported as "/".
 *
 * When Vercel regenerates the ISR copy of `/`, the server render sees the path
 * as "/index" while the browser sees "/". Anything that branches on the home
 * path (the shell's footer and padding, the active nav link) then renders one
 * thing on the server and another in the browser, which is React error 418.
 */
export function useAppPathname(): string {
  const pathname = usePathname() ?? '/';
  return pathname === '/index' ? '/' : pathname;
}
