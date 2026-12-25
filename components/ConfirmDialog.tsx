'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { TriangleAlert } from 'lucide-react';

interface ConfirmDialogProps {
  title: string;
  children: React.ReactNode;
  confirmLabel: string;
  /** Red for what cannot be undone, brand orange otherwise. */
  tone?: 'danger' | 'primary';
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

/** One confirmation for the whole app. Focus starts on "Odustani", Escape cancels, a second tap is ignored. */
export function ConfirmDialog({ title, children, confirmLabel, tone = 'danger', onConfirm, onCancel }: ConfirmDialogProps) {
  const titleId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);
  const [busy, setBusy] = useState(false);
  const cancel = useRef(onCancel);
  useEffect(() => { cancel.current = busy ? () => {} : onCancel; });

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    cancelRef.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') cancel.current();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      opener?.focus?.({ preventScroll: true });
    };
  }, []);

  async function confirm() {
    if (busy) return;
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="alertdialog" aria-modal="true" aria-labelledby={titleId}>
      <div className="app-scrim motion-scrim absolute inset-0" onClick={() => cancel.current()} aria-hidden="true" />
      <div className="motion-dialog relative w-full max-w-sm rounded-2xl border border-surface bg-card-surface p-6 shadow-2xl">
        {tone === 'danger' && (
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-tone-negative-surface">
            <TriangleAlert size={22} className="text-tone-negative" aria-hidden="true" />
          </div>
        )}
        <h3 id={titleId} className="text-center text-base font-bold text-app-primary">{title}</h3>
        <p className="mt-2 text-center text-sm leading-relaxed text-app-secondary">{children}</p>
        <div className="mt-6 flex gap-2">
          <button ref={cancelRef} type="button" onClick={onCancel} disabled={busy}
            className="control-focus min-h-[44px] flex-1 rounded-xl bg-elevated px-3 text-sm font-semibold text-app-primary transition-colors hover:bg-hover-surface">
            Odustani
          </button>
          <button type="button" onClick={() => void confirm()} disabled={busy} aria-busy={busy}
            className={tone === 'danger'
              ? 'control-focus min-h-[44px] flex-1 rounded-xl bg-tone-negative px-3 text-sm font-bold text-on-tone-negative transition-opacity hover:opacity-90 disabled:opacity-60'
              : 'btn-primary min-h-[44px] flex-1 text-sm'}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
