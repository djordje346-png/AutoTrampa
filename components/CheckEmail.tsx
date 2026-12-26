'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowRight, MailCheck, TriangleAlert } from 'lucide-react';
import type { AuthResult } from '@/hooks/use-auth';

export type CheckEmailKind = 'signup' | 'unconfirmed' | 'reset';

const COOLDOWN = 60;

const COPY: Record<CheckEmailKind, { title: string; before: string; after: string }> = {
  signup: {
    title: 'Još jedan korak: proveri e-mail',
    before: 'Poslali smo link za potvrdu na',
    after: 'Otvori ga i nalog je spreman.',
  },
  unconfirmed: {
    title: 'Potvrdi e-mail adresu',
    before: 'Nalog postoji, ali adresa još nije potvrđena. Link smo ranije poslali na',
    after: 'Ako ga ne nalaziš, pošalji novi.',
  },
  reset: {
    title: 'Proveri e-mail',
    before: 'Ako nalog postoji, link za novu lozinku stiže na',
    after: 'Otvori ga i izaberi novu lozinku.',
  },
};

function inboxFor(email: string): { label: string; href: string } | null {
  const domain = email.split('@')[1]?.toLowerCase() ?? '';
  if (domain === 'gmail.com' || domain === 'googlemail.com') return { label: 'Otvori Gmail', href: 'https://mail.google.com/' };
  if (/^(outlook|hotmail|live|msn)\./.test(domain)) return { label: 'Otvori Outlook', href: 'https://outlook.live.com/mail/' };
  if (/^(yahoo|ymail)\./.test(domain)) return { label: 'Otvori Yahoo Mail', href: 'https://mail.yahoo.com/' };
  return null;
}

interface CheckEmailProps {
  kind: CheckEmailKind;
  email: string;
  onResend: () => Promise<AuthResult>;
  onChangeEmail: () => void;
  onSignIn: () => void;
}

/** Replaces the form once a link is on its way, so the tap visibly did something and the next step is clear. */
export default function CheckEmail({ kind, email, onResend, onChangeEmail, onSignIn }: CheckEmailProps) {
  const copy = COPY[kind];
  const inbox = inboxFor(email);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [readyAt, setReadyAt] = useState(() => (kind === 'unconfirmed' ? 0 : Date.now() + COOLDOWN * 1000));
  const [left, setLeft] = useState(kind === 'unconfirmed' ? 0 : COOLDOWN);
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => { headingRef.current?.focus(); }, []);

  // Counts against the clock: a phone pauses timers while the mail app is open.
  useEffect(() => {
    const update = () => setLeft(Math.max(0, Math.ceil((readyAt - Date.now()) / 1000)));
    update();
    if (readyAt <= Date.now()) return;
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [readyAt]);

  async function resend() {
    if (sending || left > 0) return;
    setSending(true);
    setStatus(null);
    const result = await onResend();
    setSending(false);
    if (result.ok) {
      setReadyAt(Date.now() + COOLDOWN * 1000);
      setStatus({ ok: true, text: 'Poslali smo novi link. Važi samo poslednji.' });
    } else {
      setStatus({ ok: false, text: result.message });
    }
  }

  const secondary = 'min-h-[44px] w-full rounded-xl px-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

  return (
    <div className="text-center">
      <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-tone-positive-surface">
        <MailCheck size={30} className="text-tone-positive" aria-hidden="true" />
      </div>
      <h1 id="auth-dialog-title" ref={headingRef} tabIndex={-1} className="text-balance text-2xl font-bold tracking-tight text-app-primary outline-none">
        {copy.title}
      </h1>
      <p className="mx-auto mt-3 max-w-sm text-base leading-relaxed text-app-secondary">
        {copy.before} <strong className="font-bold text-app-primary [overflow-wrap:anywhere]">{email}</strong>. {copy.after}
      </p>
      <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-app-secondary">
        Nema ga posle minut-dva? Pogledaj i <strong className="font-semibold text-app-primary">neželjenu poštu (spam)</strong>.
      </p>

      {inbox && (
        <a href={inbox.href} target="_blank" rel="noopener noreferrer" className="btn-primary mt-6 min-h-[48px] w-full text-[16px]">
          {inbox.label}
          <ArrowRight size={17} strokeWidth={2.5} aria-hidden="true" />
          <span className="sr-only"> (otvara se u novoj kartici)</span>
        </a>
      )}

      <div className={`${inbox ? 'mt-3' : 'mt-6'} space-y-1`}>
        <button type="button" onClick={() => void resend()} disabled={sending || left > 0} aria-busy={sending}
          className={`${secondary} border border-surface bg-card-surface text-app-primary hover:bg-elevated disabled:cursor-not-allowed disabled:text-app-muted disabled:hover:bg-card-surface`}>
          {sending ? 'Šaljem…' : left > 0 ? <span className="tabular-nums">Pošalji ponovo za {left} s</span> : 'Pošalji link ponovo'}
        </button>
        <div role="status" aria-live="polite">
          {status && (
            <p className={`flex items-start justify-center gap-1.5 py-2 text-sm font-medium leading-relaxed ${status.ok ? 'text-tone-positive' : 'text-tone-negative'}`}>
              {!status.ok && <TriangleAlert size={15} className="mt-1 shrink-0" aria-hidden="true" />}
              {status.text}
            </p>
          )}
        </div>
        <button type="button" onClick={onSignIn} className={`${secondary} text-brand-text hover:underline`}>
          {kind === 'reset' ? 'Nazad na prijavu' : 'Potvrdio sam, prijavi me'}
        </button>
        <button type="button" onClick={onChangeEmail} className={`${secondary} text-app-secondary hover:text-app-primary`}>
          Pogrešna adresa? Izmeni je
        </button>
      </div>
    </div>
  );
}
