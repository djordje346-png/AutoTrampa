'use client';

import { useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight } from 'lucide-react';
import type { BodyType, Car } from '@/types';
import { DesktopFooter } from '@/components/DesktopFooter';
import PublicHeader from '@/components/PublicHeader';
import MarketplaceV13Card from '@/components/MarketplaceV13Card';
import { useSearchPrefs, type SearchFilters } from '@/hooks/use-search-prefs';
import { formatEuro } from '@/lib/cars';
import { bodyLabel } from '@/lib/labels';
import styles from './PublicLanding.module.css';

interface PublicLandingProps {
  cars: Car[];
  listingsReady: boolean;
  onAddCar: () => void;
  onSignIn: () => void;
  onRegister: () => void;
}

/**
 * Counts only help once there is a real choice: "Prikaži 3 auta" makes the
 * site look empty. Below this many listings the numbers stay hidden.
 */
const SHOW_COUNTS_FROM = 30;
/** "Similar value" for the hero search: ±30% of the user's car, rounded to 500 €. */
const VALUE_BAND = 0.3;
const roundTo500 = (value: number) => Math.round(value / 500) * 500;
const brandLabel = (brand: string) => (brand === 'Skoda' ? 'Škoda' : brand === 'Citroen' ? 'Citroën' : brand);

const BODY_TILES: BodyType[] = ['SUV', 'Sedan', 'Caravan', 'Hatchback', 'Coupe', 'MPV'];
/** Filled side silhouettes, front to the left, on a 96×40 grid with wheel centres at y=30. */
const BODY_SHAPES: Record<string, { body: string; windows: string[]; wheels: [number, number]; r: number }> = {
  SUV: {
    body: 'M6 28 L6 18 C6 16.2 7 15.2 9 15 L23 14 L30 6.5 C31 5.5 32.5 5 34.5 5 L83 5 C85.5 5 87 6 87.6 8 L89.6 15 L90 28 Z',
    windows: ['M33 7.8 L36 7.5 L50 7.5 L50 13 L27.5 13 Z', 'M53 7.5 L67 7.5 L67 13 L53 13 Z', 'M70 7.5 L82.5 7.5 C84 7.5 84.8 8.2 85.2 9.4 L86.3 13 L70 13 Z'],
    wheels: [23, 74],
    r: 8,
  },
  Sedan: {
    body: 'M6 30 C6 26 7 24 10 23 L24 21 L34 13 C35 12 37 11.5 39 11.5 L58 11.5 C61 11.5 63 12.5 65 14 L72 20 L86 21.5 C89 22 90 24 90 26 L90 30 Z',
    windows: ['M37 14 L40 13.8 L50 13.8 L50 20.2 L30 20.2 Z', 'M53 13.8 L58 13.8 C60 13.8 61.5 14.5 63 15.7 L67.5 20.2 L53 20.2 Z'],
    wheels: [22, 74],
    r: 7,
  },
  Caravan: {
    body: 'M6 30 C6 26 7 24 10 23 L24 21 L34 13 C35 12 37 11.5 39 11.5 L84 11.5 C86 11.5 87.5 12.5 88 14.5 L90 22 L90 30 Z',
    windows: ['M37 14 L40 13.8 L50 13.8 L50 20.2 L30 20.2 Z', 'M53 13.8 L67 13.8 L67 20.2 L53 20.2 Z', 'M70 13.8 L83 13.8 C84.3 13.8 85 14.5 85.3 15.5 L86.5 20.2 L70 20.2 Z'],
    wheels: [22, 75],
    r: 7,
  },
  Hatchback: {
    body: 'M14 30 C14 26 15 24 18 23 L31 21 L40 13 C41.5 11.8 43.5 11.5 45.5 11.5 L71 11.5 C73.5 11.5 75 12.5 76 14 L80.5 22 L82 30 Z',
    windows: ['M43 14 L46 13.8 L56 13.8 L56 20.2 L37 20.2 Z', 'M59 13.8 L70.5 13.8 C72 13.8 73 14.5 73.6 15.6 L76.2 20.2 L59 20.2 Z'],
    wheels: [29, 71],
    r: 7,
  },
  Coupe: {
    body: 'M5 30 C5 26 6 24 9 23 L26 20.5 L38 13.5 C40 12.5 42 12 44 12 L56 12 C60 12 63 13 66 15 L74 20 L88 22 C90 22.5 91 24 91 26 L91 30 Z',
    windows: ['M41 14.5 L44 14 L56 14 C59 14 61 15 63 16.5 L67 20 L33 20 Z'],
    wheels: [22, 76],
    r: 7,
  },
  MPV: {
    body: 'M6 30 L6 23.5 C6 22 7 21 9 20.5 L14 19.5 L31 6.5 C32.5 5.5 34 5 36 5 L84 5 C86.5 5 88 6 88.5 8 L90 20 L90 30 Z',
    windows: ['M34 8 L37 7.6 L49 7.6 L49 15.5 L23.5 15.5 Z', 'M52 7.6 L66 7.6 L66 15.5 L52 15.5 Z', 'M69 7.6 L83 7.6 C84.5 7.6 85.3 8.4 85.6 9.6 L86.7 15.5 L69 15.5 Z'],
    wheels: [22, 75],
    r: 7.5,
  },
};

const POPULAR_BRANDS = ['Volkswagen', 'Audi', 'BMW', 'Skoda', 'Opel', 'Peugeot', 'Renault', 'Toyota', 'Hyundai', 'Kia'];
/** Model names exactly as the search filter matches them (lib/car-brands.ts). */
const POPULAR_MODELS: { brand: string; models: { model: string; label?: string }[] }[] = [
  { brand: 'Volkswagen', models: [{ model: 'Golf' }, { model: 'Passat' }, { model: 'Tiguan' }, { model: 'Polo' }] },
  { brand: 'Audi', models: [{ model: 'A3' }, { model: 'A4' }, { model: 'A6' }, { model: 'Q5' }] },
  { brand: 'BMW', models: [{ model: '3 Series', label: 'Serija 3' }, { model: '5 Series', label: 'Serija 5' }, { model: 'X3' }, { model: 'X1' }] },
  { brand: 'Skoda', models: [{ model: 'Octavia' }, { model: 'Superb' }, { model: 'Fabia' }, { model: 'Kodiaq' }] },
  { brand: 'Opel', models: [{ model: 'Astra' }, { model: 'Corsa' }, { model: 'Insignia' }, { model: 'Mokka' }] },
  { brand: 'Peugeot', models: [{ model: '208' }, { model: '308' }, { model: '3008' }, { model: '508' }] },
];

function BodyIcon({ type }: { type: string }) {
  const shape = BODY_SHAPES[type];
  return (
    <svg viewBox="0 0 96 40" aria-hidden="true">
      <path d={shape.body} fill="currentColor" />
      {shape.windows.map(d => <path key={d} d={d} className={styles.window} />)}
      {shape.wheels.map(x => (
        <g key={x}>
          <circle cx={x} cy={30} r={shape.r} fill="currentColor" className={styles.tyre} />
          <circle cx={x} cy={30} r={2.6} className={styles.hub} />
        </g>
      ))}
    </svg>
  );
}

export default function PublicLanding({ cars, listingsReady, onAddCar, onSignIn, onRegister }: PublicLandingProps) {
  const router = useRouter();
  const { update, reset } = useSearchPrefs();
  const [myValue, setMyValue] = useState('');
  const [wantBrand, setWantBrand] = useState('');
  const [wantBody, setWantBody] = useState<BodyType | ''>('');

  const showCounts = cars.length >= SHOW_COUNTS_FROM;
  const value = Number(myValue.replace(/\D/g, ''));
  const priceMin = value > 0 ? roundTo500(value * (1 - VALUE_BAND)) : null;
  const priceMax = value > 0 ? roundTo500(value * (1 + VALUE_BAND)) : null;

  const brandOptions = useMemo(
    () => Array.from(new Set([...cars.map(car => car.brand), ...POPULAR_BRANDS])).sort((a, b) => brandLabel(a).localeCompare(brandLabel(b), 'sr')),
    [cars],
  );
  const bodyCounts = useMemo(() => cars.reduce<Record<string, number>>((acc, car) => {
    if (car.bodyType) acc[car.bodyType] = (acc[car.bodyType] ?? 0) + 1;
    return acc;
  }, {}), [cars]);
  const matchCount = useMemo(() => cars.filter(car =>
    (!wantBrand || car.brand === wantBrand)
    && (!wantBody || car.bodyType === wantBody)
    && (priceMin == null || priceMax == null || (car.price >= priceMin && car.price <= priceMax)),
  ).length, [cars, wantBrand, wantBody, priceMin, priceMax]);
  // Real listings first; demo listings fill the grid until there are enough.
  const showcase = useMemo(() => {
    const real = cars.filter(car => Boolean(car.ownerId));
    const demo = cars.filter(car => !car.ownerId);
    return [...real, ...demo].slice(0, 8);
  }, [cars]);

  /** Every way in lands on Pretraga with a clean set of ordinary search filters. */
  function openSearch(patch: Partial<SearchFilters>, model?: string) {
    reset();
    update(patch);
    // A brand change clears the model, so the model goes in its own update.
    if (model) update({ model });
    router.push('/search');
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    openSearch({ brand: wantBrand || null, bodyType: wantBody || null, priceMin, priceMax });
  }

  const goLabel = !showCounts
    ? 'Prikaži zamene'
    : matchCount === 0
      ? 'Nema auta za ovaj izbor'
      : `Prikaži ${matchCount} ${matchCount === 1 ? 'auto' : 'auta'} za zamenu`;

  return (
    <div className={styles.landing}>
      <PublicHeader landing onAddCar={onAddCar} onSignIn={onSignIn} onRegister={onRegister} />

      <section className={`app-container ${styles.hero}`} aria-labelledby="landing-title">
        <h1 id="landing-title">Zameni auto bez prodaje.</h1>
        <p className={styles.sub}>Upiši koliko vredi tvoj auto i šta tražiš. Za svaki oglas vidiš koliko ti fali ili koliko dobijaš.</p>

        <form className={styles.swap} onSubmit={submit} aria-label="Pretraga zamene">
          <div className={styles.side}>
            <h2>Moj auto</h2>
            <label className={`${styles.field} ${styles.euro}`}>
              <span>Vrednost</span>
              <input
                inputMode="numeric"
                autoComplete="off"
                placeholder="npr. 12.000"
                value={myValue}
                onChange={(event) => {
                  const digits = event.target.value.replace(/\D/g, '').slice(0, 6);
                  setMyValue(digits ? new Intl.NumberFormat('sr-RS').format(Number(digits)) : '');
                }}
              />
            </label>
          </div>
          <div className={styles.mid} aria-hidden="true"><span><ArrowLeftRight size={18} strokeWidth={2.2} /></span></div>
          <div className={styles.side}>
            <h2>Tražim</h2>
            <div className={styles.pair}>
              <label className={styles.field}>
                <span>Marka</span>
                <select value={wantBrand} onChange={(event) => setWantBrand(event.target.value)}>
                  <option value="">Bilo koja</option>
                  {brandOptions.map(brand => <option key={brand} value={brand}>{brandLabel(brand)}</option>)}
                </select>
              </label>
              <label className={styles.field}>
                <span>Karoserija</span>
                <select value={wantBody} onChange={(event) => setWantBody(event.target.value as BodyType | '')}>
                  <option value="">Bilo koja</option>
                  {BODY_TILES.map(type => <option key={type} value={type}>{bodyLabel(type)}</option>)}
                </select>
              </label>
            </div>
          </div>
          <button type="submit" className={`${styles.btn} ${styles.go}`} aria-live="polite">{goLabel}</button>
          <p className={styles.hint}>
            {priceMin != null && priceMax != null
              ? `Auti vrednosti od ${formatEuro(priceMin)} do ${formatEuro(priceMax)}. Za svaki vidiš tačnu doplatu.`
              : 'Pretraga je besplatna. Nalog ti treba tek kad pošalješ ponudu.'}
          </p>
        </form>
      </section>

      <section className={`app-container ${styles.ways}`} aria-labelledby="ways-title">
        <h2 id="ways-title">Šta tražiš?</h2>
        <div className={styles.bodies}>
          {BODY_TILES.map(type => (
            <button key={type} type="button" className={styles.bodyTile} onClick={() => openSearch({ bodyType: type })}>
              <BodyIcon type={type} />
              {bodyLabel(type)}
              <small>{showCounts && bodyCounts[type] ? `${bodyCounts[type]} ${bodyCounts[type] === 1 ? 'oglas' : 'oglasa'}` : ' '}</small>
            </button>
          ))}
        </div>
        <div className={styles.brands} aria-label="Popularne marke">
          {POPULAR_BRANDS.map(brand => (
            <button key={brand} type="button" onClick={() => openSearch({ brand })}>{brandLabel(brand)}</button>
          ))}
        </div>
      </section>

      <section id="popularne-zamene" className={styles.section} aria-labelledby="listings-title">
        <div className="app-container">
          <div className={styles.head}>
            <div>
              <h2 id="listings-title">Najnoviji oglasi</h2>
              <p>Prijavi se i dodaj svoj auto da za svaki oglas vidiš doplatu.</p>
            </div>
            <Link href="/search" className={styles.link}>Pogledaj sve oglase</Link>
          </div>
          {!listingsReady && showcase.length === 0 ? (
            <p className={styles.muted} role="status">Oglasi se učitavaju…</p>
          ) : showcase.length ? (
            <div className={styles.grid}>
              {showcase.map((car, index) => (
                <div key={car.id} className={index >= 4 ? styles.wideOnly : undefined}>
                  <MarketplaceV13Card car={car} minimalHome />
                </div>
              ))}
            </div>
          ) : (
            <p className={styles.muted}>Još nema oglasa. Budi prvi i dodaj svoj auto.</p>
          )}
        </div>
      </section>

      <section id="kako-funkcionise" className={`${styles.section} ${styles.how}`} aria-labelledby="how-title">
        <div className="app-container">
          <div className={styles.head}>
            <div>
              <h2 id="how-title">Kako funkcioniše zamena</h2>
              <p>Bez prodaje, bez posrednika i bez provizije.</p>
            </div>
          </div>
          <ol className={styles.steps}>
            <li>
              <h3>Dodaj svoj auto</h3>
              <p>Fotografije, godište, kilometraža i vrednost. Oglas je gotov za par minuta.</p>
            </li>
            <li>
              <h3>Vidi doplatu</h3>
              <p>Za svaki oglas odmah piše ko kome doplaćuje.</p>
              <div className={styles.plates} aria-label="Primeri oznaka doplate">
                <span className={styles.receive}><ArrowDownLeft size={13} strokeWidth={2.6} aria-hidden="true" />Dobijaš 2.500 €</span>
                <span className={styles.pay}><ArrowUpRight size={13} strokeWidth={2.6} aria-hidden="true" />Doplata 1.200 €</span>
                <span className={styles.even}><ArrowLeftRight size={13} strokeWidth={2.6} aria-hidden="true" />Ravna zamena</span>
              </div>
            </li>
            <li>
              <h3>Dogovori se</h3>
              <p>Pošalji ponudu ili prevuci kroz Swipe. Kad se oba vlasnika zainteresuju, otvarate razgovor.</p>
            </li>
          </ol>
        </div>
      </section>

      <section id="smart-match" className={styles.section} aria-labelledby="cta-title">
        <div className="app-container">
          <div className={styles.cta}>
            {/* Photo: Janne Aspegren on Unsplash (Unsplash License). */}
            <img className={styles.ctaPhoto} src="/images/landing/keys-handover.webp" alt="" width={1000} height={1250} loading="lazy" />
            <div className={styles.ctaCopy}>
              <h2 id="cta-title">Imaš auto za zamenu?</h2>
              <p>Dodaj ga besplatno i vidi koje zamene te čekaju. Doplatu za svaki oglas vidiš odmah, a dogovor je samo između vas.</p>
              <button type="button" className={styles.btn} onClick={onAddCar}>Dodaj svoj auto</button>
            </div>
          </div>
        </div>
      </section>

      <section id="modeli" className={styles.section} aria-labelledby="models-title">
        <div className="app-container">
          <div className={styles.head}><h2 id="models-title">Popularni modeli za zamenu</h2></div>
          <div className={styles.models}>
            {POPULAR_MODELS.map(({ brand, models }) => (
              <div key={brand}>
                <h3>{brandLabel(brand)}</h3>
                {models.map(({ model, label }) => (
                  <button key={model} type="button" onClick={() => openSearch({ brand }, model)}>{label ?? model}</button>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      <DesktopFooter showOnMobile />
    </div>
  );
}
