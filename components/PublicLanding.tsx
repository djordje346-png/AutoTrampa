'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Caveat_Brush } from 'next/font/google';
import { ArrowDownLeft, ArrowLeftRight, ArrowRight, ArrowUpRight, Heart, MapPin, MessageCircle, Plus, Layers } from 'lucide-react';
import type { BodyType, Car } from '@/types';
import { DesktopFooter } from '@/components/DesktopFooter';
import PublicHeader from '@/components/PublicHeader';
import { useSearchPrefs, type SearchFilters } from '@/hooks/use-search-prefs';
import { formatEuro } from '@/lib/cars';
import styles from './PublicLanding.module.css';

/** Marker lettering, used only on the windshield signs. */
const marker = Caveat_Brush({ weight: '400', subsets: ['latin', 'latin-ext'], display: 'swap', variable: '--font-marker' });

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

/** The three answers a sign can give, always relative to the visitor's own car. */
const SIGNS = [
  { car: 'Škoda Superb', note: 'Menjam za manji', kind: 'receive', label: 'Dobijaš', amount: '2.500 €', Icon: ArrowDownLeft },
  { car: 'Mazda 6', note: 'Menjam, može dizel', kind: 'even', label: 'Ravna', amount: 'zamena', Icon: ArrowLeftRight },
  { car: 'Volvo V60', note: 'Menjam za SUV', kind: 'pay', label: 'Doplaćuješ', amount: '1.200 €', Icon: ArrowUpRight },
] as const;

const PERKS = [
  { Icon: Layers, title: 'Svajp', text: 'Automobili jedan po jedan. Najbolje kombinacije za tvoj auto dolaze prve.' },
  { Icon: Heart, title: 'Match', text: 'Kad se i drugom vlasniku dopadne tvoj auto, otvara vam se razgovor.' },
  { Icon: MessageCircle, title: 'Direktan dogovor', text: 'Bez posrednika i bez provizije. Ponuda i poruke su samo između vas.' },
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

/** An empty, dashed parking bay that holds the primary action. */
function EmptyBay({ onAddCar, label }: { onAddCar: () => void; label: string }) {
  return (
    <div className={styles.emptyBay}>
      <span className={styles.bayStencil} aria-hidden="true">Tvoje mesto</span>
      <button type="button" className={`${styles.btn} ${styles.btnOrange}`} onClick={onAddCar}>
        <Plus size={18} strokeWidth={2.6} aria-hidden="true" />{label}
      </button>
    </div>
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
      <div className={`${styles.landing} ${marker.variable}`}>
        <PublicHeader landing onAddCar={onAddCar} onSignIn={onSignIn} onRegister={onRegister} />

        {/* Hero: the market row before dawn. Two cars with signs, one bay left for yours. */}
        <section className={styles.hero} aria-labelledby="landing-title">
          <div className={`app-container ${styles.heroCopy}`}>
            <h1 id="landing-title">Zameni auto.<span>Bez prodaje.</span></h1>
            <p className={styles.heroSub}>Ponudi svoj auto u zamenu, vidi doplatu za svaki oglas i dogovori se direktno sa vlasnikom.</p>
          </div>

          <div className={styles.lot}>
            <div className={`app-container ${styles.row}`}>
              <div className={`${styles.bay} ${styles.bayLeft}`} role="img" aria-label="Volkswagen Golf, tabla: menjam za karavan">
                <span className={`${styles.carWrap} ${styles.carGolf}`}>
                  <img src="/images/landing/swap-golf.webp" alt="" width={645} height={328} />
                  <span className={`${styles.sign} ${styles.signGolf}`} aria-hidden="true">
                    <span className={styles.signHand}>Menjam za karavan</span>
                  </span>
                </span>
              </div>

              <EmptyBay onAddCar={onAddCar} label="Dodaj svoj auto" />

              <div className={`${styles.bay} ${styles.bayRight}`} role="img" aria-label="Volvo V50, tabla: menjam, dobijaš 2.500 evra doplate">
                <span className={`${styles.carWrap} ${styles.carVolvo}`}>
                  <img src="/images/landing/swap-volvo.webp" alt="" width={760} height={396} />
                  <span className={`${styles.sign} ${styles.signVolvo}`} aria-hidden="true">
                    <span className={styles.signHand}>Menjam</span>
                    <span className={`${styles.plate} ${styles.receive}`}><ArrowDownLeft size={14} strokeWidth={3} />Dobijaš 2.500 €</span>
                  </span>
                </span>
              </div>
            </div>
            <div className={`app-container ${styles.heroLinks}`}>
              <Link href="/search" className={styles.heroLink}>Pogledaj oglase<ArrowRight size={16} strokeWidth={2.4} aria-hidden="true" /></Link>
              <span className={styles.heroFacts}>Besplatno, bez provizije</span>
            </div>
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

        <section id="zasto-autotrampa" className={`${styles.section} ${styles.noTop}`} aria-labelledby="signs-title">
          <div className={`app-container ${styles.signsLayout}`}>
            <div className={styles.signsCopy}>
              <h2 id="signs-title" className={styles.h2}>Na svakom oglasu piše računica</h2>
              <p className={styles.lead}>Kad dodaš svoj auto, svaki oglas ti kaže ko kome doplaćuje i koliko. Ne moraš prvo da prodaš, ni da računaš napamet.</p>
            </div>
            <div>
            <ul className={styles.signBoard} aria-label="Primeri oznaka doplate">
              {SIGNS.map(({ car, note, kind, label, amount, Icon }) => (
                <li key={car} className={`${styles.bigSign} ${styles[kind]}`}>
                  <span className={styles.bigSignCar}>{car}</span>
                  <span className={styles.signHand}>{note}</span>
                  <span className={styles.bigFigure}>
                    <Icon size={22} strokeWidth={3} aria-hidden="true" />
                    <span><small>{label}</small>{amount}</span>
                  </span>
                </li>
              ))}
            </ul>
            <p className={styles.caption}>Primeri. Prave iznose vidiš kad dodaš svoj auto.</p>
            </div>
          </div>
          <div className={`app-container ${styles.perks}`}>
            {PERKS.map(({ Icon, title, text }) => (
              <div key={title} className={styles.perk}>
                <Icon size={22} strokeWidth={2.2} aria-hidden="true" />
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="kako-funkcionise" className={styles.steps} aria-labelledby="how-title">
          <div className="app-container">
            <h2 id="how-title" className={`${styles.h2} ${styles.onAsphalt}`}>Kako funkcioniše</h2>
            <ol className={styles.stepBays}>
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

        <section id="popularne-zamene" className={styles.section} aria-labelledby="listings-title">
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

        <section id="smart-match" className={styles.close} aria-labelledby="cta-title">
          <div className={`app-container ${styles.closeInner}`}>
            <div>
              <h2 id="cta-title" className={styles.onAsphalt}>Tvoj auto može biti nečija sledeća zamena.</h2>
              <p>Dodaj ga besplatno za par minuta i vidi koje zamene te čekaju.</p>
            </div>
            <EmptyBay onAddCar={onAddCar} label="Dodaj svoj auto" />
          </div>
        </section>
      </div>
      {/* Outside the scoped tokens, so the dark footer keeps its own colours. */}
      <DesktopFooter showOnMobile />
    </>
  );
}
