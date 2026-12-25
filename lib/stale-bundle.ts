const KEY = 'autotrampa_stale_reload';
const STALE = /ChunkLoadError|Loading (?:CSS )?chunk|dynamically imported module|e\[\w+\] is not a function|undefined \(reading 'call'\)/i;

/**
 * A tab left open across a release can mix old and new script files, and "Pokušaj
 * ponovo" cannot fix that. Reloads once, at most every minute, so a real bug with
 * the same wording never becomes a reload loop. Returns true when reloading.
 */
export function reloadIfStale(error: Error): boolean {
  if (!STALE.test(`${error.name} ${error.message}`)) return false;
  try {
    if (Date.now() - Number(sessionStorage.getItem(KEY) ?? 0) < 60_000) return false;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}
