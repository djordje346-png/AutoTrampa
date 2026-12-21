import type { Metadata } from 'next';
import Link from 'next/link';
import PrintButton from './PrintButton';

export const metadata: Metadata = {
  title: 'Primer ugovora o zameni vozila sa doplatom',
  description: 'Primer ugovora o zameni automobila uz doplatu, za štampu. Popunite zajedno pre predaje ključeva.',
};

const LINE = '______________________________';

function Party({ n, title }: { n: number; title: string }) {
  return (
    <div className="space-y-2">
      <p className="font-semibold text-app-primary">{n}. {title}</p>
      <p>Ime i prezime: {LINE}</p>
      <p>JMBG / broj lične karte: {LINE}</p>
      <p>Adresa: {LINE}</p>
    </div>
  );
}

function Vehicle({ owner }: { owner: string }) {
  return (
    <div className="space-y-2">
      <p className="font-semibold text-app-primary">Vozilo koje predaje {owner}</p>
      <p>Marka i model: {LINE}</p>
      <p>Godina proizvodnje: ________ &nbsp; Kilometraža: ____________ km</p>
      <p>Broj šasije (VIN): {LINE}</p>
      <p>Registarska oznaka: ____________ &nbsp; Broj saobraćajne dozvole: ____________</p>
    </div>
  );
}

export default function ContractPage() {
  return (
    <article className="app-container py-8 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link href="/safety" className="inline-flex min-h-[40px] items-center text-sm font-semibold text-brand-text underline underline-offset-4">← Bezbedna zamena</Link>
          <PrintButton />
        </div>
        <p className="mb-6 rounded-xl border border-surface bg-elevated p-4 text-sm leading-6 text-app-secondary print:hidden">
          Ovo je primer, ne pravni savet. Proverite sa javnim beležnikom ili pravnikom da li odgovara vašem slučaju i šta je potrebno za overu potpisa i prenos vlasništva.
        </p>
        <div className="space-y-6 rounded-2xl border border-surface bg-card-surface p-6 text-[15px] leading-7 text-app-secondary sm:p-10 print:border-0 print:p-0 print:text-black">
          <h1 className="text-center font-heading text-2xl font-bold text-app-primary">Ugovor o zameni motornih vozila sa doplatom</h1>
          <p>Zaključen dana ____________ u mestu ____________ između:</p>
          <Party n={1} title="Ugovorna strana (u daljem tekstu: Prvi)" />
          <Party n={2} title="Ugovorna strana (u daljem tekstu: Drugi)" />
          <p className="font-semibold text-app-primary">Član 1. Predmet ugovora</p>
          <p>Ugovorne strane međusobno razmenjuju vozila opisana u nastavku, u viđenom stanju.</p>
          <Vehicle owner="Prvi" />
          <Vehicle owner="Drugi" />
          <p className="font-semibold text-app-primary">Član 2. Doplata</p>
          <p>Zbog razlike u vrednosti vozila, ______________ (Prvi / Drugi) plaća drugoj strani doplatu od ______________ (slovima: ______________________________) dana ____________, na način: gotovinom / uplatom na račun broj ______________________.</p>
          <p className="font-semibold text-app-primary">Član 3. Stanje vozila</p>
          <p>Obe strane izjavljuju da su vozilo druge strane pregledale, da su upoznate sa njegovim stanjem i da ga preuzimaju u viđenom stanju. Svaka strana izjavljuje da je vlasnik vozila koje predaje i da vozilo nije opterećeno pravima trećih lica, osim: ______________________.</p>
          <p className="font-semibold text-app-primary">Član 4. Predaja i prenos vlasništva</p>
          <p>Vozila, ključevi i dokumentacija predaju se dana ____________. Troškove prenosa vlasništva i poreza snosi: ______________________.</p>
          <p className="font-semibold text-app-primary">Član 5. Završne odredbe</p>
          <p>Ugovor je sačinjen u ___ istovetna primerka, od kojih svaka strana zadržava po ___.</p>
          <div className="grid grid-cols-2 gap-8 pt-8">
            <p className="border-t border-surface pt-2 text-center print:border-black">Prvi</p>
            <p className="border-t border-surface pt-2 text-center print:border-black">Drugi</p>
          </div>
        </div>
      </div>
    </article>
  );
}
