'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { LockKeyhole } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { authErrorMessage } from '@/lib/auth-errors';
import BrandLockup from '@/components/BrandLockup';
import { getSupabase } from '@/lib/supabase';
import { MIN_NEW_PASSWORD_LENGTH, NEW_PASSWORD_ERROR } from '@/lib/password-policy';

export default function UpdatePasswordPage() {
  const { updatePassword, mounted, isLoggedIn, requireAuth } = useAuth();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [callbackChecked, setCallbackChecked] = useState(false);
  const exchangeStarted = useRef(false);

  useEffect(() => {
    if (exchangeStarted.current) return;
    exchangeStarted.current = true;
    const code = new URLSearchParams(window.location.search).get('code');

    async function exchangeRecoveryCode() {
      if (!code) {
        setCallbackChecked(true);
        return;
      }
      try {
        const { error } = await getSupabase().auth.exchangeCodeForSession(code);
        if (error) throw error;
      } catch (error) {
        setMessage(authErrorMessage(error, 'Link za promenu lozinke nije važeći. Zatraži novi.'));
      } finally {
        setCallbackChecked(true);
      }
    }

    void exchangeRecoveryCode();
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setMessage('');
    if (password.length < MIN_NEW_PASSWORD_LENGTH) {
      setMessage(NEW_PASSWORD_ERROR);
      return;
    }
    if (password !== confirmation) {
      setMessage('Lozinke se ne poklapaju.');
      return;
    }
    setBusy(true);
    const result = await updatePassword(password);
    setBusy(false);
    if (!result.ok) setMessage(result.message);
    else setSaved(true);
  }

  return (
    <div className="flex min-h-[80vh] flex-col items-center justify-center gap-6 px-5 py-12">
      {!isLoggedIn && <Link href="/" aria-label="AutoTrampa — početna"><BrandLockup variant="auto" /></Link>}
      <section className="w-full max-w-sm rounded-2xl border border-surface dark:border-surface bg-card-surface dark:bg-card-surface p-6">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-500 text-on-accent">
          <LockKeyhole size={21} />
        </div>
        <h1 className="text-xl font-bold text-app-primary dark:text-app-primary">Promeni lozinku</h1>

        {!mounted || !callbackChecked ? (
          <p className="mt-3 text-sm text-app-secondary dark:text-app-secondary">Proveravam link…</p>
        ) : saved ? (
          <div className="mt-4 space-y-4">
            <p role="status" className="text-sm text-tone-positive">Lozinka je promenjena.</p>
            <Link href="/profile" className="btn-primary text-sm">Nastavi u profil</Link>
          </div>
        ) : !isLoggedIn ? (
          <div className="mt-3 space-y-4">
            <p role="alert" className="text-sm text-app-secondary dark:text-app-secondary">{message || 'Link je istekao ili nije važeći. Zatraži novi link za promenu lozinke.'}</p>
            <button type="button" onClick={() => requireAuth('Upiši e-mail, pa dodirni „Zaboravljena lozinka?“', undefined, undefined, 'login')} className="btn-primary min-h-[44px] w-full text-sm">Zatraži novi link</button>
            <Link href="/" className="flex min-h-[44px] items-center justify-center text-sm font-semibold text-app-secondary hover:text-app-primary">Nazad na početnu</Link>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-4 space-y-3">
            <label className="block text-xs font-medium text-app-secondary dark:text-app-secondary" htmlFor="new-password">Nova lozinka</label>
            <input id="new-password" type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} className="h-11 w-full rounded-xl border border-surface dark:border-surface bg-elevated px-3 text-sm text-app-primary dark:text-app-primary outline-none focus:border-brand-500" />
            <label className="block text-xs font-medium text-app-secondary dark:text-app-secondary" htmlFor="confirm-password">Ponovi lozinku</label>
            <input id="confirm-password" type="password" autoComplete="new-password" required minLength={8} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} className="h-11 w-full rounded-xl border border-surface dark:border-surface bg-elevated px-3 text-sm text-app-primary dark:text-app-primary outline-none focus:border-brand-500" />
            {message && <p role="alert" className="text-sm text-tone-negative">{message}</p>}
            <button disabled={busy} className="btn-primary w-full text-sm">{busy ? 'Čuvam…' : 'Sačuvaj novu lozinku'}</button>
          </form>
        )}
      </section>
    </div>
  );
}
