import type { Metadata } from 'next';
import Link from 'next/link';
import LegalPage from '@/components/LegalPage';

export const metadata: Metadata = {
  title: 'Česta pitanja',
  description: 'Odgovori na česta pitanja o oglasima, Svajp režimu, ponudama, doplati i AutoTrampa nalogu.',
};

export default function HelpPage() {
  return (
    <LegalPage kind="guide" title="Česta pitanja" intro="Kratki odgovori na pitanja o korišćenju AutoTrampe.">
      <section><h2>Da li mogu da gledam oglase bez prijave?</h2><p>Da. Oglase i pretragu možeš pregledati bez naloga. Za dodavanje vozila, slanje ponuda i pojedine druge akcije potrebna je prijava.</p></section>
      <section><h2>Šta je „Šta mogu da dobijem“?</h2><p>Na stranici <Link href="/zamena">Šta mogu da dobijem</Link> upišeš marku, model, godište i otprilike koliko vredi tvoj auto. Odmah vidiš sve oglase podeljene u tri grupe: <strong>Slična vrednost</strong> (razlika do 1.000 € ili do 10 % vrednosti), <strong>Dobijaš doplatu</strong> (jeftiniji auto, razliku dobijaš ti) i <strong>Doplaćuješ</strong> (skuplji auto, razliku dodaješ ti). Nalog nije potreban, a tvoj auto se ne objavljuje.</p></section>
      <section><h2>Kako se računa procena kad ne znam koliko vredi moj auto?</h2><p>Uzimamo oglase iste marke i istog modela na sajtu, do tri godine starije ili mlađe od tvog, i predlažemo srednju cenu. Kad takvih oglasa ima malo, prikazujemo raspon za istu marku iz tih godina. Procena je polazna tačka: ako je tvoj auto u boljem ili lošijem stanju, promeni iznos.</p></section>
      <section><h2>Kako da dodam svoj automobil?</h2><p>Izaberi <Link href="/?intent=add-car">Dodaj svoj auto</Link>, prijavi se i unesi podatke i fotografije. Vozilima upravljaš u <Link href="/garage">Garaži</Link>.</p></section>
      <section><h2>Kako radi Svajp?</h2><p>U <Link href="/?view=swipe">Svajp režimu</Link> pregledavaš vozila i možeš da iskažeš interesovanje ili preskočiš oglas. Kada postoji obostrano interesovanje za stvarna vozila, otvara se razgovor. „Sviđa mi se“ nije potvrda zamene.</p></section>
      <section><h2>Kako se šalje ponuda za zamenu?</h2><p>Otvori oglas, izaberi opciju za ponudu i odaberi svoje vozilo. Primljene i poslate ponude dostupne su u <Link href="/messages?tab=offers">Mojim ponudama</Link>. Demo oglasi ne prihvataju stvarne ponude.</p></section>
      <section><h2>Šta se dešava kad vlasnik prihvati ponudu?</h2><p>Dobijaš obaveštenje i razgovor se nastavlja u <Link href="/messages">Porukama</Link>. Dogovorite gde i kada ćete pogledati oba auta. Pre zamene proverite dokumenta i stanje vozila po <Link href="/safety">listi za bezbednu zamenu</Link>, a za sam dogovor možete da odštampate <Link href="/safety/ugovor">primer ugovora o zameni</Link> i prenos vlasništva završite u policiji (MUP).</p></section>
      <section><h2>Da li je doplata koju prikazuje sajt obavezna?</h2><p>Ne. Iznos doplate koji se prikazuje je orijentaciona razlika oglašenih vrednosti. Konačnu doplatu, način plaćanja i uslove zamene ugovaraju sami vlasnici.</p></section>
      <section><h2>Kako funkcioniše pametno sortiranje?</h2><p>Svaki auto u garaži ima svoje uslove zamene. Doplata (koliko možeš da doplatiš, da ne doplaćuješ ili koliko želiš da dobiješ) određuje koji oglasi odgovaraju tom autu, a ostali se prikazuju odvojeno, pod „Van tvojih uslova“. Redosled zavisi od razlike u vrednosti, omiljenih modela, udaljenosti i karoserije. Kada izabereš sortiranje po ceni ili godištu, ono ima prednost.</p></section>
      <section><h2>Kako mogu da prijavim problem?</h2><p>Za problem sa nalogom, sumnjiv oglas ili neprimerenu poruku koristi kontakt naveden ispod. Pošalji link oglasa i kratak opis problema, bez slanja nepotrebnih ličnih dokumenata.</p></section>
    </LegalPage>
  );
}
