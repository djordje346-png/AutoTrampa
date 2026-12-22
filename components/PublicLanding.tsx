'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Loader2, MapPin, Search, ShieldCheck, FileCheck, Handshake } from 'lucide-react';
import type { BodyType, Car } from '@/types';
import { useSearchPrefs, type SearchFilters } from '@/hooks/use-search-prefs';
import { DesktopFooter } from '@/components/DesktopFooter';
import PublicHeader from '@/components/PublicHeader';
import { cardCity } from '@/components/MarketplaceV13Card';
import { formatEuro, formatKm } from '@/lib/cars';
import { BRAND_NAMES, CAR_BRANDS, brandLabel, modelLabel } from '@/lib/car-brands';
import { guestCarStore } from '@/lib/guest-car';
import { getTradeLabel } from '@/lib/trade';
import { usePersistentStore } from '@/lib/persistent-store';
import styles from './PublicLanding.module.css';

interface PublicLandingProps {
  cars: Car[];
  listingsReady: boolean;
  onAddCar: () => void;
  onSignIn: () => void;
  onRegister: () => void;
}


/** Cut-out photos (Unsplash and Pexels licences), all repainted the same teget. */
const BODY_TILES: { type: BodyType; label: string; image: string }[] = [
  { type: 'SUV', label: 'SUV', image: '/images/body/suv-navy.webp' },
  { type: 'Sedan', label: 'Limuzina', image: '/images/body/sedan-navy.webp' },
  { type: 'Caravan', label: 'Karavan', image: '/images/body/caravan-navy.webp' },
  { type: 'Hatchback', label: 'Hečbek', image: '/images/body/hatchback-navy.webp' },
  { type: 'Coupe', label: 'Kupe', image: '/images/body/coupe-navy.webp' },
  { type: 'MPV', label: 'Monovolumen', image: '/images/body/mpv-navy.webp' },
];

const TRADE_CLASS = { even: 'badgeEven', 'they-add': 'badgeGet', 'you-add': 'badgePay' } as const;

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

/** Serbian plural after a number: 1 zamenu, 2–4 zamene, 5+ zamena. */
function swapWord(n: number) {
  const last = n % 10;
  const teen = n % 100 >= 11 && n % 100 <= 14;
  if (last === 1 && !teen) return 'zamenu';
  return last >= 2 && last <= 4 && !teen ? 'zamene' : 'zamena';
}

/** The first question every visitor has, answered right on the landing page. */
function QuickFinder({ cars, ready }: { cars: Car[]; ready: boolean }) {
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
  const total = ready ? cars.filter(car => !car.status || car.status === 'active').length : 0;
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

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const value = Number(price);
    // Point at the first thing missing, and move focus there.
    if (!brand) { setError({ field: 'brand', text: 'Izaberi marku svog auta.' }); return brandRef.current?.focus(); }
    if (!model) { setError({ field: 'model', text: 'Izaberi model.' }); return modelRef.current?.focus(); }
    setBusy(true);
    // No value typed: /zamena suggests one from similar listings.
    if (!price) {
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
            <option value="">{brand ? 'Izaberi model' : 'Prvo marka'}</option>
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
        <label className={styles.field}>
          <span>Vrednost <i className={styles.optional}>(otprilike)</i></span>
          <span className={styles.euro}>
            <input ref={priceRef} inputMode="numeric" autoComplete="off" value={price} placeholder="npr. 7500" aria-invalid={error?.field === 'price'} aria-describedby={error?.field === 'price' ? 'finder-error' : 'finder-note'} onChange={e => { setPrice(e.target.value.replace(/[^\d]/g, '')); setError(null); }} />
            <i aria-hidden="true">€</i>
          </span>
        </label>
        <button type="submit" className={`${styles.btn} ${styles.btnNavy} ${styles.finderBtn}`} disabled={busy} aria-busy={busy}>
          {busy ? <Loader2 size={18} strokeWidth={2.4} className={styles.spin} aria-hidden="true" /> : <Search size={18} strokeWidth={2.4} aria-hidden="true" />}
          {busy ? 'Tražim zamene…' : total ? `Prikaži ${total} ${swapWord(total)}` : 'Prikaži zamene'}
        </button>
      </div>
      {error
        ? <p id="finder-error" role="alert" className={styles.finderError}>{error.text}</p>
        : live
        ? <p id="finder-note" className={styles.finderLive} aria-live="polite">
            <span style={{ '--dot': 'hsl(var(--tone-info))' } as React.CSSProperties}><b>{live.similar}</b> slične vrednosti</span>
            <span style={{ '--dot': 'hsl(var(--tone-positive))' } as React.CSSProperties}><b>{live.receive}</b> uz doplatu tebi</span>
            <span style={{ '--dot': 'hsl(var(--tone-negative))' } as React.CSSProperties}><b>{live.pay}</b> uz tvoju doplatu</span>
          </p>
        : <p id="finder-note" className={styles.finderNote}>Vrednost služi samo za poređenje i ne objavljuje se. Ako je ne znaš, ostavi prazno i predložićemo je.</p>}
    </form>
  );
}

function LandingCard({ car, mine }: { car: Car; mine: { price: number } | null }) {
  const trade = mine ? getTradeLabel(mine, car) : null;
  const name = `${brandLabel(car.brand)} ${modelLabel(car.model)}`;
  return (
    <Link href={`/car/${car.id}`} className={styles.card} aria-label={`Pogledaj oglas: ${name}, ${formatEuro(car.price)}${trade ? `, ${trade.label}` : ''}`}>
      <span className={styles.cardPhoto}>
        {car.image ? <img src={car.image} alt="" loading="lazy" /> : null}
      </span>
      <span className={styles.cardBody}>
        <b className={styles.cardName}>{name}</b>
        <span className={styles.cardMeta}>{[car.year || null, car.mileage ? formatKm(car.mileage) : null].filter(Boolean).join(' · ') || '\u00a0'}</span>
        <span className={styles.cardCity}><MapPin size={12} aria-hidden="true" /><span>{cardCity(car.city) ?? 'Srbija'}</span></span>
        <span className={styles.cardFoot}>
          <b className={styles.cardPrice}>{formatEuro(car.price)}</b>
          {trade && <span className={`${styles.badge} ${styles[TRADE_CLASS[trade.tone]]}`}>{trade.label}</span>}
        </span>
      </span>
    </Link>
  );
}

export default function PublicLanding({ cars, listingsReady, onAddCar, onSignIn, onRegister }: PublicLandingProps) {
  const router = useRouter();
  const [guestCar] = usePersistentStore(guestCarStore);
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
              <h1 id="landing-title">Zameni auto za auto</h1>
              <p className={styles.heroSub}>Uz doplatu ili bez. Upiši svoj auto.</p>
            </div>
            <QuickFinder cars={cars} ready={listingsReady} />
          </div>
        </section>

        <nav className="app-container" aria-label="Pretraži po tipu vozila">
          <div className={styles.bodies}>
            {BODY_TILES.map(({ type, label, image }) => (
              <button key={type} type="button" className={styles.bodyTile} onClick={() => openSearch({ bodyType: type })}>
                <img src={image} alt="" width={560} height={250} />
                {label}
              </button>
            ))}
          </div>
        </nav>

        <section id="popularne-zamene" className={`${styles.section} ${styles.afterHero}`} aria-labelledby="listings-title">
          <div className="app-container">
            <div className={styles.head}>
              <h2 id="listings-title" className={styles.h2}>Najnovije zamene</h2>
              <Link href="/search" className={styles.link}>Svi oglasi</Link>
            </div>
            {!listingsReady && showcase.length === 0 ? (
              <p className={styles.muted} role="status">Oglasi se učitavaju…</p>
            ) : showcase.length ? (
              <div className={styles.grid}>
                {showcase.map(car => <LandingCard key={car.id} car={car} mine={guestCar} />)}
              </div>
            ) : (
              <p className={styles.muted}>Još nema oglasa. Budi prvi i dodaj svoj auto.</p>
            )}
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

        <section id="bezbedna-zamena" className={`${styles.section} ${styles.noTop}`} aria-labelledby="safety-title">
          <div className="app-container">
            <div className={styles.head}>
              <h2 id="safety-title" className={styles.h2}>Bezbedna zamena</h2>
              <Link href="/safety" className={styles.link}>Sve preporuke</Link>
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
