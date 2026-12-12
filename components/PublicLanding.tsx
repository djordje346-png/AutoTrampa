'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowDownLeft, ArrowLeftRight, ArrowRight, Check, Heart, Layers, MapPin, MessageCircle } from 'lucide-react';
import type { BodyType, Car } from '@/types';
import { DesktopFooter } from '@/components/DesktopFooter';
import PublicHeader from '@/components/PublicHeader';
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

const STEPS = [
  { title: 'Dodaj svoj auto', text: 'Fotografije, godište, kilometraža i vrednost. Gotovo za par minuta.' },
  { title: 'Pregledaj ponudu', text: 'U listi ili kroz Svajp, sa doplatom na svakom oglasu.' },
  { title: 'Dogovori zamenu', text: 'Pošalji ponudu, dopisuj se sa vlasnikom i nađite se.' },
];

const FEATURES = [
  { Icon: ArrowLeftRight, title: 'Doplata na svakom oglasu', text: 'Odmah vidiš da li je ravna zamena, ko kome doplaćuje i koliko, u odnosu na tvoj auto.' },
  { Icon: Layers, title: 'Svajp', text: 'Pregledaj automobile jedan po jedan. Najbolje kombinacije za tvoj auto dolaze prve.' },
  { Icon: Heart, title: 'Match', text: 'Kad se i drugom vlasniku dopadne tvoj auto, otvara vam se razgovor.' },
  { Icon: MessageCircle, title: 'Direktan dogovor', text: 'Bez posrednika i bez provizije. Ponuda, poruke i dogovor su samo između vas.' },
];

/** Landing card: name on one line, price and city on the next. */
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
        <span className={styles.cardCity}><MapPin size={12} aria-hidden="true" /><span>{car.city || 'Srbija'}</span></span>
      </span>
    </Link>
  );
}

/** One swap as the app shows it: your car, the car you want, and the doplata between them. */
function SwapPreview() {
  return (
    <figure className={styles.preview}>
      <div className={styles.previewCars}>
        <div className={styles.previewCar}>
          <span className={styles.previewPhoto}><img src="/images/landing/swap-golf.webp" alt="" width={645} height={328} /></span>
          <span className={styles.previewRole}>Tvoj auto</span>
          <b>Volkswagen Golf</b>
          <span className={styles.previewMeta}>2017 · 9.500 €</span>
        </div>
        <span className={styles.previewSwap} aria-hidden="true"><ArrowLeftRight size={20} strokeWidth={2.4} /></span>
        <div className={styles.previewCar}>
          <span className={styles.previewPhoto}><img src="/images/landing/swap-volvo.webp" alt="" width={760} height={396} /></span>
          <span className={styles.previewRole}>Auto koji želiš</span>
          <b>Volvo V50</b>
          <span className={styles.previewMeta}>2011 · 7.000 €</span>
        </div>
      </div>
      <div className={styles.previewResult}>
        <span className={`${styles.plate} ${styles.receive}`}><ArrowDownLeft size={16} strokeWidth={2.8} aria-hidden="true" />Doplata tebi 2.500 €</span>
        <span className={styles.previewNote}>Vlasnik Volva ti doplaćuje razliku.</span>
      </div>
      <figcaption className={styles.caption}>Primer. Doplata se računa prema tvom autu.</figcaption>
    </figure>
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
          <div className={`app-container ${styles.heroInner}`}>
            <div className={styles.heroCopy}>
              <h1 id="landing-title">Zameni auto. Bez prodaje.</h1>
              <p className={styles.heroSub}>Ponudi svoj auto u zamenu, vidi doplatu za svaki oglas i dogovori se direktno sa vlasnikom.</p>
              <div className={styles.heroActions}>
                <button type="button" className={`${styles.btn} ${styles.btnPrimary}`} onClick={onAddCar}>
                  Dodaj svoj auto<ArrowRight size={18} strokeWidth={2.4} aria-hidden="true" />
                </button>
                <Link href="/search" className={`${styles.btn} ${styles.btnSecondary}`}>Pogledaj oglase</Link>
              </div>
              <ul className={styles.checks}>
                {['Besplatno', 'Bez provizije', 'Direktan dogovor'].map(item => (
                  <li key={item}><Check size={16} strokeWidth={2.8} aria-hidden="true" />{item}</li>
                ))}
              </ul>
            </div>
            <SwapPreview />
          </div>
        </section>

        <section className={styles.section} aria-labelledby="bodies-title">
          <div className="app-container">
            <h2 id="bodies-title" className={styles.h2}>Šta tražiš?</h2>
            <div className={styles.bodies}>
              {BODY_TILES.map(({ type, label, image }) => (
                <button key={type} type="button" className={styles.bodyTile} onClick={() => openSearch({ bodyType: type })}>
                  <img src={image} alt="" width={560} height={250} />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        <section id="kako-funkcionise" className={`${styles.section} ${styles.tinted}`} aria-labelledby="how-title">
          <div className="app-container">
            <h2 id="how-title" className={styles.h2}>Kako funkcioniše</h2>
            <ol className={styles.steps}>
              {STEPS.map((step, index) => (
                <li key={step.title}>
                  <span className={styles.stepNumber} aria-hidden="true">{index + 1}</span>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="zasto-autotrampa" className={styles.section} aria-labelledby="features-title">
          <div className="app-container">
            <h2 id="features-title" className={styles.h2}>Zašto AutoTrampa</h2>
            <p className={styles.lead}>Ne moraš prvo da prodaš svoj auto. Vidiš razliku u ceni, nalaziš vlasnike koje zanima baš tvoj auto i dogovaraš se direktno.</p>
            <div className={styles.features}>
              {FEATURES.map(({ Icon, title, text }) => (
                <div key={title} className={styles.feature}>
                  <span className={styles.featureIcon} aria-hidden="true"><Icon size={22} strokeWidth={2.2} /></span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="popularne-zamene" className={`${styles.section} ${styles.tinted}`} aria-labelledby="listings-title">
          <div className="app-container">
            <div className={styles.head}>
              <h2 id="listings-title" className={styles.h2}>Najnoviji oglasi</h2>
              <Link href="/search" className={styles.link}>Pogledaj sve</Link>
            </div>
            {!listingsReady && showcase.length === 0 ? (
              <p className={styles.muted} role="status">Oglasi se učitavaju…</p>
            ) : showcase.length ? (
              <div className={styles.grid}>
                {showcase.map(car => <LandingCard key={car.id} car={car} />)}
              </div>
            ) : (
              <p className={styles.muted}>Još nema oglasa. Budi prvi i dodaj svoj auto.</p>
            )}
          </div>
        </section>

        <section id="smart-match" className={styles.section} aria-labelledby="cta-title">
          <div className="app-container">
            <div className={styles.cta}>
              <div>
                <h2 id="cta-title">Tvoj auto može biti nečija sledeća zamena.</h2>
                <p>Dodaj ga besplatno za par minuta i vidi koje zamene te čekaju.</p>
              </div>
              <button type="button" className={`${styles.btn} ${styles.btnPrimary}`} onClick={onAddCar}>
                Dodaj svoj auto<ArrowRight size={18} strokeWidth={2.4} aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      </div>
      {/* Outside the scoped light tokens, so the dark footer keeps its own colours. */}
      <DesktopFooter showOnMobile />
    </>
  );
}
