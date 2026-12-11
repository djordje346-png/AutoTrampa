'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowDownLeft, ArrowLeftRight, ArrowUpRight, CalendarDays, Check, ChevronDown, ChevronRight, Flame, Gauge,
  Heart, LayoutGrid, MapPin, MessageCircle, Settings2, SlidersHorizontal, Sparkles, User, X,
} from 'lucide-react';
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
    icon: Flame,
    title: 'Svajp',
    text: 'Automobili jedan po jedan. Desno ako ti se sviđa, levo ako ne. Najbolje kombinacije za tvoj auto dolaze prve.',
    plates: false,
  },
  {
    icon: Heart,
    title: 'Match',
    text: 'Kad se i drugom vlasniku dopadne tvoj auto, dobijate match i odmah vam se otvara razgovor. Bez posrednika i bez provizije.',
    plates: false,
  },
  {
    icon: ArrowLeftRight,
    title: 'Doplata za svaki oglas',
    text: 'Na svakom autu piše ko kome doplaćuje i koliko, u odnosu na tvoj auto. Bez računanja i bez pogađanja.',
    plates: true,
  },
  {
    icon: LayoutGrid,
    title: 'Svi oglasi na jednom mestu',
    text: 'Više voliš klasičnu pretragu? Svi oglasi su i u preglednoj listi, sa filterima po marki, ceni, gorivu i karoseriji.',
    plates: false,
  },
];

const STEPS = [
  { title: 'Dodaj svoj auto', text: 'Fotografije, godište, kilometraža i vrednost. To je tvoj profil, gotov za par minuta.' },
  { title: 'Svajpuj', text: 'Prevlači kroz automobile i lajkuj one koje bi uzeo za svoj, sa doplatom na svakom.' },
  { title: 'Match i dogovor', text: 'Kad se dopadnete jedno drugom, dopisujete se i dogovarate zamenu direktno.' },
];

/** The real Svajp screen, drawn as a static picture of the app (decorative). */
function SwipePhone() {
  return (
    <div className={styles.phone} role="img" aria-label="Svajp u aplikaciji AutoTrampa: oglas za Mazdu 6 sa oznakom Dobijaš 2.500 €">
      <div className={styles.screen} aria-hidden="true">
        <div className={styles.statusBar}><span>9:41</span><i /><span>5G</span></div>
        <div className={styles.appBar}>
          <img src="/brand/autotrampa-dark.svg" alt="" width={110} height={22} />
          <span className={styles.myCar}>
            <img src="/images/demo/skoda-superb.webp" alt="" />
            <span><small>Moj auto</small><b>Škoda Superb</b></span>
            <ChevronDown size={10} strokeWidth={2.4} />
          </span>
        </div>
        <div className={styles.swipeBar}>
          <span className={styles.swipeTitle}><Flame size={13} />Svajp</span>
          <span className={styles.filterChip}><SlidersHorizontal size={11} />Filteri</span>
        </div>
        <div className={styles.swipeBody}>
          <div className={styles.progress}><i /></div>
          <div className={styles.stack}>
            <div className={styles.peek}><img src="/images/demo/volvo-v60.webp" alt="" /></div>
            <div className={styles.swipeCard}>
              <div className={styles.swipePhoto}>
                <img src="/images/demo/mazda-6.webp" alt="" />
                <span className={`${styles.plate} ${styles.receive}`}><ArrowDownLeft size={10} strokeWidth={2.8} />Dobijaš 2.500 €</span>
                <span className={styles.matchChip}><Sparkles size={9} />Dobar match</span>
                <span className={styles.likeStamp}>LIKE</span>
              </div>
              <div className={styles.swipeInfo}>
                <b>Mazda 6</b>
                <small>2.2 SkyActiv-D Revolution</small>
                <span className={styles.swipeSpecs}>
                  <span><CalendarDays size={9} strokeWidth={1.7} />2018.</span>
                  <span><Gauge size={9} strokeWidth={1.7} />132.000 km</span>
                  <span><Settings2 size={9} strokeWidth={1.7} />Manuelni</span>
                  <span><MapPin size={9} strokeWidth={1.7} />Beograd</span>
                </span>
                <span className={styles.swipePrice}><b>10.000 €</b><em>Pogledaj oglas<ChevronRight size={9} /></em></span>
              </div>
            </div>
          </div>
          <div className={styles.swipeActions}>
            <span className={styles.skip}><X size={20} strokeWidth={3} /></span>
            <em>3 / 24</em>
            <span className={styles.like}><Heart size={20} strokeWidth={3} /></span>
          </div>
          <p className={styles.swipeHint}>Prevuci desno = LIKE · levo = PRESKOK</p>
        </div>
        <div className={styles.tabBar}>
          <span><LayoutGrid size={15} strokeWidth={1.8} />Oglasi</span>
          <span><Heart size={15} strokeWidth={1.8} />Sačuvano</span>
          <span className={styles.tabActive}><Flame size={15} strokeWidth={2.5} />Svajp</span>
          <span><MessageCircle size={15} strokeWidth={1.8} />Poruke</span>
          <span><User size={15} strokeWidth={1.8} />Profil</span>
        </div>
      </div>
    </div>
  );
}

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
        <div className={`app-container ${styles.heroInner}`}>
          <div className={styles.heroCopy}>
            <h1 id="landing-title">Svajpuj automobile. Menjaj bez prodaje.</h1>
            <p>Dodaj svoj auto i prevlači kroz ponudu. Kad se dopadnete jedno drugom, dobijate match i dogovarate zamenu direktno sa vlasnikom.</p>
            <div className={styles.actions}>
              <button type="button" className={`${styles.btn} ${styles.btnPrimary}`} onClick={onAddCar}>Dodaj svoj auto</button>
              <Link href="/search" className={`${styles.btn} ${styles.btnSecondary}`}>Pogledaj oglase</Link>
            </div>
            <ul className={styles.perks}>
              {['Besplatno', 'Bez provizije', 'Doplata na svakom oglasu'].map(perk => (
                <li key={perk}><Check size={16} strokeWidth={2.4} aria-hidden="true" />{perk}</li>
              ))}
            </ul>
          </div>
          <SwipePhone />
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
          <p className={styles.lead}>Ne moraš prvo da prodaš svoj auto. Svajpuj, skupljaj matcheve i dogovori zamenu sa vlasnikom kome se dopada baš tvoj auto.</p>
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
              <h2 id="cta-title">Tvoj auto može biti nečiji sledeći match.</h2>
              <p>Dodaj ga besplatno za par minuta i počni da svajpuješ.</p>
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
