'use client';

import { Flame, LayoutGrid } from 'lucide-react';
import { useFeedView } from '@/hooks/use-feed-view';

const VIEWS = [
  { value: 'grid', label: 'Lista', icon: LayoutGrid },
  { value: 'swipe', label: 'Svajp', icon: Flame },
] as const;

/** Same listings, two ways to look at them. The only way in and out of Svajp inside the app. */
export function ViewSwitch({ onLeaveSwipe }: { onLeaveSwipe?: () => void }) {
  const { viewMode, setViewMode } = useFeedView();
  return (
    <div role="group" aria-label="Prikaz oglasa" className="inline-flex shrink-0 gap-1 rounded-xl border border-surface bg-elevated p-[3px]">
      {VIEWS.map(({ value, label, icon: Icon }) => (
        <button key={value} type="button" aria-pressed={viewMode === value} onClick={() => {
          if (viewMode === value) return;
          if (value === 'grid' && onLeaveSwipe) onLeaveSwipe();
          else setViewMode(value);
        }}
          className={`control-focus flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 text-[13px] font-semibold transition-colors ${viewMode === value ? 'bg-control text-control-foreground' : 'text-app-secondary hover:bg-hover-surface hover:text-app-primary'}`}>
          <Icon size={16} strokeWidth={2.2} aria-hidden="true" />{label}
        </button>
      ))}
    </div>
  );
}
