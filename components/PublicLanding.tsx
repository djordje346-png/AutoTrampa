'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, CheckCircle2, Flame, MapPin, MessageCircle, Search, Sparkles } from 'lucide-react';
import type { BodyType, Car } from '@/types';
import { DesktopFooter } from '@/components/DesktopFooter';
import PublicHeader from '@/components/PublicHeader';
import { cardFacts } from '@/components/MarketplaceV13Card';
import { useSearchPrefs, type SearchFilters } from '@/hooks/use-search-prefs';
import { formatEuro } from '@/lib/cars';
import styles from './PublicLanding.module.css';

interface PublicLandingProps {
  cars: Car[];
  listingsReady: boolean;
  onAddCar: () => void;
  onSignIn: () => void;
  onRegister: () => void;
}

const brandLabel = (brand: string) => (brand === 'Skoda' ? 'Škoda' : brand === 'Citroen' ? 'Citroën' : brand);

/** Cut-out photos (Unsplash and Pexels licences), all light cars from the front three-quarter. */
const BODY_TILES: { type: BodyType; label: string; image: string }[] = [
  { type: 'SUV', label: 'SUV', image: '/images/body/suv.webp' },
  { type: 'Sedan', label: 'Limuzina', image: '/images/body/sedan.webp' },
  { type: 'Caravan', label: 'Karavan', image: '/images/body/caravan.webp' },
  { type: 'Hatchback', label: 'Hečbek', image: '/images/body/hatchback.webp' },
  { type: 'Coupe', label: 'Kupe', image: '/images/body/coupe.webp' },
  { type: 'MPV', label: 'Monovolumen', image: '/images/body/mpv.webp' },
];

const FEATURES = [
  {
    icon: ArrowLeftRight,
    title: 'Doplata za svaki oglas',
    text: 'Čim dodaš svoj auto, na svakom oglasu piše ko kome doplaćuje i koliko. Bez računanja i bez pogađanja.',
    plates: true,
  },
  {
    icon: Flame,
    title: 'Svajp',
    text: 'Prevuci kroz automobile jedan po jedan. Desno ako ti se sviđa, levo ako ne. Najbolje kombinacije dolaze prve.',
    plates: false,
  },
  {
    icon: Sparkles,
    title: 'Pametne zamene',
    text: 'Za svaki tvoj auto podesiš šta prihvataš, a mi nađemo vlasnike kojima odgovara baš tvoj auto.',
    plates: false,
  },
  {
    icon: MessageCircle,
    title: 'Direktan dogovor',
    text: 'Pošalji ponudu ili poruku vlasniku. Kad se oboje zainteresujete, dogovarate se sami, bez posrednika i provizije.',
    plates: false,
  },
];

const STEPS = [
  { title: 'Dodaj svoj auto', text: 'Fotografije, godište, kilometraža i vrednost. Oglas je gotov za par minuta.' },
  { title: 'Pregledaj ponudu', text: 'U feedu ili kroz Svajp, sa doplatom na svakom oglasu.' },
  { title: 'Dogovori zamenu', text: 'Pošalji ponudu, dopisuj se sa vlasnikom i dogovorite se direktno.' },
];

/** Landing card: on phones two a row with name, price and city; from tablets up the facts join in. */
function LandingCard({ car }: { car: Car }) {
  const name = `${brandLabel(car.brand)} ${car.model}`;
  return (
    <Link href={`/car/${car.id}`} className={styles.card} aria-label={`Pogledaj oglas: ${name}, ${formatEuro(car.price)}`}>
      <span className={styles.cardPhoto}>
        {car.image ? <img src={car.image} alt="" loading="lazy" /> : null}
      </span>
      <span className={styles.cardBody}>
        <b className={styles.cardName}>{name}</b>
        <b className={styles.cardPrice}>{formatEuro(car.price)}</b>
        <span className={styles.cardFacts}>{cardFacts(car)}</span>
        <span className={styles.cardCity}><MapPin size={12} aria-hidden="true" /><span>{car.city || 'Srbija'}</span></span>
      </span>
    </Link>
  );
}

export default function PublicLanding({ cars, listingsReady, onAddCar, onSignIn, onRegister }: PublicLandingProps) {
  const router = useRouter();
  const { update, reset } = useSearchPrefs();

  // Real listings first; demo listings fill the grid until there are enough.
  const showcase = useMemo(() => {
    const real = cars.filter(car => Boolean(car.ownerId));
    const demo = cars.filter(car => !car.ownerId);
    return [...real, ...demo].slice(0, 8);
  }, [cars]);

  /** Body-style tiles land on Pretraga with just that body style selected. */
  function openSearch(patch: Partial<SearchFilters>) {
    reset();
    update(patch);
    router.push('/search');
  }

  return (
    <>
    <div className={styles.landing}>
      <PublicHeader landing onAddCar={onAddCar} onSignIn={onSignIn} onRegister={onRegister} />

      <section className={styles.hero} aria-labelledby="landing-title">
        <div className={`app-container ${styles.heroCopy}`}>
          <h1 id="landing-title">Tvoj sledeći auto možda već čeka na tebe.</h1>
          <p>Ponudi svoj auto u zamenu, vidi doplatu za svaki oglas i dogovori se direktno sa vlasnikom.</p>
          <div className={styles.actions}>
            <button type="button" className={`${styles.btn} ${styles.btnPrimary}`} onClick={onAddCar}>Dodaj svoj auto</button>
            <Link href="/search" className={`${styles.btn} ${styles.btnSecondary}`}><Search size={18} aria-hidden="true" />Pogledaj oglase</Link>
          </div>
          <ul className={styles.perks}>
            {['Besplatno', 'Bez provizije', 'Direktan dogovor'].map(perk => (
              <li key={perk}><CheckCircle2 size={16} aria-hidden="true" />{perk}</li>
            ))}
          </ul>
        </div>
        {/* The two cars facing each other; the photo fades into the page behind the copy and ends under the wheels. */}
        <div className={styles.heroPhoto}>
          <img src="/images/landing/hero-swap-mobile.webp" alt="" width={1144} height={887} fetchPriority="high" />
        </div>
      </section>

      <section className={styles.section} aria-labelledby="bodies-title">
        <div className="app-container">
          <h2 id="bodies-title" className={styles.title}>Šta tražiš?</h2>
          <div className={styles.bodies}>
            {BODY_TILES.map(({ type, label, image }) => (
              <button key={type} type="button" className={styles.bodyTile} onClick={() => openSearch({ bodyType: type })}>
                <img src={image} alt="" width={560} height={250} />
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section id="kako-funkcionise" className={`${styles.section} ${styles.sectionTight}`} aria-labelledby="how-title">
        <div className="app-container">
          <h2 id="how-title" className={styles.title}>Kako funkcioniše</h2>
          <ol className={styles.steps}>
            {STEPS.map(step => (
              <li key={step.title}>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="popularne-zamene" className={`${styles.section} ${styles.sectionTight}`} aria-labelledby="listings-title">
        <div className="app-container">
          <div className={styles.head}>
            <h2 id="listings-title" className={styles.title}>Najnoviji oglasi</h2>
            <Link href="/search" className={styles.link}>Pogledaj sve</Link>
          </div>
          {!listingsReady && showcase.length === 0 ? (
            <p className={styles.muted} role="status">Oglasi se učitavaju…</p>
          ) : showcase.length ? (
            <div className={styles.grid}>
              {showcase.map((car, index) => (
                <div key={car.id} className={index >= 6 ? styles.wideOnly : undefined}><LandingCard car={car} /></div>
              ))}
            </div>
          ) : (
            <p className={styles.muted}>Još nema oglasa. Budi prvi i dodaj svoj auto.</p>
          )}
        </div>
      </section>

      <section id="zasto-autotrampa" className={`${styles.section} ${styles.band}`} aria-labelledby="features-title">
        <div className="app-container">
          <h2 id="features-title" className={styles.title}>Sve što ti treba za zamenu</h2>
          <p className={styles.lead}>Ne moraš prvo da prodaš svoj auto. AutoTrampa ti pokazuje razliku u ceni i spaja te sa vlasnicima koje zanima baš tvoj auto.</p>
          <div className={styles.features}>
            {FEATURES.map(({ icon: Icon, title, text, plates }) => (
              <article key={title} className={styles.feature}>
                <span className={styles.featureIcon}><Icon size={20} aria-hidden="true" /></span>
                <h3>{title}</h3>
                <p>{text}</p>
                {plates && (
                  <span className={styles.plates} aria-label="Primeri oznaka doplate">
                    <span className={`${styles.plate} ${styles.receive}`}><ArrowDownLeft size={12} strokeWidth={2.6} aria-hidden="true" />Dobijaš 2.500 €</span>
                    <span className={`${styles.plate} ${styles.pay}`}><ArrowUpRight size={12} strokeWidth={2.6} aria-hidden="true" />Doplata 1.200 €</span>
                    <span className={`${styles.plate} ${styles.even}`}><ArrowLeftRight size={12} strokeWidth={2.6} aria-hidden="true" />Ravna zamena</span>
                  </span>
                )}
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="smart-match" className={`${styles.section} ${styles.sectionTight}`} aria-labelledby="cta-title">
        <div className="app-container">
          <div className={styles.cta}>
            <div>
              <h2 id="cta-title">Tvoj auto može biti nečija sledeća zamena.</h2>
              <p>Dodaj ga besplatno za par minuta i odmah vidi koje zamene te čekaju.</p>
            </div>
            <button type="button" className={`${styles.btn} ${styles.btnPrimary}`} onClick={onAddCar}>Dodaj svoj auto</button>
          </div>
        </div>
      </section>

    </div>
    {/* Outside the scoped light tokens, so the dark footer keeps its own colours. */}
    <DesktopFooter showOnMobile />
    </>
  );
}
