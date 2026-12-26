'use client';

import { authErrorMessage } from '@/lib/auth-errors';
import { MIN_NEW_PASSWORD_LENGTH, NEW_PASSWORD_ERROR } from '@/lib/password-policy';

import { useCallback, useEffect } from 'react';
import type { User } from '@supabase/supabase-js';
import { createMemoryStore, usePersistentStore } from '@/lib/persistent-store';
import { getSupabase } from '@/lib/supabase';
import { getAuthRedirect } from '@/lib/auth-redirect';

interface AuthState {
  user: User | null;
  ready: boolean;
  error: string | null;
}

interface AuthPrompt {
  reason: string;
  resume?: () => void;
  next?: string;
  initialTab?: 'login' | 'register';
}

export type AuthResult =
  | { ok: true; needsEmailConfirmation?: boolean }
  | { ok: false; message: string };

const authStore = createMemoryStore<AuthState>({ user: null, ready: false, error: null });
const promptStore = createMemoryStore<AuthPrompt | null>(null);
let authSubscriptionStarted = false;

const RETURNING_KEY = 'autotrampa_returning';

/** Someone who has signed in on this browser before sees "Prijavi se" first; a newcomer sees "Registruj se". */
function defaultTab(): 'login' | 'register' {
  try { return localStorage.getItem(RETURNING_KEY) ? 'login' : 'register'; } catch { return 'login'; }
}

export function openAuthPrompt(
  reason?: string,
  resume?: () => void,
  next?: string,
  initialTab?: 'login' | 'register',
) {
  promptStore.set({ reason: reason ?? '', resume, next, initialTab: initialTab ?? defaultTab() });
}

export function closeAuthPrompt() {
  promptStore.set(null);
}

function initializeAuth() {
  if (authSubscriptionStarted) return;
  authSubscriptionStarted = true;

  try {
    const supabase = getSupabase();
    supabase.auth.onAuthStateChange((_event, session) => {
      authStore.set({ user: session?.user ?? null, ready: true, error: null });
      if (!session) return;
      try { localStorage.setItem(RETURNING_KEY, '1'); } catch { /* private mode */ }
      const pending = promptStore.get();
      promptStore.set(null);
      pending?.resume?.();
    });
    void supabase.auth.getSession().then(({ data, error }) => {
      authStore.set({ user: data.session?.user ?? null, ready: true, error: error?.message ?? null });
    }).catch((error: unknown) => {
      authStore.set({
        user: null,
        ready: true,
        error: error instanceof Error ? error.message : 'Sesija nije mogla da se proveri.',
      });
    });
  } catch (error) {
    authStore.set({
      user: null,
      ready: true,
      error: error instanceof Error ? error.message : 'Prijava trenutno nije dostupna.',
    });
  }
}

export function useAuth() {
  const [auth] = usePersistentStore(authStore);
  const [prompt] = usePersistentStore(promptStore);

  useEffect(() => {
    initializeAuth();
  }, []);

  const signIn = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    try {
      const { error } = await getSupabase().auth.signInWithPassword({ email, password });
      // Right password, address not confirmed yet: the screen offers a new link instead of a dead end.
      if (error?.code === 'email_not_confirmed') return { ok: true, needsEmailConfirmation: true };
      return error ? { ok: false, message: authErrorMessage(error, 'Prijava nije uspela.') } : { ok: true };
    } catch (error) {
      return { ok: false, message: authErrorMessage(error, 'Prijava nije uspela.') };
    }
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<AuthResult> => {
    try {
      const callbackUrl = new URL('/auth/callback', window.location.origin);
      const next = promptStore.get()?.next;
      if (next) callbackUrl.searchParams.set('next', next);
      const { error } = await getSupabase().auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: callbackUrl.toString(),
        },
      });
      return error ? { ok: false, message: authErrorMessage(error, 'Google prijava nije uspela.') } : { ok: true };
    } catch (error) {
      return { ok: false, message: authErrorMessage(error, 'Google prijava nije uspela.') };
    }
  }, []);

  /** Sign-in with the ID token from Google's own button: no redirect through the database's address. */
  const signInWithGoogleToken = useCallback(async (token: string, nonce: string): Promise<AuthResult> => {
    // Read before signing in: the auth listener clears the prompt.
    const next = promptStore.get()?.next;
    try {
      const { error } = await getSupabase().auth.signInWithIdToken({ provider: 'google', token, nonce });
      if (error) return { ok: false, message: authErrorMessage(error, 'Google prijava nije uspela.') };
      if (next) window.location.assign(getAuthRedirect(window.location.href, next));
      return { ok: true };
    } catch (error) {
      return { ok: false, message: authErrorMessage(error, 'Google prijava nije uspela.') };
    }
  }, []);

  const signUp = useCallback(async (
    email: string,
    password: string,
    name: string,
  ): Promise<AuthResult> => {
    if (password.length < MIN_NEW_PASSWORD_LENGTH) return { ok: false, message: NEW_PASSWORD_ERROR };
    try {
      const callbackUrl = new URL('/auth/callback', window.location.origin);
      const next = promptStore.get()?.next;
      if (next) callbackUrl.searchParams.set('next', next);
      const { data, error } = await getSupabase().auth.signUp({
        email,
        password,
        options: {
          data: { name },
          emailRedirectTo: callbackUrl.toString(),
        },
      });
      if (error) return { ok: false, message: authErrorMessage(error, 'Registracija nije uspela.') };
      // For an address that already has an account the server reports success but sends nothing;
      // the only sign is a user without identities.
      if (!data.session && data.user?.identities?.length === 0) {
        return { ok: false, message: authErrorMessage({ code: 'user_already_exists' }, 'Registracija nije uspela.') };
      }
      return { ok: true, needsEmailConfirmation: !data.session };
    } catch (error) {
      return { ok: false, message: authErrorMessage(error, 'Registracija nije uspela.') };
    }
  }, []);

  const resendConfirmation = useCallback(async (email: string): Promise<AuthResult> => {
    try {
      const callbackUrl = new URL('/auth/callback', window.location.origin);
      const next = promptStore.get()?.next;
      if (next) callbackUrl.searchParams.set('next', next);
      const { error } = await getSupabase().auth.resend({
        type: 'signup',
        email,
        options: { emailRedirectTo: callbackUrl.toString() },
      });
      return error ? { ok: false, message: authErrorMessage(error, 'Slanje linka nije uspelo.') } : { ok: true };
    } catch (error) {
      return { ok: false, message: authErrorMessage(error, 'Slanje linka nije uspelo.') };
    }
  }, []);

  const resetPassword = useCallback(async (email: string): Promise<AuthResult> => {
    try {
      const { error } = await getSupabase().auth.resetPasswordForEmail(email, {
        redirectTo: typeof window === 'undefined' ? undefined : `${window.location.origin}/auth/update-password`,
      });
      return error ? { ok: false, message: authErrorMessage(error, 'Slanje linka nije uspelo.') } : { ok: true };
    } catch (error) {
      return { ok: false, message: authErrorMessage(error, 'Slanje linka nije uspelo.') };
    }
  }, []);

  const updatePassword = useCallback(async (password: string): Promise<AuthResult> => {
    if (password.length < MIN_NEW_PASSWORD_LENGTH) return { ok: false, message: NEW_PASSWORD_ERROR };
    try {
      const { error } = await getSupabase().auth.updateUser({ password });
      return error ? { ok: false, message: authErrorMessage(error, 'Promena lozinke nije uspela.') } : { ok: true };
    } catch (error) {
      return { ok: false, message: authErrorMessage(error, 'Promena lozinke nije uspela.') };
    }
  }, []);

  const logout = useCallback(async (): Promise<AuthResult> => {
    try {
      const { error } = await getSupabase().auth.signOut();
      return error ? { ok: false, message: authErrorMessage(error, 'Odjava nije uspela.') } : { ok: true };
    } catch (error) {
      return { ok: false, message: authErrorMessage(error, 'Odjava nije uspela.') };
    }
  }, []);

  const requireAuth = useCallback(
    (reason?: string, resume?: () => void, next?: string, initialTab?: 'login' | 'register') => {
      if (auth.user) return true;
      openAuthPrompt(reason, resume, next, initialTab);
      return false;
    },
    [auth.user],
  );

  return {
    user: auth.user,
    userId: auth.user?.id ?? null,
    isLoggedIn: Boolean(auth.user),
    // `auth.ready` is shared across the app. `usePersistentStore`'s local
    // ready flag resets whenever a route mounts a new subscriber, which made
    // an already-authenticated user see the full-page loader on every return
    // to the home route.
    mounted: auth.ready,
    error: auth.error,
    signIn,
    signInWithGoogle,
    signInWithGoogleToken,
    signUp,
    resendConfirmation,
    resetPassword,
    updatePassword,
    logout,
    requireAuth,
    promptReason: prompt?.reason ?? null,
    promptInitialTab: prompt?.initialTab ?? 'login',
    promptOpen: prompt !== null,
    closePrompt: closeAuthPrompt,
  };
}
