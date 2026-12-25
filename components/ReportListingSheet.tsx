'use client';

import { useState } from 'react';
import { toast } from '@/lib/toast';
import { BottomSheet } from '@/components/BottomSheet';
import { getSupabase } from '@/lib/supabase';

const REASONS = [
  { key: 'fake', label: 'Lažan oglas ili prevara' },
  { key: 'wrong_info', label: 'Netačni podaci o vozilu' },
  { key: 'traded', label: 'Vozilo je već zamenjeno ili prodato' },
  { key: 'spam', label: 'Spam ili uvredljiv sadržaj' },
  { key: 'other', label: 'Nešto drugo' },
] as const;

type Reason = (typeof REASONS)[number]['key'];

/**
 * Lets a signed-in user flag someone else's listing. Reports land in
 * `public.listing_reports`, which only the operator reads (Supabase dashboard).
 */
export function ReportListingSheet({ carId, open, onClose }: { carId: string; open: boolean; onClose: () => void }) {
  const [reason, setReason] = useState<Reason | null>(null);
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);

  async function send() {
    if (!reason || sending) return;
    setSending(true);
    try {
      const { error } = await getSupabase()
        .from('listing_reports')
        .insert({ car_id: carId, reason, note: note.trim().slice(0, 500) });
      if (error && error.code !== '23505') {
        toast.error('Prijava nije poslata. Pokušaj ponovo.');
        return;
      }
      toast.success(error ? 'Ovaj oglas si već prijavio.' : 'Hvala, prijava je poslata.', {
        description: 'Pregledaćemo oglas što pre.',
      });
      setReason(null);
      setNote('');
      onClose();
    } catch {
      toast.error('Prijava nije poslata. Proveri vezu i pokušaj ponovo.');
    } finally {
      setSending(false);
    }
  }

  return (
    <BottomSheet open={open} onClose={() => { if (!sending) onClose(); }} title="Prijavi oglas">
      <fieldset>
        <legend className="mb-3 text-sm text-app-secondary">Šta nije u redu sa ovim oglasom?</legend>
        <div className="space-y-2">
          {REASONS.map(({ key, label }) => (
            <label key={key} className={`flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border px-3 text-sm ${reason === key ? 'border-control bg-elevated text-app-primary' : 'border-surface bg-elevated text-app-secondary'}`}>
              <input type="radio" name="report-reason" value={key} checked={reason === key} onChange={() => setReason(key)} className="accent-[hsl(var(--primary))]" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <label htmlFor="report-note" className="mb-2 mt-4 block text-xs font-semibold text-app-muted">Dodatni opis (nije obavezno)</label>
      <textarea
        id="report-note"
        value={note}
        onChange={(event) => setNote(event.target.value)}
        maxLength={500}
        rows={3}
        className="w-full rounded-xl border border-surface bg-elevated px-3 py-2.5 text-sm text-app-primary outline-none focus:border-brand-500"
      />
      <button type="button" disabled={!reason || sending} onClick={() => void send()} className="btn-primary text-[16px] mt-4 min-h-[48px] w-full disabled:opacity-50">
        {sending ? 'Šaljem…' : 'Pošalji prijavu'}
      </button>
    </BottomSheet>
  );
}
