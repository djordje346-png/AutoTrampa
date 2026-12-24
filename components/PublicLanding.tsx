'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowDownLeft, ArrowRight, ChevronRight, FileCheck, Flame, Handshake, Heart, LayoutGrid, Loader2, Search, ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import type { BodyType, Car } from '@/types';
import { useAuth } from '@/hooks/use-auth';
import { useSearchPrefs, type SearchFilters } from '@/hooks/use-search-prefs';
import { DesktopFooter } from '@/components/DesktopFooter';
import PublicHeader from '@/components/PublicHeader';
import MarketplaceV13Card from '@/components/MarketplaceV13Card';
import { getTradeLabel } from '@/lib/trade';
import { usePersistentStore } from '@/lib/persistent-store';
import { formatEuro } from '@/lib/cars';
import { BRAND_NAMES, CAR_BRANDS, brandLabel, modelLabel } from '@/lib/car-brands';
import { guestCarStore } from '@/lib/guest-car';
import { SEO_BRANDS } from '@/lib/seo';
import styles from './PublicLanding.module.css';

interface PublicLandingProps {
  cars: Car[];
  listingsReady: boolean;
  onAddCar: () => void;
  onSignIn: () => void;
  onRegister: () => void;
}


/** Cut-out photos (Unsplash and Pexels licences), all light cars from the front three-quarter. */
const BODY_TILES: { type: BodyType; label: string; image: string }[] = [
  { type: 'SUV', label: 'SUV', image: '/images/body/suv.webp' },
  { type: 'Sedan', label: 'Limuzina', image: '/images/body/sedan.webp' },
  { type: 'Caravan', label: 'Karavan', image: '/images/body/caravan.webp' },
  { type: 'Hatchback', label: 'Hečbek', image: '/images/body/hatchback.webp' },
  { type: 'Coupe', label: 'Kupe', image: '/images/body/coupe.webp' },
  { type: 'MPV', label: 'Monovolumen', image: '/images/body/mpv.webp' },
];

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: CURRENT_YEAR - 1989 }, (_, i) => CURRENT_YEAR - i);

const STEPS = [
  { title: 'Vidi šta možeš da dobiješ', text: 'Marka, model i otprilike koliko vredi. Odmah vidiš šta možeš da dobiješ i kolika je doplata.' },
  { title: 'Dodaj svoj auto', text: 'Fotografije i podaci za par minuta, besplatno. Tada možeš da šalješ ponude, a i drugi mogu tebi da ponude zamenu.' },
  { title: 'Dogovori zamenu', text: 'Pošalji ponudu sa svojim predlogom doplate, dopisuj se sa vlasnikom i nađite se uživo.' },
];

/** Short version of /safety, in its own words. */
const SAFETY_TIPS = [
  { Icon: ShieldCheck, title: 'Proveri vlasništvo', text: 'Uporedi podatke sa saobraćajnom dozvolom i proveri broj šasije (VIN).' },
  { Icon: FileCheck, title: 'Pregledaj auto uživo', text: 'Probna vožnja i, ako možeš, nezavisni pregled kod majstora pre dogovora.' },
  { Icon: Handshake, title: 'Dogovor na papiru', text: 'Tačan iznos doplate i pisani dokument o zameni pre predaje ključeva.' },
];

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
              <span className={styles.phoneLike}>SVIĐA MI SE</span>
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

/** The first question every visitor has, answered right on the landing page. */
// Eleven brands and "Sve marke" fill the grid evenly: 3 across on a phone, 6 on a desktop.
const BRAND_TILES = SEO_BRANDS.filter(brand => brand.slug !== 'toyota' && brand.slug !== 'mazda').slice(0, 11);

// Files in public/brands come from Simple Icons; the marks belong to their makers. A brand
// without a file shows its name alone.
const BRAND_LOGOS = new Set(['volkswagen', 'audi', 'bmw', 'opel', 'skoda', 'peugeot', 'renault', 'ford', 'fiat', 'citroen']);

function QuickFinder({ cars, ready, onPrice }: { cars: Car[]; ready: boolean; onPrice: (price: number) => void }) {
  const router = useRouter();
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [price, setPrice] = useState('');
  const [error, setError] = useState<{ field: 'brand' | 'model' | 'price'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const models = brand ? CAR_BRANDS[brand] ?? [] : [];
  const brandRef = useRef<HTMLSelectElement>(null);
  // Same split as /zamena, so the numbers here are the ones they will see there.
  const live = useMemo(() => {
    const value = Number(price);
    if (!ready || !value || value < 300) return null;
    const band = Math.max(1000, Math.round(value * 0.1));
    const counts = { similar: 0, receive: 0, pay: 0 };
    for (const car of cars) {
      if (car.status && car.status !== 'active') continue;
      const diff = car.price - value;
      if (Math.abs(diff) <= band) counts.similar += 1;
      else if (diff < 0) counts.receive += 1;
      else counts.pay += 1;
    }
    return counts;
  }, [cars, ready, price]);
  const modelRef = useRef<HTMLSelectElement>(null);
  useEffect(() => { onPrice(Number(price) >= 300 ? Number(price) : 0); }, [price, onPrice]);
  const priceRef = useRef<HTMLInputElement>(null);

  // A car they described before is still there when they come back.
  useEffect(() => {
    guestCarStore.hydrate();
    const saved = guestCarStore.get();
    if (!saved) return;
    setBrand(saved.brand);
    setModel(saved.model);
    setYear(saved.year ? String(saved.year) : '');
    setPrice(String(saved.price));
  }, []);

  const filled = Boolean(brand || year || price);
  function clear() {
    setBrand(''); setModel(''); setYear(''); setPrice(''); setError(null);
    guestCarStore.set(null);
    brandRef.current?.focus();
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const value = Number(price);
    // Point at the first thing missing, and move focus there.
    if (!brand) { setError({ field: 'brand', text: 'Izaberi marku svog auta.' }); return brandRef.current?.focus(); }
    if (!model) { setError({ field: 'model', text: 'Izaberi model.' }); return modelRef.current?.focus(); }
    setBusy(true);
    // No value typed: /zamena suggests one from similar listings.
    if (!price) {
      // A different car without a value: the one saved earlier must not come back.
      guestCarStore.set(null);
      const q = new URLSearchParams({ marka: brand, model, god: year, nepoznata: '1' });
      router.push(`/zamena?${q.toString()}`);
      return;
    }
    if (!value || value < 300) { setBusy(false); setError({ field: 'price', text: 'Upiši koliko otprilike vredi, u evrima, ili ostavi prazno.' }); return priceRef.current?.focus(); }
    guestCarStore.set({ brand, model, year: Number(year) || null, price: value });
    router.push('/zamena');
  }

  return (
    <form className={styles.finder} onSubmit={submit} noValidate aria-labelledby="finder-title">
      <p id="finder-title" className={styles.finderTitle}>Tvoj auto</p>
      <div className={styles.finderGrid}>
        <label className={styles.field}>
          <span>Marka</span>
          <select ref={brandRef} value={brand} aria-invalid={error?.field === 'brand'} aria-describedby={error?.field === 'brand' ? 'finder-error' : undefined} onChange={e => { setBrand(e.target.value); setModel(''); setError(null); }}>
            <option value="">Izaberi marku</option>
            {BRAND_NAMES.map(b => <option key={b} value={b}>{brandLabel(b)}</option>)}
          </select>
        </label>
        <label className={styles.field}>
          <span>Model</span>
          <select ref={modelRef} value={model} aria-invalid={error?.field === 'model'} aria-describedby={error?.field === 'model' ? 'finder-error' : undefined} onChange={e => { setModel(e.target.value); setError(null); }} disabled={!brand}>
            <option value="">{brand ? 'Izaberi' : 'Prvo marka'}</option>
            {models.map(m => <option key={m} value={m}>{modelLabel(m)}</option>)}
          </select>
        </label>
        <label className={styles.field}>
          <span>Godište <i className={styles.optional}>(opciono)</i></span>
          <select value={year} onChange={e => setYear(e.target.value)}>
            <option value="">Izaberi</option>
            {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </label>
        <div className={styles.priceCell}>
          <label className={styles.field}>
            <span>Vrednost <i className={styles.optional}>(otprilike)</i></span>
            <span className={styles.euro}>
              <input ref={priceRef} inputMode="numeric" autoComplete="off" value={price} placeholder="npr. 7500" aria-invalid={error?.field === 'price'} aria-describedby={error?.field === 'price' ? 'finder-error' : 'finder-note'} onChange={e => { setPrice(e.target.value.replace(/[^\d]/g, '')); setError(null); }} />
              <i aria-hidden="true">€</i>
            </span>
          </label>
          {filled && <button type="button" className={styles.finderClear} onClick={clear}><X size={15} strokeWidth={2.4} aria-hidden="true" />Poništi unos</button>}
        </div>
        <button type="submit" className={`${styles.btn} ${styles.btnOrange} ${styles.finderBtn} ${filled ? styles.withClear : ''}`} disabled={busy} aria-busy={busy}>
          {busy ? <Loader2 size={18} strokeWidth={2.4} className={styles.spin} aria-hidden="true" /> : <Search size={18} strokeWidth={2.4} aria-hidden="true" />}
          {busy ? 'Tražim zamene…' : 'Pokaži zamene'}
        </button>
      </div>
      {error
        ? <p id="finder-error" role="alert" className={styles.finderError}>{error.text}</p>
        : live
        ? <p id="finder-note" className={styles.finderLive} aria-live="polite">
            <span style={{ '--dot': 'hsl(var(--tone-info))' } as React.CSSProperties}><b>{live.similar}</b> slično</span>
            <span style={{ '--dot': 'hsl(var(--tone-positive))' } as React.CSSProperties}><b>{live.receive}</b> doplata tebi</span>
            <span style={{ '--dot': 'hsl(var(--tone-negative))' } as React.CSSProperties}><b>{live.pay}</b> doplaćuješ</span>
          </p>
        : <p id="finder-note" className={styles.finderNote}>Vrednost služi samo za poređenje i ne objavljuje se. Ako je ne znaš, ostavi prazno i predložićemo je.</p>}
    </form>
  );
}

export default function PublicLanding({ cars, listingsReady, onAddCar, onSignIn, onRegister }: PublicLandingProps) {
  const router = useRouter();
  const { requireAuth } = useAuth();
  const [guestCar] = usePersistentStore(guestCarStore);
  // The badges answer while the value is being typed, not only after a search.
  const [typedPrice, setTypedPrice] = useState(0);
  const mine = typedPrice ? { price: typedPrice } : guestCar;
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
    // First impressions: real listings with a photo, then the rest.
    const real = cars.filter(car => Boolean(car.ownerId));
    const withPhoto = real.filter(car => Boolean(car.image));
    const demo = cars.filter(car => !car.ownerId);
    return [...withPhoto, ...real.filter(car => !car.image), ...demo].slice(0, 8);
  }, [cars]);

  /** Swipe lives in the signed-in feed, so a visitor signs in on the way there. */
  function trySwipe() {
    if (requireAuth('Prijavi se da isprobaš svajp', () => router.push('/?view=swipe'), '/?view=swipe')) router.push('/?view=swipe');
  }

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

        <section ref={heroRef} className={styles.hero} aria-labelledby="landing-title">
          <div className={`app-container ${styles.heroInner}`}>
            <div className={styles.heroText}>
              <h1 id="landing-title">Zameni svoj auto, <span>uz doplatu ili bez.</span></h1>
              <p className={styles.heroSub}>Upiši svoj auto i odmah vidi koje automobile možeš da dobiješ u zamenu.</p>
            </div>
            <QuickFinder cars={cars} ready={listingsReady} onPrice={setTypedPrice} />
          </div>
        </section>

        <section id="popularne-zamene" className={`${styles.section} ${styles.afterHero}`} aria-labelledby="listings-title">
          <div className="app-container">
            <h2 id="listings-title" className={styles.h2}>Tvoj sledeći auto možda već čeka na tebe.</h2>
            <p className={styles.sub}>Najnoviji oglasi za zamenu</p>
            {!listingsReady && showcase.length === 0 ? (
              <p className={styles.muted} role="status">Oglasi se učitavaju…</p>
            ) : showcase.length ? (
              <div className={styles.grid}>
                {showcase.map(car => <MarketplaceV13Card key={car.id} car={car} trade={mine ? getTradeLabel(mine, car) : null} />)}
              </div>
            ) : (
              <p className={styles.muted}>Još nema oglasa. Budi prvi i dodaj svoj auto.</p>
            )}
            <Link href="/search" className={`${styles.btn} ${styles.more}`}>
              Pogledaj sve oglase<ArrowRight size={18} strokeWidth={2.4} aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* For people who would rather browse than type: one glance, one tap. */}
        <section className={`${styles.section} ${styles.noTop}`} aria-labelledby="bodies-title">
          <div className="app-container">
            <h2 id="bodies-title" className={styles.h3}>Pretraži po tipu vozila</h2>
            <div className={styles.bodies}>
              {BODY_TILES.map(({ type, label, image }) => (
                <button key={type} type="button" className={styles.bodyTile} onClick={() => openSearch({ bodyType: type })}>
                  <img src={image} alt="" width={560} height={250} loading="lazy" />
                  {label}
                </button>
              ))}
              <Link href="/search" className={`${styles.bodyTile} ${styles.bodyAll}`}>
                <span className={styles.bodyAllIcon} aria-hidden="true"><LayoutGrid size={22} strokeWidth={2} /></span>
                Svi oglasi
              </Link>
            </div>

            <h2 id="brands-title" className={`${styles.h3} ${styles.brandsTitle}`}>Pretraži po marki</h2>
            <ul className={styles.brands} aria-labelledby="brands-title">
              {BRAND_TILES.map(brand => (
                <li key={brand.slug}><Link href={`/zamena-auta/${brand.slug}`} className={styles.brandTile}>
                  {BRAND_LOGOS.has(brand.slug) && <img src={`/brands/${brand.slug}.svg`} alt="" width={28} height={28} loading="lazy" />}
                  {brand.name}
                </Link></li>
              ))}
              <li><Link href="/zamena-auta" className={`${styles.brandTile} ${styles.brandAll}`}>Sve marke<ArrowRight size={15} strokeWidth={2.4} aria-hidden="true" /></Link></li>
            </ul>
          </div>
        </section>

        <section id="kako-funkcionise" className={`${styles.section} ${styles.noTop}`} aria-labelledby="how-title">
          <div className="app-container">
            <h2 id="how-title" className={styles.h2}>Manje pregovaranja. Više vožnje.</h2>
            <p className={styles.sub}>Kako funkcioniše zamena, u tri koraka</p>
            <ol className={styles.steps}>
              {STEPS.map(step => (
                <li key={step.title}>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </li>
              ))}
            </ol>
            <div className={styles.valueBand}>
              <div>
                <h3>Tvoj auto ima vrednost. Iskoristi je pametno.</h3>
                <p>Dodaj ga besplatno i vlasnici će moći da ti ponude zamenu.</p>
              </div>
              <button type="button" className={`${styles.btn} ${styles.btnOrange}`} onClick={onAddCar}>Dodaj svoj auto<ArrowRight size={18} strokeWidth={2.4} aria-hidden="true" /></button>
            </div>
          </div>
        </section>

        <section id="bezbedna-zamena" className={`${styles.section} ${styles.noTop}`} aria-labelledby="safety-title">
          <div className="app-container">
            <div className={styles.head}>
              <h2 id="safety-title" className={styles.h2}>Bezbedna zamena</h2>
            </div>
            <ul className={styles.safety}>
              {SAFETY_TIPS.map(({ Icon, title, text }) => (
                <li key={title}>
                  <span className={styles.safetyIcon} aria-hidden="true"><Icon size={20} strokeWidth={2} /></span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </li>
              ))}
            </ul>
            <Link href="/safety" className={`${styles.btn} ${styles.more}`}>
              Sve preporuke<ArrowRight size={18} strokeWidth={2.4} aria-hidden="true" />
            </Link>
          </div>
        </section>

        <section id="smart-match" ref={ctaRef} className={styles.cta} aria-labelledby="cta-title">
          <div className={`app-container ${styles.ctaInner}`}>
            <div>
              <h2 id="cta-title">Isprobaj svajp režim</h2>
              <p>Listaj automobile jedan po jedan i označi one koji ti se sviđaju. Kad se i vlasniku svidi tvoj auto, imate poklapanje i možete da dogovorite zamenu.</p>
              <div className={styles.ctaActions}>
                <button type="button" className={`${styles.btn} ${styles.btnNavy}`} onClick={trySwipe}>
                  <Flame size={18} strokeWidth={2.4} aria-hidden="true" />Isprobaj svajp<ArrowRight size={18} strokeWidth={2.4} aria-hidden="true" />
                </button>
                <button type="button" className={`${styles.btn} ${styles.ctaSecond}`} onClick={onAddCar}>Dodaj svoj auto</button>
              </div>
            </div>
            <SwipePhone />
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
