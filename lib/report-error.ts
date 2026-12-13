/**
 * Sends a browser error to /api/client-error, where it lands in the Vercel
 * runtime logs. At most a few reports per page load, never the user's data
 * beyond the page path.
 */
let sent = 0;
const MAX_REPORTS = 5;

export function reportClientError(error: unknown, source: string, digest?: string) {
  if (typeof window === 'undefined' || sent >= MAX_REPORTS) return;
  sent += 1;
  const err = error instanceof Error ? error : new Error(typeof error === 'string' ? error : 'Unknown error');
  const body = JSON.stringify({
    source,
    message: err.message.slice(0, 500),
    stack: (err.stack ?? '').slice(0, 2000),
    digest,
    path: window.location.pathname,
  });
  try {
    if (!navigator.sendBeacon?.('/api/client-error', new Blob([body], { type: 'application/json' }))) {
      void fetch('/api/client-error', { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, keepalive: true });
    }
  } catch {
    // Reporting must never throw.
  }
}
