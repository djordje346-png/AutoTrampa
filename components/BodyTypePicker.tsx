'use client';

import { useEffect, useRef } from 'react';
import { Check } from 'lucide-react';
import type { BodyType } from '@/types';
import { BODY_TYPES } from '@/lib/body-types';
import { BodyTypeSilhouette } from '@/components/BodyTypeSilhouette';

interface BodyTypePickerProps {
  value: BodyType | '';
  onChange: (value: BodyType) => void;
  error?: string;
  variant?: 'form' | 'filter' | 'compact' | 'panel';
  required?: boolean;
  labelledBy?: string;
  ariaLabel?: string;
}

const LAYOUTS = {
  form: {
    group: 'flex gap-2 overflow-x-auto overscroll-x-contain px-1 pb-2 pt-1 [scrollbar-width:thin] lg:grid lg:grid-cols-9 lg:overflow-visible lg:px-0 lg:pb-0 lg:pt-0',
    button: 'min-h-[44px] shrink-0 flex-row gap-2 rounded-lg px-3 py-1.5 lg:min-h-[66px] lg:flex-col lg:gap-0.5 lg:rounded-xl lg:px-1 lg:py-1.5',
    silhouette: 'h-5 w-[52px] shrink-0 lg:h-7 lg:w-[76px] lg:max-w-full',
    label: 'text-xs lg:flex lg:min-h-[24px] lg:items-center lg:justify-center lg:text-xs lg:leading-4',
    check: 'hidden lg:flex',
  },
  filter: {
    group: 'scrollbar-hide flex w-full min-w-0 max-w-full snap-x snap-proximity gap-1.5 overflow-x-auto overflow-y-hidden overscroll-x-contain pb-1 pt-0.5 [-webkit-overflow-scrolling:touch] lg:grid lg:grid-cols-3 lg:overflow-visible',
    button: 'min-h-[70px] w-[100px] shrink-0 snap-start flex-col gap-1 rounded-lg px-1.5 py-1.5 lg:w-auto',
    silhouette: 'h-7 w-[72px] max-w-full shrink-0',
    label: 'text-xs leading-4',
    check: 'flex',
  },
  panel: {
    group: 'scrollbar-hide -mx-3 flex gap-2 overflow-x-auto overscroll-x-contain px-3 py-0.5 lg:mx-0 lg:grid lg:grid-cols-9 lg:overflow-visible lg:px-0',
    button: 'min-h-[76px] w-[96px] shrink-0 flex-col gap-1 rounded-lg px-1 py-2 lg:w-auto',
    silhouette: 'h-7 w-[68px] max-w-full shrink-0',
    label: 'text-xs leading-4',
    check: 'hidden',
  },
  compact: {
    group: 'grid grid-cols-3 gap-1.5',
    button: 'min-h-[60px] flex-col gap-0.5 rounded-lg px-0.5 py-1',
    silhouette: 'h-6 w-[64px] max-w-full shrink-0',
    label: 'text-xs leading-4',
    check: 'hidden',
  },
};

export function BodyTypePicker({
  value,
  onChange,
  error,
  variant = 'form',
  required = variant === 'form',
  labelledBy = variant === 'form' ? 'car-body-type-label' : undefined,
  ariaLabel = 'Karoserija',
}: BodyTypePickerProps) {
  const group = useRef<HTMLDivElement>(null);
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  const isForm = variant === 'form';
  const layout = LAYOUTS[variant];
  const selectedStyle = isForm
    ? 'border-brand-500 bg-brand-soft text-app-primary'
    : 'border-control bg-control text-control-foreground hover:bg-control-hover';
  const unselectedStyle = isForm
    ? 'border-surface bg-card-surface text-app-primary hover:border-brand-500/60 hover:bg-elevated'
    : 'border-surface bg-card-surface text-app-primary hover:border-control/60 hover:bg-elevated';
  const focusStyle = isForm ? 'focus-visible:ring-secondary-accent' : 'control-focus focus-visible:ring-control-ring';

  useEffect(() => {
    const container = group.current;
    const selected = buttons.current[BODY_TYPES.findIndex((type) => type.value === value)];
    if (variant === 'compact' || !container || !selected || container.scrollWidth <= container.clientWidth) return;

    const bounds = container.getBoundingClientRect();
    const selection = selected.getBoundingClientRect();
    if (selection.left < bounds.left) container.scrollLeft += selection.left - bounds.left;
    else if (selection.right > bounds.right) container.scrollLeft += selection.right - bounds.right;
  }, [value, variant]);

  return (
    <div
      ref={group}
      role={isForm ? 'radiogroup' : 'group'}
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : ariaLabel}
      aria-describedby={error ? 'car-body-type-error' : undefined}
      aria-required={isForm ? required : undefined}
      aria-invalid={error ? true : undefined}
      className={layout.group}
    >
      {BODY_TYPES.map(({ value: type, label }, index) => {
        const active = value === type;
        return (
          <button
            key={type}
            type="button"
            role={isForm ? 'radio' : undefined}
            aria-checked={isForm ? active : undefined}
            aria-pressed={isForm ? undefined : active}
            tabIndex={isForm ? (active || (!value && index === 0) ? 0 : -1) : 0}
            ref={(element) => { buttons.current[index] = element; }}
            onClick={() => onChange(type)}
            onKeyDown={isForm ? (event) => {
              const nextIndex = event.key === 'ArrowRight' || event.key === 'ArrowDown'
                ? (index + 1) % BODY_TYPES.length
                : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
                  ? (index - 1 + BODY_TYPES.length) % BODY_TYPES.length
                  : event.key === 'Home'
                    ? 0
                    : event.key === 'End'
                      ? BODY_TYPES.length - 1
                      : -1;

              if (nextIndex >= 0) {
                event.preventDefault();
                onChange(BODY_TYPES[nextIndex].value);
                buttons.current[nextIndex]?.focus();
                buttons.current[nextIndex]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
              }
            } : undefined}
            className={`relative flex min-w-0 items-center justify-center border text-center transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-offset-card-surface ${focusStyle} ${layout.button} ${active ? selectedStyle : unselectedStyle}`}
          >
            {active && (
              <span className={`absolute right-1 top-1 h-3.5 w-3.5 items-center justify-center rounded-full ${isForm ? 'bg-brand-500 text-on-accent' : 'bg-control-thumb text-control'} ${layout.check}`} aria-hidden="true">
                <Check size={9} strokeWidth={3} />
              </span>
            )}
            <BodyTypeSilhouette type={type} className={layout.silhouette} />
            <span className={`max-w-full font-medium ${layout.label}`}>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
