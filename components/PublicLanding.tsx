'use client';

import Link from 'next/link';
import { ArrowLeftRight, ArrowRight, CheckCircle2, Heart, Search, Sparkles, Wallet, RefreshCw, X } from 'lucide-react';
import { formatEuro, formatYear } from '@/lib/cars';
import type { Car } from '@/types';
import { DesktopFooter } from '@/components/DesktopFooter';
import PublicHeader from '@/components/PublicHeader';
import styles from './PublicLanding.module.css';

interface PublicLandingProps {
  cars: Car[];
  listingsReady: boolean;
  onAddCar: () => void;
  onSignIn: () => void;
  onRegister: () => void;
}

const STEPS = [
  { number: '01', title: 'Predstavi svoj auto', description: 'Dodaj fotografije i osnovne podatke o svom vozilu.' },
  { number: '02', title: 'Pronađi vozilo', description: 'Pregledaj automobile kroz Swipe i pametno sortirane oglase.' },
  { number: '03', title: 'Ponudi zamenu', description: 'Pošalji ponudu za zamenu, a kada se dopadnete jedno drugom — povežite se.' },
] as const;

export default function PublicLanding({ cars, listingsReady, onAddCar, onSignIn, onRegister }: PublicLandingProps) {
  // Real and clearly labelled demo listings share the public showcase.
  const realCars = cars.filter(car => Boolean(car.ownerId));
  const demoCars = cars.filter(car => !car.ownerId);
  /**
   * Illustrations use fixed, curated photos and tell one story (your Volvo
   * finds a Seat Leon). They used to take the newest listings, so any user's
   * photo, a wheel rim or a blurry test shot, became the face of the landing.
   */
  // Same photographer style and angle (front three-quarter, daylight), so the
  // pair reads as one set. Prices are illustrative, chosen to show a doplata.
  const illustration = {
    own: { image: '/images/demo/skoda-superb.webp', name: 'Škoda Superb', year: '2019' },
    other: { image: '/images/demo/mazda-6.webp', name: 'Mazda 6' },
    doplata: 'Dobijaš 2.500 €',
  };
  const publicCars = [...realCars.slice(0, 3), ...demoCars.filter(car => car.id.startsWith('demo-dodatni-')).slice(0, 3), ...demoCars.filter(car => !car.id.startsWith('demo-dodatni-')).slice(0, 3)];

  return (
    <div className={styles.landing}>
      <PublicHeader landing onAddCar={onAddCar} onSignIn={onSignIn} onRegister={onRegister} />
      <section className={styles.heroNew} aria-labelledby="landing-title">
        <div className={`app-container ${styles.heroNewInner} ${styles.heroSplit}`}>
          <div className={styles.heroNewCopy}>
            <p className={styles.heroNewEyebrow}>Platforma za zamenu automobila</p>
            <h1 id="landing-title">Tvoj sledeći auto<span>možda već čeka na tebe.</span></h1>
            <p>Ponudi svoj auto u zamenu, vidi doplatu za svaki oglas i dogovori se direktno sa vlasnikom.</p>
            <div className={styles.heroNewActions}>
              <button type="button" onClick={onAddCar} className={styles.primary}>Dodaj svoj auto <ArrowRight size={17} aria-hidden="true" /></button>
              <Link href="/search" className={styles.secondary}><Search size={17} aria-hidden="true" /> Pogledaj oglase</Link>
            </div>
            <ul className={styles.heroTrust} aria-label="Prednosti">
              <li><CheckCircle2 size={14} aria-hidden="true" />Besplatno</li>
              <li><CheckCircle2 size={14} aria-hidden="true" />Bez provizije</li>
              <li><CheckCircle2 size={14} aria-hidden="true" />Direktan dogovor</li>
            </ul>
          </div>
          {/* The swap photo shown at full strength, with the doplata between the two cars:
              the whole idea of AutoTrampa in one glance. */}
          <figure className={styles.heroPhoto}>
            <img src="/images/landing/hero-swap-mobile.webp" alt="Crni Ford Focus i beli Volkswagen Golf jedan naspram drugog" width={1144} height={887} fetchPriority="high" />
            <figcaption className={styles.heroSwapChip}>
              <span className={styles.heroSwapCars}>Ford Focus <ArrowLeftRight size={13} aria-hidden="true" /> VW Golf</span>
              <strong>Dobijaš 1.500 €</strong>
            </figcaption>
          </figure>
        </div>
      </section>

      <section id="kako-funkcionise" className={styles.howNew} aria-labelledby="how-title">
        <div className="app-container">
          <div className={styles.howNewHead}>
            <p className={styles.howEyebrow}>Kako funkcioniše</p>
            <h2 id="how-title">Manje pregovaranja. Više vožnje.</h2>
            <p>AutoTrampa povezuje vlasnike koji žele da naprave pametnu promenu. Ti biraš kada i sa kim razgovaraš.</p>
          </div>
          <ol className={styles.howNewGrid}>
            {STEPS.map(({ number, title, description }, index) => (
              <li className={styles.howNewStep} key={number}>
                <div className={styles.howNewNumber}>KORAK {number}</div>
                <h3>{title}</h3>
                <p>{description}</p>
                <div className={styles.howNewVisual} aria-hidden="true">
                  {index === 0 ? (
                    <div className={styles.stepMockupAdd}>
                      <div className={styles.stepMockupTop}><span className={styles.stepMockupDot} /> Dodaj vozilo <span className={styles.stepMockupCount}>Korak 1/3</span></div>
                      <div className={styles.stepUploadLayout}>
                        <div className={styles.stepUploadImage}>
                          <img src={illustration.own.image} alt="" loading="lazy" />
                          <span className={styles.stepUploadBadge}><CheckCircle2 size={10}/> 6 fotografija</span>
                        </div>
                        <div className={styles.stepFormFields}>
                          <span>Marka i model</span><strong>{illustration.own.name}</strong>
                          <span>Godište</span><strong>{illustration.own.year} <span>⌄</span></strong>
                          <span className={styles.stepFormAction}>Nastavi <ArrowRight size={11}/></span>
                        </div>
                      </div>
                    </div>
                  ) : index === 1 ? (
                    <div className={styles.stepMockupSwipe}>
                      <div className={styles.stepSwipeCard}>
                        <div className={styles.stepSwipePicture} style={{ position: 'relative' }}>
                          <img src={illustration.other.image} alt="" loading="lazy" />
                          {/* The point of AutoTrampa: the doplata is on the card before anything else. */}
                          <span className="absolute left-1.5 top-1.5 rounded-full bg-emerald-600/90 px-2 py-0.5 text-[8px] font-bold text-white">{illustration.doplata}</span>
                        </div>
                        <div className={styles.stepSwipeCaption}><strong>{illustration.other.name}</strong><span>Swipe režim</span></div>
                        <div className={styles.stepSwipeButtons}><span><X size={14}/></span><span><Heart size={14}/></span></div>
                      </div>
                      <span className={styles.stepSwipeMini}><ArrowLeftRight size={15}/></span>
                    </div>
                  ) : (
                    <div className={styles.stepMockupMatch}>
                      <div className={styles.stepMatchImages}>
                        <div><img src={illustration.own.image} alt="" loading="lazy" /></div>
                        <span><ArrowLeftRight size={16}/></span>
                        <div><img src={illustration.other.image} alt="" loading="lazy" /></div>
                      </div>
                      <div className={styles.stepMatchPanel}>
                        <strong>Nova ponuda za zamenu</strong>
                        <span>{illustration.own.name} ↔ {illustration.other.name} · {illustration.doplata}</span>
                        <span className={styles.stepMatchAction}><CheckCircle2 size={12}/> Pogledaj ponudu</span>
                      </div>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="popularne-zamene" className={styles.activity} aria-labelledby="listings-title">
        <div className="app-container">
          <div className={styles.activityHeading}>
            <p className={styles.howEyebrow}>Aktuelni oglasi</p>
            <h2 id="listings-title">Pogledaj šta se nudi za zamenu.</h2>
            <p>Istraži automobile drugih vlasnika i pronađi svoj sledeći auto.</p>
          </div>
        </div>
        {!listingsReady && publicCars.length === 0 ? (
          <div className={`app-container ${styles.activityLoading}`} role="status" aria-label="Učitavanje oglasa">Oglasi se učitavaju…</div>
        ) : publicCars.length ? (
          <div className={styles.activityViewport} aria-label="Izdvojeni oglasi u dva reda">
            {[publicCars.filter((_, i) => i % 2 === 0), publicCars.filter((_, i) => i % 2 === 1)].map((row, i) => (
              <div key={i} className={`${styles.activityRow} ${i === 1 ? styles.activityRowShifted : ''}`}>
                {row.map((car) => (
                  <Link key={car.id} href={`/car/${car.id}`} className={styles.activityCard} aria-label={`Pogledaj oglas ${car.brand} ${car.model}`}>
                    <span className={styles.activityPhoto}><img src={car.image} alt="" loading="lazy" /></span>
                    <span className={styles.activityDetails}>
                      <strong>{car.brand} {car.model}</strong>
                      <span>{formatYear(car.year)} · {car.city}</span>
                      <b>{formatEuro(car.price)}</b>
                      {!car.ownerId && <small>Demo oglas</small>}
                    </span>
                  </Link>
                ))}
              </div>
            ))}
          </div>
        ) : (
          <div className={`app-container ${styles.activityLoading}`}>Novi oglasi uskoro stižu.</div>
        )}
        <div className={`app-container ${styles.activityFooter}`}>
          <p><strong>Pronađi svoju trampu.</strong> Pogledaj ponudu i pronađi vozilo za zamenu.</p>
          <Link className={styles.activityCta} href="/search">Pogledaj sve oglase <ArrowRight size={17} aria-hidden="true" /></Link>
        </div>
      </section>

      <section id="zasto-autotrampa" className={styles.why} aria-labelledby="why-title">
        <div className={`app-container ${styles.whyInner}`}>
          <div className={styles.whyIntro}>
            <p className={styles.howEyebrow}>Zašto AutoTrampa?</p>
            <h2 id="why-title">Tvoj auto ima vrednost.<br /><span>Iskoristi je pametno.</span></h2>
            <p>Nema potrebe da prvo prodaš svoj automobil da bi pronašao sledeći. Iskoristi vrednost vozila koje već imaš i ponudi ga u zamenu — uz doplatu ili bez nje.</p>
            <Link href="/search" className={styles.whyLink}>Istraži vozila <ArrowRight size={17} aria-hidden="true" /></Link>
          </div>
          <div className={styles.whyFeatures}>
            <article className={styles.whyFeature}>
              <div className={styles.whyIcon}><RefreshCw size={22} strokeWidth={1.8} aria-hidden="true" /></div>
              <div><h3>Zamena bez prethodne prodaje</h3><p>Ponudi automobil koji već voziš i pronađi vozilo koje želiš.</p></div>
            </article>
            <article className={styles.whyFeature}>
              <div className={styles.whyIcon}><Wallet size={22} strokeWidth={1.8} aria-hidden="true" /></div>
              <div><h3>Uz doplatu ili bez nje</h3><p>Uporedi vrednosti vozila i dogovori doplatu koja odgovara obema stranama.</p></div>
            </article>
            <article className={styles.whyFeature}>
              <div className={styles.whyIcon}><Sparkles size={22} strokeWidth={1.8} aria-hidden="true" /></div>
              <div><h3>Swipe, Match i pametno sortiranje</h3><p>Listaj automobile u Swipe režimu, pronađi Match i lakše otkrij oglase koji ti odgovaraju.</p></div>
            </article>
          </div>
        </div>
      </section>

      <section id="swipe-match" className={styles.swipeFeature} aria-labelledby="swipe-title">
        <div className="app-container">
          <div className={styles.swipeFeaturePanel}>
            <div className={styles.swipeFeatureCopy}>
              <p className={styles.swipeFeatureEyebrow}>AUTOTRAMPA SWIPE &amp; MATCH</p>
              <h2 id="swipe-title">Prevuci. Sačuvaj.<span>Pronađi Match.</span></h2>
              <p className={styles.swipeFeatureIntro}>Istražuj automobile jedan po jedan. Kada postoji obostrano interesovanje, otvori razgovor i dogovorite moguću zamenu.</p>
              <ul className={styles.swipeFeatureBullets}>
                <li><CheckCircle2 size={18} aria-hidden="true" /> Brzo pregledanje automobila</li>
                <li><CheckCircle2 size={18} aria-hidden="true" /> Match uz obostrano interesovanje</li>
                <li><CheckCircle2 size={18} aria-hidden="true" /> Lakše otkrivanje vozila za tebe</li>
              </ul>
              <button type="button" onClick={onSignIn} className={styles.swipeFeatureAction}>Isprobaj Swipe <ArrowRight size={17} aria-hidden="true" /></button>
            </div>
            <div className={styles.swipeFeatureVisual} aria-label="Ilustracija Swipe i Match funkcionalnosti sa dva automobila">
              <div className={`${styles.swipeFeatureCar} ${styles.swipeFeatureCarOwn}`}>
                <div className={styles.swipeFeatureCarPhoto}>
                  <img src={illustration.own.image} alt="" loading="lazy" />
                </div>
                <span>Tvoj auto</span>
              </div>
              <div className={`${styles.swipeFeatureCar} ${styles.swipeFeatureCarOther}`}>
                <div className={styles.swipeFeatureCarPhoto}>
                  <img src={illustration.other.image} alt="" loading="lazy" />
                </div>
                <span>Auto za zamenu</span>
              </div>
              <div className={styles.swipeFeatureMatch}>
                <span className={styles.swipeFeatureMatchIcon}><Heart size={23} fill="currentColor" aria-hidden="true" /></span>
                <span><strong>Imate Match!</strong><small>Obostrano interesovanje za zamenu.</small></span>
              </div>
              <p className={styles.swipeFeatureNote}>Ilustrativni prikaz funkcionalnosti</p>
            </div>
          </div>
        </div>
      </section>

      <section id="smart-match" className={styles.closing} aria-labelledby="closing-title">
        <img className={styles.closingImage} src="/images/landing/drive-cta.webp" alt="" loading="lazy" width={1942} height={809} />
        <div className={`app-container ${styles.closingInner}`}>
          <p className={styles.eyebrow}>Spreman za sledeći automobil?</p>
          <h2 id="closing-title">Spreman za promenu?<br />Pronađi svoju trampu.</h2>
          <p className={styles.closingDescription}>Dodaj svoje vozilo, pronađi automobil koji ti se dopada i predloži zamenu. Dalji dogovor je između vas.</p>
          <div className={styles.actions}>
            <button type="button" className={styles.primary} onClick={onAddCar}>Dodaj svoj auto <ArrowRight size={18} aria-hidden="true" /></button>
            <Link href="/search" className={`${styles.secondary} ${styles.secondaryDark}`}><Search size={18} aria-hidden="true" /> Pogledaj oglase</Link>
          </div>
          <ul className={styles.closingBenefits} aria-label="Prednosti zamene">
            {['Besplatno pregledanje oglasa', 'Direktan dogovor', 'Zamena uz doplatu ili bez nje'].map((text) => <li key={text}><CheckCircle2 size={18} aria-hidden="true" />{text}</li>)}
          </ul>
        </div>
      </section>

      <DesktopFooter showOnMobile />
    </div>
  );
}
