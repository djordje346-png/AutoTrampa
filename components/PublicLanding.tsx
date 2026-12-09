'use client';

import { useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowDownLeft, Heart, X } from 'lucide-react';
import type { Car } from '@/types';
import { DesktopFooter } from '@/components/DesktopFooter';
import PublicHeader from '@/components/PublicHeader';
import MarketplaceV13Card from '@/components/MarketplaceV13Card';
import { useSearchPrefs } from '@/hooks/use-search-prefs';
import styles from './PublicLanding.module.css';

interface PublicLandingProps {
  cars: Car[];
  listingsReady: boolean;
  onAddCar: () => void;
  onSignIn: () => void;
  onRegister: () => void;
}

const STEPS = [
  { title: 'Dodaj svoj auto', description: 'Fotografije, godište, kilometraža i vrednost. Oglas je gotov za par minuta.' },
  { title: 'Prevuci kroz ponudu', description: 'Za svaki auto odmah vidiš doplatu u odnosu na tvoj. Najbolje kombinacije dolaze prve.' },
  { title: 'Dogovori zamenu', description: 'Kad se svidite jedno drugom, dobijate Match i dogovarate se direktno, bez posrednika.' },
] as const;

/** Popular brands as written in listings (the filter matches exactly). */
const POPULAR_BRANDS = ['Volkswagen', 'Audi', 'BMW', 'Skoda', 'Opel', 'Peugeot', 'Renault', 'Toyota'] as const;
const brandLabel = (brand: string) => (brand === 'Skoda' ? 'Škoda' : brand);

/** "Similar value" for the hero search: ±30% of the user's car, rounded to 500 €. */
const VALUE_BAND = 0.3;
const roundTo500 = (value: number) => Math.round(value / 500) * 500;

/**
 * Curated, matching pair (front three-quarter, daylight) used by the
 * illustrations. Never live listings: a user's test photo once became the face
 * of the landing. Prices are illustrative, chosen to show a doplata.
 */
const ILLUSTRATION = {
  own: { image: '/images/demo/skoda-superb.webp', name: 'Škoda Superb' },
  other: { image: '/images/demo/mazda-6.webp', name: 'Mazda 6' },
  doplata: 'Dobijaš 2.500 €',
};

export default function PublicLanding({ cars, listingsReady, onAddCar, onSignIn, onRegister }: PublicLandingProps) {
  const router = useRouter();
  const { update: updateFilters } = useSearchPrefs();
  const [carValue, setCarValue] = useState('');
  const [wantedBrand, setWantedBrand] = useState('');

  // Real listings first; demo listings fill the strip until there are enough.
  const showcase = useMemo(() => {
    const real = cars.filter(car => Boolean(car.ownerId));
    const demo = cars.filter(car => !car.ownerId);
    return [...real.slice(0, 8), ...demo].slice(0, 10);
  }, [cars]);
  const brandOptions = useMemo(
    () => Array.from(new Set(cars.map(car => car.brand))).sort((a, b) => brandLabel(a).localeCompare(brandLabel(b), 'sr')),
    [cars],
  );

  /** Opens Pretraga with the hero search applied as ordinary search filters. */
  function showSwaps(event: FormEvent) {
    event.preventDefault();
    const value = Number(carValue.replace(/\D/g, ''));
    updateFilters({
      brand: wantedBrand || null,
      priceMin: value > 0 ? roundTo500(value * (1 - VALUE_BAND)) : null,
      priceMax: value > 0 ? roundTo500(value * (1 + VALUE_BAND)) : null,
    });
    router.push('/search');
  }

  function browseBrand(brand: string) {
    updateFilters({ brand, priceMin: null, priceMax: null });
    router.push('/search');
  }

  return (
    <div className={styles.landing}>
      <PublicHeader landing onAddCar={onAddCar} onSignIn={onSignIn} onRegister={onRegister} />

      {/* Hero: one stage with the two cars facing each other; copy over the
          sky, the search for a swap overlapping the bottom edge. */}
      <section className={styles.hero} aria-labelledby="landing-title">
        <div className="app-container">
          <div className={styles.stage}>
            <picture>
              <source media="(min-width: 768px)" srcSet="/images/landing/hero-swap.webp" />
              <img className={styles.stageImage} src="/images/landing/hero-swap-mobile.webp" alt="" width={1144} height={887} fetchPriority="high" />
            </picture>
            <div className={styles.stageCopy}>
              <h1 id="landing-title">Tvoj sledeći auto možda već čeka na tebe.</h1>
              <p>Prevuci kroz automobile, vidi doplatu za svaki oglas i dogovori zamenu direktno sa vlasnikom.</p>
            </div>
          </div>

          <form className={styles.search} onSubmit={showSwaps} aria-label="Pronađi zamenu">
            <label className={styles.field}>
              <span>Koliko vredi tvoj auto?</span>
              <span className={styles.inputWrap}>
                <input inputMode="numeric" autoComplete="off" placeholder="npr. 12.000" value={carValue} onChange={(event) => setCarValue(event.target.value.replace(/[^\d.]/g, ''))} />
                <span aria-hidden="true">€</span>
              </span>
            </label>
            <label className={styles.field}>
              <span>Šta tražiš?</span>
              <select value={wantedBrand} onChange={(event) => setWantedBrand(event.target.value)}>
                <option value="">Sve marke</option>
                {brandOptions.map(brand => <option key={brand} value={brand}>{brandLabel(brand)}</option>)}
              </select>
            </label>
            <button type="submit" className={styles.primary}>Prikaži zamene</button>
          </form>
          <p className={styles.searchNote}>
            Prikazujemo automobile slične vrednosti tvom.{' '}
            <button type="button" onClick={onAddCar}>Dodaj svoj auto besplatno</button>
          </p>

          <nav className={styles.brands} aria-label="Popularne marke">
            <span>Popularne marke</span>
            {POPULAR_BRANDS.map(brand => (
              <button key={brand} type="button" onClick={() => browseBrand(brand)}>{brandLabel(brand)}</button>
            ))}
          </nav>
        </div>
      </section>

      {/* How it works: the steps as text, the two product moments as photo tiles. */}
      <section id="kako-funkcionise" className={styles.section} aria-labelledby="how-title">
        <div className={`app-container ${styles.how}`}>
          <div className={styles.howCopy}>
            <h2 id="how-title">Zamena u tri koraka</h2>
            <p className={styles.lead}>Ne moraš prvo da prodaš svoj auto. Ponudi ga za onaj koji želiš, uz doplatu ili bez nje.</p>
            <ol className={styles.steps}>
              {STEPS.map(({ title, description }, index) => (
                <li key={title}>
                  <span className={styles.stepNumber} aria-hidden="true">{index + 1}</span>
                  <div>
                    <h3>{title}</h3>
                    <p>{description}</p>
                  </div>
                </li>
              ))}
            </ol>
            <button type="button" onClick={onAddCar} className={styles.primary}>Dodaj svoj auto</button>
          </div>

          <div id="zasto-autotrampa" className={styles.tiles}>
            <figure className={styles.tile}>
              <div className={styles.tilePhoto}>
                <img src={ILLUSTRATION.other.image} alt="" loading="lazy" width={960} height={474} />
                <span className={styles.plate}><ArrowDownLeft size={13} strokeWidth={2.6} aria-hidden="true" />{ILLUSTRATION.doplata}</span>
              </div>
              <div className={styles.swipeBar} aria-hidden="true"><span><X size={16} /></span><span><Heart size={16} /></span></div>
              <figcaption>
                <strong>Swipe</strong>
                <span>Automobili jedan po jedan, sa doplatom na svakom.</span>
              </figcaption>
            </figure>
            <figure className={`${styles.tile} ${styles.tileAccent}`}>
              <div className={styles.matchPair}>
                <img src={ILLUSTRATION.own.image} alt="" loading="lazy" width={960} height={494} />
                <img src={ILLUSTRATION.other.image} alt="" loading="lazy" width={960} height={474} />
                <span className={styles.matchHeart} aria-hidden="true"><Heart size={18} fill="currentColor" /></span>
              </div>
              <figcaption>
                <strong>Match</strong>
                <span>Kad se oba vlasnika zainteresuju, otvarate razgovor.</span>
              </figcaption>
            </figure>
            <p className={styles.tilesNote}>Ilustrativni prikaz</p>
          </div>
        </div>
      </section>

      {/* Listings: one row, aligned to the container, scrolling past the right edge only. */}
      <section id="popularne-zamene" className={`${styles.section} ${styles.listings}`} aria-labelledby="listings-title">
        <div className={`app-container ${styles.listingsHead}`}>
          <div>
            <h2 id="listings-title">Aktuelni oglasi</h2>
            <p className={styles.lead}>Prijavi se i dodaj svoj auto da za svaki oglas vidiš doplatu.</p>
          </div>
          <Link href="/search" className={styles.textLink}>Pogledaj sve oglase</Link>
        </div>
        {!listingsReady && showcase.length === 0 ? (
          <p className={`app-container ${styles.loading}`} role="status">Oglasi se učitavaju…</p>
        ) : showcase.length ? (
          <div className={styles.rail} aria-label="Aktuelni oglasi">
            {showcase.map(car => (
              <div key={car.id} className={styles.railItem}>
                <MarketplaceV13Card car={car} minimalHome />
              </div>
            ))}
          </div>
        ) : (
          <p className={`app-container ${styles.loading}`}>Još nema oglasa. Budi prvi i dodaj svoj auto.</p>
        )}
      </section>

      {/* Closing: the one dark moment on the page, inside the container like every other block. */}
      <section id="smart-match" className={styles.section} aria-labelledby="closing-title">
        <div className="app-container">
          <div className={styles.closing}>
            <img className={styles.closingImage} src="/images/landing/drive-cta.webp" alt="" loading="lazy" width={1942} height={809} />
            <div className={styles.closingCopy}>
              <h2 id="closing-title">Dodaj svoj auto i vidi koje zamene te čekaju.</h2>
              <p>Oglas praviš za par minuta. Doplatu za svaki auto vidiš odmah, a dogovor je između vas.</p>
              <div className={styles.actions}>
                <button type="button" className={styles.primary} onClick={onAddCar}>Dodaj svoj auto</button>
                <Link href="/search" className={styles.secondaryDark}>Pogledaj oglase</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <DesktopFooter showOnMobile />
    </div>
  );
}
