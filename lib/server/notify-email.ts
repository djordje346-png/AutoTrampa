/**
 * E-mail texts for the notifications sent by app/api/notify. Plain, short
 * Serbian, one link back to the place where the user acts.
 */

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.autotrampa.rs').replace(/\/$/, '');

export interface OfferCarSummary { brand?: string; model?: string; year?: number | null }

export const carName = (car: OfferCarSummary | null | undefined) =>
  [car?.brand, car?.model, car?.year ? `(${car.year})` : ''].filter(Boolean).join(' ').trim() || 'auto';

const escape = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export interface EmailContent { subject: string; html: string; text: string }

function layout(heading: string, lines: string[], cta: { label: string; path: string }): EmailContent & { subject: '' } {
  const url = `${SITE}${cta.path}`;
  const html = `<!doctype html><html lang="sr"><body style="margin:0;background:#f3f5f9;font-family:Arial,Helvetica,sans-serif;color:#0b1628">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f5f9;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden">
<tr><td style="background:#0b1628;padding:18px 24px;color:#ffffff;font-size:18px;font-weight:bold">autotrampa<span style="color:#f58a38">.rs</span></td></tr>
<tr><td style="padding:24px">
<h1 style="margin:0 0 12px;font-size:22px;line-height:1.25">${escape(heading)}</h1>
${lines.map(line => `<p style="margin:0 0 10px;font-size:15px;line-height:1.5;color:#3f5068">${escape(line)}</p>`).join('')}
<p style="margin:20px 0 4px"><a href="${url}" style="display:inline-block;background:#f58a38;color:#0b1628;text-decoration:none;font-weight:bold;font-size:15px;padding:12px 20px;border-radius:10px">${escape(cta.label)}</a></p>
</td></tr>
<tr><td style="padding:16px 24px;border-top:1px solid #e1e6ee;font-size:12px;line-height:1.5;color:#5b6779">Ova obaveštenja možeš isključiti u Profilu, u delu Privatnost: <a href="${SITE}/profile" style="color:#a6521a">${SITE.replace(/^https?:\/\//, '')}/profile</a></td></tr>
</table></td></tr></table></body></html>`;
  const text = `${heading}\n\n${lines.join('\n')}\n\n${cta.label}: ${url}\n\nObaveštenja možeš isključiti u Profilu: ${SITE}/profile`;
  return { subject: '', html, text };
}

export function offerCreatedEmail(offerId: string, senderName: string, offered: OfferCarSummary, target: OfferCarSummary, note: string): EmailContent {
  const lines = [`${senderName || 'Jedan korisnik'} nudi ${carName(offered)} u zamenu za tvoj ${carName(target)}.`];
  if (note.trim()) lines.push(`Poruka uz ponudu: „${note.trim().slice(0, 300)}“`);
  lines.push('Ponudu možeš da prihvatiš ili odbiješ na AutoTrampi.');
  return { ...layout('Nova ponuda za zamenu', lines, { label: 'Pogledaj ponudu', path: `/messages?tab=offers&offer=${offerId}` }), subject: `Nova ponuda za tvoj ${carName(target)}` };
}

export function offerAnsweredEmail(offerId: string, accepted: boolean, recipientName: string, offered: OfferCarSummary, target: OfferCarSummary): EmailContent {
  const who = recipientName || 'Vlasnik';
  const heading = accepted ? 'Ponuda je prihvaćena' : 'Ponuda je odbijena';
  const lines = accepted
    ? [`Tvoja ponuda je prihvaćena (${who}): ${carName(offered)} za ${carName(target)}.`, 'Javi se u porukama i dogovorite se oko pregleda i zamene.']
    : [`Tvoja ponuda je odbijena (${who}): ${carName(offered)} za ${carName(target)}.`, 'Pogledaj druge oglase, možda je sledeća zamena prava.'];
  return {
    ...layout(heading, lines, accepted ? { label: 'Otvori ponudu', path: `/messages?tab=offers&offer=${offerId}` } : { label: 'Pogledaj oglase', path: '/search' }),
    subject: accepted ? `Ponuda prihvaćena: ${carName(target)}` : `Ponuda odbijena: ${carName(target)}`,
  };
}

export function messageEmail(senderName: string, body: string, conversationId: string): EmailContent {
  const preview = body.trim().replace(/\s+/g, ' ');
  return {
    ...layout(`Nova poruka od: ${senderName || 'korisnik'}`, [`„${preview.length > 240 ? `${preview.slice(0, 240)}…` : preview}“`], { label: 'Odgovori', path: `/messages?conversation=${conversationId}` }),
    subject: `Nova poruka od: ${senderName || 'korisnik'}`,
  };
}
