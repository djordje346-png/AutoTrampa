'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Caveat_Brush } from 'next/font/google';
import { ArrowDownLeft, ArrowLeftRight, ArrowRight, ArrowUpRight, Check, Flame, ChevronRight, Heart, LayoutGrid, MapPin, MessageCircle, SlidersHorizontal, X, ShieldCheck, FileCheck, Handshake } from 'lucide-react';
import type { BodyType, Car } from '@/types';
import { DesktopFooter } from '@/components/DesktopFooter';
import PublicHeader from '@/components/PublicHeader';
import { cardCity } from '@/components/MarketplaceV13Card';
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

/** Short version of /safety, in its own words. */
const SAFETY_TIPS = [
  { Icon: ShieldCheck, title: 'Proveri vlasništvo', text: 'Uporedi podatke sa saobraćajnom dozvolom i proveri broj šasije (VIN).' },
  { Icon: FileCheck, title: 'Pregledaj auto uživo', text: 'Probna vožnja i, ako možeš, nezavisni pregled kod majstora pre dogovora.' },
  { Icon: Handshake, title: 'Dogovor na papiru', text: 'Tačan iznos doplate i pisani dokument o zameni pre predaje ključeva.' },
];

function DoplataPlates() {
  return (
    <span className={styles.plates} aria-label="Primeri oznaka doplate">
      <span className={`${styles.plate} ${styles.receive}`}><ArrowDownLeft size={16} strokeWidth={2.8} aria-hidden="true" />Doplata tebi 2.500 €</span>
      <span className={`${styles.plate} ${styles.pay}`}><ArrowUpRight size={16} strokeWidth={2.8} aria-hidden="true" />Tvoja doplata 1.200 €</span>
      <span className={`${styles.plate} ${styles.even}`}><ArrowLeftRight size={16} strokeWidth={2.6} aria-hidden="true" />Ravna zamena</span>
    </span>
  );
}

/** A phone showing the app's real swipe screen, mid-swipe to the right. Illustrative data. */
function SwipePhone() {
  return (
    <div className={styles.phone} role="img" aria-label="Telefon sa otvorenim Svajp režimom: Mazda 6 sa oznakom Doplata tebi 800 €, dugmad Preskoči i Sviđa mi se">
      <div className={styles.phoneScreen} aria-hidden="true">
        <div className={styles.phoneStatus}><span>9:41</span><span className={styles.phoneIsland} /><span className={styles.phoneBars}><i /><i /><i /></span></div>
        <div className={styles.phoneHeader}>
          <span className={styles.phoneTitle}><Flame size={11} />Svajp</span>
          <span className={styles.phoneFilters}><SlidersHorizontal size={9} />Filteri</span>
        </div>
        <div className={styles.phoneProgress}><i /></div>
        <div className={styles.phoneDeck}>
          <div className={styles.phoneNext}><img src="/images/demo/volvo-v60.webp" alt="" loading="lazy" /></div>
          <div className={styles.phoneCard}>
            <div className={styles.phonePhoto}>
              <img src="/images/demo/mazda-6.webp" alt="" loading="lazy" />
              <span className={styles.phoneBadge}><ArrowDownLeft size={9} strokeWidth={3} />Doplata tebi 800 €</span>
              <span className={styles.phoneLike}>LIKE</span>
            </div>
            <div className={styles.phoneBody}>
              <b>Mazda 6</b>
              <span className={styles.phoneSub}>Karavan · Dizel</span>
              <span className={styles.phoneFacts}><span>2014</span><span>205.500 km</span><span>Manuelni</span><span>Novi Sad</span></span>
              <span className={styles.phonePrice}><strong>9.700 €</strong><em>Pogledaj oglas<ChevronRight size={8} /></em></span>
            </div>
          </div>
        </div>
        <div className={styles.phoneActions}>
          <span className={styles.phoneSkip}><X size={16} strokeWidth={3} /></span>
          <span className={styles.phoneCount}>3 / 24</span>
          <span className={styles.phoneHeart}><Heart size={16} strokeWidth={3} /></span>
        </div>
      </div>
    </div>
  );
}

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
        <span className={styles.cardCity}><MapPin size={12} aria-hidden="true" /><span>{cardCity(car.city) ?? 'Srbija'}</span></span>
      </span>
    </Link>
  );
}

export default function PublicLanding({ cars, listingsReady, onAddCar, onSignIn, onRegister }: PublicLandingProps) {
  const router = useRouter();
  const { update, reset } = useSearchPrefs();
  const heroRef = useRef<HTMLElement>(null);
  const ctaRef = useRef<HTMLElement>(null);
  const [showStickyCta, setShowStickyCta] = useState(false);

  // Show the phone bar only while neither the hero, the closing CTA nor the footer is on screen.
  useEffect(() => {
    const targets = [heroRef.current, ctaRef.current, document.querySelector('footer')].filter((el): el is HTMLElement => Boolean(el));
    if (!targets.length || typeof IntersectionObserver === 'undefined') return;
    const visible = new Set<Element>();
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => (entry.isIntersecting ? visible.add(entry.target) : visible.delete(entry.target)));
      setShowStickyCta(visible.size === 0);
    });
    targets.forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, []);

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

        <section ref={heroRef} className={styles.hero} aria-labelledby="landing-title">
          <div className={`app-container ${styles.heroInner}`}>
            <div className={styles.heroCopy}>
              <h1 id="landing-title">Zameni auto.<span>Bez prodaje.</span></h1>
              <p className={styles.heroSub}>Ponudi svoj auto u zamenu, vidi doplatu za svaki oglas i dogovori se direktno sa vlasnikom.</p>
              <div className={styles.heroActions}>
                <button type="button" className={`${styles.btn} ${styles.btnOrange}`} onClick={onAddCar}>
                  Dodaj svoj auto<ArrowRight size={18} strokeWidth={2.4} aria-hidden="true" />
                </button>
                <Link href="/search" className={`${styles.btn} ${styles.btnGhost}`}>Pogledaj oglase</Link>
              </div>
              <ul className={styles.perks}>
                {['Besplatno', 'Bez provizije', 'Direktan dogovor'].map(perk => (
                  <li key={perk}><Check size={14} strokeWidth={3} aria-hidden="true" />{perk}</li>
                ))}
              </ul>
            </div>

            {/* Your car and the one you want, side by side; one sign says what the swap pays. */}
            <div className={styles.lot} role="img" aria-label="Tvoj auto, Volkswagen Golf, pored Volva sa tablom: menjam, doplata tebi 2.500 €">
              <div className={styles.bay}>
                <span className={`${styles.carWrap} ${styles.carGolf}`}>
                  <img src="/images/landing/swap-golf.webp" alt="" width={645} height={328} />
                </span>
                <span className={styles.carLabel} aria-hidden="true">Tvoj auto</span>
              </div>
              <div className={styles.bay}>
                <span className={`${styles.carWrap} ${styles.carVolvo}`}>
                  <img src="/images/landing/swap-volvo.webp" alt="" width={760} height={396} />
                  <span className={styles.sign} aria-hidden="true">
                    <span className={styles.signHand}>Menjam</span>
                    <span className={`${styles.plate} ${styles.receive} ${styles.signPlate}`}><ArrowDownLeft size={14} strokeWidth={3} />Doplata tebi 2.500 €</span>
                  </span>
                </span>
                <span className={styles.carLabel} aria-hidden="true">Auto koji želiš</span>
              </div>
            </div>
          </div>
        </section>

        <section className={`${styles.section} ${styles.noBottom}`} aria-labelledby="bodies-title">
          <div className="app-container">
            <h2 id="bodies-title" className={styles.h2}>Šta tražiš?</h2>
            <div className={styles.bodies}>
              {BODY_TILES.map(({ type, label, image }) => (
                <button key={type} type="button" className={styles.bodyTile} onClick={() => openSearch({ bodyType: type })}>
                  <img src={image} alt="" width={560} height={250} />
                  {label}
                </button>
              ))}
              <Link href="/search" className={`${styles.bodyTile} ${styles.bodyAll}`}>
                <span className={styles.bodyAllIcon} aria-hidden="true"><LayoutGrid size={26} strokeWidth={2} /></span>
                Svi oglasi
              </Link>
            </div>
          </div>
        </section>

        <section id="zasto-autotrampa" className={styles.section} aria-labelledby="features-title">
          <div className="app-container">
            <h2 id="features-title" className={styles.h2}>Sve za zamenu, na jednom mestu</h2>
            <p className={styles.lead}>Ne moraš prvo da prodaš svoj auto. Vidiš razliku u ceni, nalaziš vlasnike koje zanima baš tvoj auto i dogovaraš se direktno.</p>
            <div className={styles.bento}>
              <article className={`${styles.tile} ${styles.tileSwipe}`}>
                <span className={styles.tileIcon} aria-hidden="true"><Flame size={22} /></span>
                <h3>Svajp</h3>
                <p>Automobili jedan po jedan. Desno ako ti se sviđa, levo ako ne. Najbolje kombinacije za tvoj auto dolaze prve.</p>
                <SwipePhone />
              </article>
              <article className={`${styles.tile} ${styles.tileLight}`}>
                <span className={styles.tileIcon} aria-hidden="true"><ArrowLeftRight size={22} /></span>
                <h3>Doplata za svaki oglas</h3>
                <p>Na svakom oglasu piše ko kome doplaćuje i koliko, u odnosu na tvoj auto.</p>
                <DoplataPlates />
              </article>
              <article className={`${styles.tile} ${styles.tileOrange}`}>
                <span className={styles.tileIcon} aria-hidden="true"><Heart size={22} /></span>
                <h3>Match</h3>
                <p>Kad se i drugom vlasniku dopadne tvoj auto, otvara vam se razgovor.</p>
                <div className={styles.matchPair} aria-hidden="true">
                  <img src="/images/demo/skoda-superb.webp" alt="" loading="lazy" />
                  <span><Heart size={24} fill="currentColor" /></span>
                  <img src="/images/demo/mazda-6.webp" alt="" loading="lazy" />
                </div>
              </article>
              <article className={`${styles.tile} ${styles.tileLight}`}>
                <span className={styles.tileIcon} aria-hidden="true"><MessageCircle size={22} /></span>
                <h3>Direktan dogovor</h3>
                <p>Bez posrednika i bez provizije. Ponuda, poruke i dogovor su samo između vas.</p>
                <div className={styles.bubbles} aria-hidden="true">
                  <span className={styles.bubbleIn}>Može zamena uz 2.500 € doplate?</span>
                  <span className={styles.bubbleOut}>Može, vidimo se u subotu.</span>
                </div>
              </article>
              <Link href="/search" className={`${styles.tile} ${styles.tileMuted} ${styles.tileLink}`}>
                <span className={styles.tileIcon} aria-hidden="true"><LayoutGrid size={22} /></span>
                <h3>Ili klasično</h3>
                <p>Svi oglasi su i u preglednoj listi, sa filterima po marki, ceni, gorivu i karoseriji.</p>
                <span className={styles.tileMore}>Pogledaj oglase<ArrowRight size={16} strokeWidth={2.4} aria-hidden="true" /></span>
              </Link>
            </div>
          </div>
        </section>

        <section id="kako-funkcionise" className={`${styles.section} ${styles.noTop}`} aria-labelledby="how-title">
          <div className="app-container">
            <h2 id="how-title" className={styles.h2}>Kako funkcioniše</h2>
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

        <section id="popularne-zamene" className={`${styles.section} ${styles.noTop}`} aria-labelledby="listings-title">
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

        <section id="bezbedna-zamena" className={`${styles.section} ${styles.noTop}`} aria-labelledby="safety-title">
          <div className="app-container">
            <div className={styles.head}>
              <h2 id="safety-title" className={styles.h2}>Bezbedna zamena</h2>
              <Link href="/safety" className={styles.link}>Sve preporuke</Link>
            </div>
            <ul className={styles.safety}>
              {SAFETY_TIPS.map(({ Icon, title, text }) => (
                <li key={title}>
                  <span className={styles.safetyIcon} aria-hidden="true"><Icon size={20} strokeWidth={2.2} /></span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="smart-match" ref={ctaRef} className={styles.cta} aria-labelledby="cta-title">
          <div className={`app-container ${styles.ctaInner}`}>
            <div>
              <h2 id="cta-title">Tvoj auto može biti nečija sledeća zamena.</h2>
              <p>Dodaj ga besplatno za par minuta i vidi koje zamene te čekaju.</p>
            </div>
            <button type="button" className={`${styles.btn} ${styles.btnNavy} ${styles.btnCompact}`} onClick={onAddCar}>
              Dodaj svoj auto<ArrowRight size={18} strokeWidth={2.4} aria-hidden="true" />
            </button>
          </div>
        </section>
        {/* Phones only: keeps the main action at hand once the hero has scrolled away. */}
        {showStickyCta && (
          <div className={styles.stickyCta}>
            <button type="button" className={`${styles.btn} ${styles.btnOrange}`} onClick={onAddCar}>
              Dodaj svoj auto<ArrowRight size={18} strokeWidth={2.4} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
      {/* Outside the scoped light tokens, so the dark footer keeps its own colours. */}
      <DesktopFooter showOnMobile />
    </>
  );
}
