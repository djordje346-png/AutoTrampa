'use client';

import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/hooks/use-auth';

/**
 * With a client ID, Google's own button signs in from this site, so Google names
 * autotrampa.rs. Without one (or if its script is blocked) the redirect button
 * is used, which names the database's address.
 */
const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
const SCRIPT = 'https://accounts.google.com/gsi/client?hl=sr-Latn';

type GoogleId = {
  initialize: (options: { client_id: string; nonce: string; callback: (response: { credential: string }) => void }) => void;
  renderButton: (parent: HTMLElement, options: Record<string, string | number>) => void;
};
const googleId = () => (window as unknown as { google?: { accounts?: { id?: GoogleId } } }).google?.accounts?.id;

let script: Promise<void> | null = null;
function loadScript() {
  if (googleId()) return Promise.resolve();
  script ??= new Promise<void>((resolve, reject) => {
    const tag = document.createElement('script');
    tag.src = SCRIPT;
    tag.async = true;
    tag.onload = () => resolve();
    tag.onerror = () => { script = null; tag.remove(); reject(new Error('gsi')); };
    document.head.appendChild(tag);
  });
  return script;
}

/** Google gets the hash, Supabase the raw value: a stolen token cannot be replayed. */
async function createNonce() {
  const raw = Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, '0')).join('');
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
  return { raw, hashed: Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('') };
}

export default function GoogleSignInButton() {
  const [blocked, setBlocked] = useState(false);
  return CLIENT_ID && !blocked ? <OwnDomainButton clientId={CLIENT_ID} onBlocked={() => setBlocked(true)} /> : <RedirectButton />;
}

function OwnDomainButton({ clientId, onBlocked }: { clientId: string; onBlocked: () => void }) {
  const { signInWithGoogleToken } = useAuth();
  const holder = useRef<HTMLDivElement>(null);
  const [error, setError] = useState('');
  const blockedRef = useRef(onBlocked);
  blockedRef.current = onBlocked;

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [nonce] = await Promise.all([createNonce(), loadScript()]);
        const google = googleId();
        const parent = holder.current;
        if (cancelled || !google || !parent) return;
        google.initialize({
          client_id: clientId,
          nonce: nonce.hashed,
          callback: ({ credential }) => {
            setError('');
            void signInWithGoogleToken(credential, nonce.raw).then(result => { if (!result.ok) setError(result.message); });
          },
        });
        google.renderButton(parent, {
          type: 'standard', size: 'large', text: 'continue_with', shape: 'rectangular', logo_alignment: 'center', locale: 'sr-Latn',
          theme: document.documentElement.classList.contains('dark') ? 'filled_black' : 'outline',
          width: Math.min(400, Math.round(parent.clientWidth)),
        });
      } catch {
        if (!cancelled) blockedRef.current();
      }
    })();
    return () => { cancelled = true; };
  }, [clientId, signInWithGoogleToken]);

  return (
    <div className="space-y-2">
      {/* Google draws a light frame around its button, so the holder keeps a light scheme. */}
      <div ref={holder} className="flex min-h-[44px] w-full justify-center [color-scheme:light]" />
      {error && <p role="alert" className="text-center text-xs text-tone-negative">{error}</p>}
    </div>
  );
}

function RedirectButton() {
  const { signInWithGoogle } = useAuth();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function handleSignIn() {
    setPending(true);
    setError('');
    const result = await signInWithGoogle();
    if (!result.ok) {
      setError(result.message);
      setPending(false);
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleSignIn}
        disabled={pending}
        className="flex w-full items-center justify-center gap-3 rounded-xl border border-surface bg-card-surface px-6 py-3 text-sm font-semibold text-app-primary shadow-sm transition-all duration-200 hover:scale-[1.02] hover:border-brand-500/60 hover:bg-elevated active:scale-[0.98] disabled:cursor-wait disabled:opacity-60 dark:border-surface dark:bg-card-surface dark:text-app-primary dark:hover:bg-elevated"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-500/10">
          <GoogleMark />
        </span>
        {pending ? 'Povezujem sa Google-om…' : 'Prijavi se preko Google-a'}
      </button>
      {error && <p role="alert" className="text-center text-xs text-tone-negative">{error}</p>}
    </div>
  );
}

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="h-4 w-4">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" transform="translate(2 3)" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.75 7.18l7.73 6C44.43 37.96 46.98 31.86 46.98 24.55Z" />
      <path fill="#FBBC05" d="M10.53 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.19a23.9 23.9 0 0 0 0 21.56l7.98-6.19Z" transform="translate(2 3)" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.8l-7.73-6c-2.14 1.44-4.89 2.3-8.17 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" transform="translate(2 0)" />
    </svg>
  );
}
