import type { Metadata } from 'next';
import Link from 'next/link';
import { Check } from 'lucide-react';
import LegalPage from '@/components/LegalPage';

export const metadata: Metadata = {
  title: 'Bezbedna zamena automobila',
  description: 'Spisak za bezbednu zamenu automobila: provera vlasništva i vozila, dogovor o doplati i ugovor o zameni.',
};

/** What to check, in the order a swap actually happens. */
const CHECKLIST: { title: string; items: string[] }[] = [
  {
    title: 'Pre sastanka',
    items: [
      'Traži fotografiju saobraćajne dozvole (lične podatke može da prekrije) i uporedi model, godište i broj šasije (VIN) sa oglasom.',
      'Dogovorite tačan iznos doplate, valutu i način plaćanja u porukama, da ostane zapisano.',
      'Ne šalji avans nepoznatoj osobi samo na osnovu poruka i fotografija.',
    ],
  },
  {
    title: 'Na sastanku',
    items: [
      'Nađite se na javnom mestu, po danu, i povedi nekoga sa sobom.',
      'Proveri da li je osoba vlasnik iz saobraćajne, ili ima ovlašćenje vlasnika.',
      'Probna vožnja i, ako možeš, pregled kod majstora ili na tehničkom pregledu.',
      'Proveri servisnu knjižicu, kilometražu i broj šasije na samom vozilu.',
    ],
  },
  {
    title: 'Pri zameni',
    items: [
      'Potpišite pisani ugovor o zameni sa tačnim iznosom doplate, pre predaje ključeva.',
      'Doplatu je najsigurnije platiti uplatom na račun, uz potvrdu.',
      'Dogovorite ko i do kada prenosi vlasništvo i plaća poreze i troškove prenosa.',
    ],
  },
];

export default function SafetyPage() {
  return (
    <LegalPage kind="guide" title="Bezbedna zamena" intro="Spisak stvari koje treba proveriti pre, tokom i posle dogovora. AutoTrampa povezuje vlasnike, ali ne proverava stanje ni vlasništvo vozila.">
      {CHECKLIST.map(({ title, items }) => (
        <section key={title}>
          <h2>{title}</h2>
          <ul className="!list-none !pl-0">
            {items.map((item) => (
              <li key={item} className="flex gap-2.5"><span aria-hidden="true" className="mt-[3px] flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-tone-positive-surface text-tone-positive"><Check size={13} strokeWidth={3} /></span><span>{item}</span></li>
            ))}
          </ul>
        </section>
      ))}
      <section>
        <h2>Ugovor o zameni</h2>
        <p>Pripremili smo primer ugovora o zameni vozila sa doplatom. Odštampaj ga, popunite zajedno i potpišite. Proveri sa javnim beležnikom ili pravnikom da li odgovara vašem slučaju i šta je potrebno za prenos vlasništva.</p>
        <p><Link href="/safety/ugovor">Otvori primer ugovora za štampu</Link></p>
      </section>
      <section>
        <h2>Lični podaci</h2>
        <p>Ne objavljuj fotografije lične karte, matični broj, podatke kartice ni lozinke u oglasu ili porukama. Sumnjive zahteve prijavi dugmetom „Prijavi oglas“ ili nam piši.</p>
      </section>
      <section>
        <h2>Šta AutoTrampa ne garantuje</h2>
        <p>AutoTrampa nije posrednik u plaćanju ni u ugovaranju i ne potvrđuje izvršenje zamene, ispravnost vozila ni vlasništvo.</p>
      </section>
    </LegalPage>
  );
}
