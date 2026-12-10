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
/** Side silhouettes, front to the left, drawn on a 64×28 grid with the road at y=21. */
const BODY_SHAPES: Record<string, { path: string; wheels: [number, number] }> = {
  SUV: { path: 'M3 21V13l9-2 7-7h33l5 7v10', wheels: [15, 47] },
  Sedan: { path: 'M3 21v-6l11-2 8-6h18l8 6h11l2 3v5', wheels: [15, 49] },
  Caravan: { path: 'M3 21v-6l11-2 8-6h34l3 6v8', wheels: [15, 49] },
  Hatchback: { path: 'M3 21v-6l11-2 8-6h22l6 5 1 9', wheels: [14, 42] },
  Coupe: { path: 'M3 21v-5l13-3 10-6h12l12 6h9l2 3v5', wheels: [15, 49] },
  MPV: { path: 'M3 21v-7l8-3 9-7h33l5 7v10', wheels: [15, 48] },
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
    <svg viewBox="0 0 64 28" fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" aria-hidden="true">
      <path d={shape.path} />
      <path d="M3 21h58" strokeOpacity={0.35} />
      {shape.wheels.map(x => <circle key={x} cx={x} cy={21} r={4.2} className={styles.wheel} />)}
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

      <section id="smart-match" className={styles.cta} aria-labelledby="cta-title">
        <div className="app-container">
          <div>
            <h2 id="cta-title">Imaš auto za zamenu?</h2>
            <p>Dodaj ga besplatno i vidi koje zamene te čekaju.</p>
          </div>
          <button type="button" className={`${styles.btn} ${styles.btnDark}`} onClick={onAddCar}>Dodaj svoj auto</button>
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
