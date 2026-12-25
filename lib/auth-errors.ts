/** Supabase answers in English; everything the user reads is Serbian. */
const BY_CODE: Record<string, string> = {
  invalid_credentials: 'E-mail ili lozinka nisu tačni. Ako si nalog napravio preko Google-a, prijavi se tim dugmetom.',
  email_not_confirmed: 'Adresa još nije potvrđena. Otvori link koji smo ti poslali na e-mail, pa se prijavi.',
  user_already_exists: 'Nalog sa ovom adresom već postoji. Pređi na „Prijava“.',
  email_exists: 'Nalog sa ovom adresom već postoji. Pređi na „Prijava“.',
  weak_password: 'Lozinka je previše jednostavna. Izaberi dužu, sa slovima i brojevima.',
  same_password: 'Nova lozinka mora da se razlikuje od stare.',
  email_address_invalid: 'Ova e-mail adresa nije ispravna.',
  over_email_send_rate_limit: 'Poslali smo previše mejlova za kratko vreme. Sačekaj malo, pa pokušaj ponovo.',
  over_request_rate_limit: 'Previše pokušaja. Sačekaj nekoliko minuta, pa pokušaj ponovo.',
  signup_disabled: 'Registracija trenutno nije dostupna.',
  user_banned: 'Ovaj nalog je blokiran. Javi nam se ako misliš da je greška.',
  otp_expired: 'Link je istekao. Zatraži novi.',
  flow_state_expired: 'Link je istekao. Zatraži novi.',
  flow_state_not_found: 'Link nije važeći u ovom pregledaču. Zatraži novi i otvori ga na istom uređaju.',
  session_not_found: 'Prijava je istekla. Prijavi se ponovo.',
  session_expired: 'Prijava je istekla. Prijavi se ponovo.',
};

/** Older servers send no code, only the English sentence. */
const BY_TEXT: [RegExp, string][] = [
  [/invalid login credentials/i, BY_CODE.invalid_credentials],
  [/email not confirmed/i, BY_CODE.email_not_confirmed],
  [/already registered|already exists/i, BY_CODE.user_already_exists],
  [/different from the old/i, BY_CODE.same_password],
  [/for security purposes|rate limit/i, BY_CODE.over_request_rate_limit],
  [/failed to fetch|network|load failed/i, 'Nema veze sa internetom. Proveri vezu i pokušaj ponovo.'],
];

export function authErrorMessage(error: unknown, fallback: string): string {
  const { code, message } = (error && typeof error === 'object' ? error : {}) as { code?: unknown; message?: unknown };
  if (typeof code === 'string' && Object.hasOwn(BY_CODE, code)) return BY_CODE[code];
  if (typeof message === 'string') {
    const known = BY_TEXT.find(([pattern]) => pattern.test(message));
    if (known) return known[1];
  }
  return fallback;
}
