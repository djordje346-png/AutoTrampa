'use client';

import { useEffect, useState } from 'react';
import { Flame, LayoutGrid } from 'lucide-react';
import { useFeedView } from '@/hooks/use-feed-view';

const VIEWS = [
  { value: 'grid', label: 'Lista', icon: LayoutGrid },
  { value: 'swipe', label: 'Svajp', icon: Flame },
] as const;

/** Set by a tap, read by the switch on the screen it opens, so the pill slides only then. */
let justSwitched = false;

/** Same listings, two ways to look at them. The only way in and out of Svajp inside the app. */
export function ViewSwitch({ onLeaveSwipe }: { onLeaveSwipe?: () => void }) {
  const { viewMode, setViewMode } = useFeedView();
  const [slide] = useState(justSwitched);
  useEffect(() => { justSwitched = false; }, []);

  return (
    <div role="group" aria-label="Prikaz oglasa" className="relative isolate grid shrink-0 grid-cols-2 rounded-xl border border-surface bg-elevated p-[3px]">
      <span aria-hidden="true" className={`absolute inset-y-[3px] -z-10 w-[calc(50%-3px)] rounded-lg bg-control ${viewMode === 'swipe' ? 'left-1/2' : 'left-[3px]'} ${slide ? `motion-pill-${viewMode}` : ''}`} />
      {VIEWS.map(({ value, label, icon: Icon }) => (
        <button key={value} type="button" aria-pressed={viewMode === value} onClick={() => {
          if (viewMode === value) return;
          justSwitched = true;
          if (value === 'grid' && onLeaveSwipe) onLeaveSwipe();
          else setViewMode(value);
        }}
          className={`control-focus flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-3 text-[14px] font-semibold transition-colors ${viewMode === value ? 'text-control-foreground' : 'text-app-secondary hover:text-app-primary'}`}>
          <Icon size={16} strokeWidth={2.2} aria-hidden="true" />{label}
        </button>
      ))}
    </div>
  );
}
