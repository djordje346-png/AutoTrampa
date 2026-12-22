import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight } from 'lucide-react';
import { formatEuro } from '@/lib/cars';
import type { TradeLabel } from '@/lib/trade';

const TONE_STYLES = {
  'they-add': {
    Icon: ArrowDownLeft,
    backgroundClass: 'bg-[#15803D]',
  },
  'you-add': {
    Icon: ArrowUpRight,
    backgroundClass: 'bg-[#DC2626]',
  },
  even: {
    Icon: ArrowLeftRight,
    backgroundClass: 'bg-[#2563EB]',
  },
} as const;

const SOFT = {
  'they-add': 'bg-tone-positive-surface text-tone-positive',
  'you-add': 'bg-tone-negative-surface text-tone-negative',
  even: 'bg-tone-info-surface text-tone-info',
} as const;

interface TradeBadgeProps {
  trade: TradeLabel;
  compact?: boolean;
  /** `soft` is the pale pill beside the price on a listing card. */
  variant?: 'default' | 'photo' | 'card' | 'soft';
  className?: string;
}

/** Shared, active-car-relative trade state badge for feed, search and offers. */
export default function TradeBadge({ trade, compact = false, variant = 'default', className = '' }: TradeBadgeProps) {
  const { Icon, backgroundClass } = TONE_STYLES[trade.tone];
  const isPhotoBadge = variant === 'card' || variant === 'photo';
  const label = compact ? trade.short : isPhotoBadge && trade.tone !== 'even'
    ? `${trade.tone === 'you-add' ? 'Doplata' : 'Dobijaš'} ${formatEuro(Math.abs(trade.diff))}`
    : trade.label;

  if (variant === 'soft') {
    return (
      <span className={`max-w-full whitespace-nowrap rounded-md px-2.5 py-1.5 text-[13px] font-extrabold leading-none tabular-nums ${SOFT[trade.tone]} ${className}`}>
        {trade.label}
      </span>
    );
  }

  // The doplata is AutoTrampa's signature: always a small plate (square
  // corners, inner rule, condensed figures), the same on every screen.
  return (
    <span
      className={`inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-[4px] font-display font-bold leading-none text-white shadow-[0_2px_8px_rgba(0,0,0,0.2)] ring-1 ring-inset ring-white/35 ${backgroundClass} ${
        isPhotoBadge ? 'min-h-[28px] px-2.5 py-1 text-[15px]' : compact ? 'px-1.5 py-1 text-[12px]' : 'px-2.5 py-1.5 text-[14px]'
      } ${className}`}
      aria-label={trade.label}
      title={trade.label}
    >
      <Icon size={isPhotoBadge ? 13 : compact ? 11 : 13} strokeWidth={2.6} className="shrink-0 text-white" aria-hidden="true" />
      <span className="min-w-0 truncate tabular-nums tracking-[0.01em]">{label}</span>
    </span>
  );
}
