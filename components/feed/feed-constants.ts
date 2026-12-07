/** Constants shared by the feed screen and its parts. */
import { type SearchFilters } from '@/hooks/use-search-prefs';

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Quick trade filter in the feed header; the full set lives in the sidebar. */
export const TRADE_FILTERS: { key: SearchFilters['trade']; label: string }[] = [
  { key: 'all', label: 'Sve' },
  { key: 'similar', label: 'Slična vrednost' },
  { key: 'cheaper', label: 'Doplata tebi' },
  { key: 'expensive', label: 'Ja doplaćujem' },
];
