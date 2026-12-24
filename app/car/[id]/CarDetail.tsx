'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ReportListingSheet } from '@/components/ReportListingSheet';
import { Flag, ThumbsUp, MessageCircle, ArrowLeftRight, Phone, MapPin, Gauge, Fuel, Settings2, Calendar, Zap, Share2, Check, Plus, Pencil, CarFront, ChevronLeft, ChevronRight, Maximize2, ImageOff, Info, Palette, Heart } from 'lucide-react';
import { carTitle, formatEuro, formatKm, formatYear } from '@/lib/cars';
import { getTradeLabel } from '@/lib/trade';
import { guestCarStore, isWhatIf } from '@/lib/guest-car';
import { usePersistentStore } from '@/lib/persistent-store';
import { bodyLabel, fuelLabel, transmissionLabel, vehicleConditionLabel } from '@/lib/labels';
import { displayValue } from '@/lib/car-row';
import { getCarImages, type Car, type MyGarageCar } from '@/types';
import { EQUIPMENT_CATEGORIES } from '@/lib/equipment';
import { garageErrorMessage, useGarage } from '@/hooks/use-garage';
import { useSaved } from '@/hooks/use-saved';
import { useMessages } from '@/hooks/use-messages';
import { useAuth } from '@/hooks/use-auth';
import { useContactPhone } from '@/hooks/use-contact-phone';
import { contactPhoneMessage } from '@/lib/contact-phone';
import { useSwipes } from '@/hooks/use-swipes';
import { useMatchLike } from '@/hooks/use-match-like';
import { ImageLightbox } from '@/components/ImageLightbox';
import { TradeOfferSheet } from '@/components/TradeOfferSheet';
import { toast } from 'sonner';
import CarForm from '@/components/CarForm';
import styles from './CarDetail.module.css';
import { brandLabel, modelLabel } from '@/lib/car-brands';
import OwnerWishes from '@/components/OwnerWishes';
import { OfferCount } from '@/components/OfferCount';
import { ShareListing } from '@/components/ShareListing';

/** Shared card chrome, so every block on the page has the same padding. */
const CARD = 'rounded-2xl border border-surface bg-card-surface p-5 shadow-sm dark:border-surface dark:bg-card-surface';
/** Action chip used for the secondary buttons (save, call). */
const CHIP = 'flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-surface bg-card-surface text-[15px] font-semibold text-app-secondary transition-colors hover:bg-hover-surface dark:border-surface';

function knownValue(value: string | null | undefined) {
  const text = displayValue(value);
  return /^(nije navedeno|nije navedena|nepoznato|unknown|n\/a)$/i.test(text) ? '' : text;
}

/**
 * The listing view. The listing itself is resolved on the server (see
 * `page.tsx`), so this component always receives a car and never has to show a
 * client-side "loading" or "not found" state.
 */
const GAP_NAME = { even: 'Ravna zamena', 'they-add': 'Doplata tebi', 'you-add': 'Tvoja doplata' } as const;
const GAP_SURFACE = { even: 'bg-tone-info-surface text-tone-info', 'they-add': 'bg-tone-positive-surface text-tone-positive', 'you-add': 'bg-tone-negative-surface text-tone-negative' } as const;
const TONE_TEXT = { even: 'text-tone-info', 'they-add': 'text-tone-positive', 'you-add': 'text-tone-negative' } as const;

export default function CarDetail({ car: listing }: { car: Car }) {
  const router = useRouter();
  const [editedListing, setEditedListing] = useState<MyGarageCar | null>(null);
  const [ownEditOpen, setOwnEditOpen] = useState(false);
  const car = editedListing ?? listing;
  const { cars: garageCars, selectedCar, updateCar, addCar, selectCar, limit, loadedFor, mounted: garageMounted } = useGarage();
  const { save, isSaved, toggleSave } = useSaved();
  const { isLoggedIn, userId, mounted: authReady, requireAuth } = useAuth();
  const { recordSwipe, likedCarIds } = useSwipes();
  const { likeCar, isLiking } = useMatchLike(recordSwipe, save);
  const isOwner = Boolean(authReady && userId && car.ownerId && car.ownerId === userId);
  const ownerContact = useContactPhone(isOwner ? null : { carId: car.id });
  const ownerGarageCar = isOwner ? garageCars.find((garageCar) => garageCar.id === car.id) ?? null : null;
  // The car to compare with: your own garage car, or the one you described on
  // "Šta mogu da dobijem" (kept in this browser only), so the gap does not
  // disappear on the page where you decide.
  const [guestCar] = usePersistentStore(guestCarStore);
  // Where the visitor came from decides the way back, and which car is compared.
  const [fromSwap, setFromSwap] = useState(false);
  const typedCar = guestCar && (!selectedCar || (fromSwap && isWhatIf())) ? guestCar : null;
  const compareCar = typedCar ?? selectedCar;
  const comparingGuest = Boolean(typedCar);
  const showTrade = authReady && !isOwner && compareCar !== null && (comparingGuest || isLoggedIn);
  const isDemo = !car.ownerId;
  useEffect(() => {
    try {
      // Set by /zamena when a result card is opened (client navigation leaves document.referrer empty).
      const marked = sessionStorage.getItem('autotrampa_back') === '/zamena';
      sessionStorage.removeItem('autotrampa_back');
      setFromSwap(marked || (Boolean(document.referrer) && new URL(document.referrer).pathname === '/zamena'));
    } catch { /* storage unavailable */ }
  }, []);
  // Every listing is in Serbia, and the stored country is the English "Serbia":
  // show it only if it is ever something else.
  const country = displayValue(car.country);
  const location = [displayValue(car.city), country && country !== 'Serbia' ? country : ''].filter(Boolean).join(', ');
  const { openListingConversation } = useMessages({ poll: false });
  const [openingChat, setOpeningChat] = useState(false);
  const chatBusy = useRef(false);
  const [offerOpen, setOfferOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  // What the visitor asked for on this listing. It waits here while they sign in
  // and add a car, so they never have to find the listing again.
  const [pending, setPending] = useState<'offer' | 'like' | null>(null);
  const garageLoaded = garageMounted && Boolean(userId) && loadedFor === userId;
  useEffect(() => {
    if (!pending || !garageLoaded || !selectedCar) return;
    setPending(null);
    if (isOwner) return;
    if (pending === 'offer') setOfferOpen(true);
    else void likeCar(car, selectedCar);
  }, [pending, garageLoaded, selectedCar, isOwner, likeCar, car]);

  function startAction(action: 'offer' | 'like', reason: string) {
    if (requireAuth(reason, () => setPending(action))) setPending(action);
  }

  async function handleAddCar(form: Parameters<typeof addCar>[0]) {
    const result = await addCar(form);
    if (!result.ok) {
      toast.error(garageErrorMessage(result.error, 'add', limit));
      return;
    }
    selectCar(result.id ?? form.id);
    toast.success('Vozilo dodato.');
  }
  // A traded car keeps its page (shared links still work) but takes no offers.
  const traded = car.status === 'traded';
  const [activeImage, setActiveImage] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [heartTapped, setHeartTapped] = useState(false);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const [failedImages, setFailedImages] = useState<Set<string>>(() => new Set());
  const [bottomNavHeight, setBottomNavHeight] = useState<number | null>(null);

  useEffect(() => {
    if (!authReady || !isLoggedIn || typeof ResizeObserver === 'undefined') return;
    const navigation = document.querySelector<HTMLElement>('[data-app-bottom-nav]');
    if (!navigation) return;
    const measure = () => setBottomNavHeight(navigation.getBoundingClientRect().height);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(navigation);
    return () => observer.disconnect();
  }, [authReady, isLoggedIn]);

  const currentCar = car;

  async function shareCar() {
    const title = `${carTitle(currentCar)} — ${formatEuro(currentCar.price)}`;
    const url = typeof window !== 'undefined' ? window.location.href : '';

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title, text: `${title} · ${currentCar.city}`, url });
        return;
      } catch {
        // user dismissed the share sheet — fall through to copying
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      toast.success('Link kopiran.');
    } catch {
      toast.error('Deljenje nije podržano na ovom uređaju.');
    }
  }

  // Only meaningful with a car of your own to compare against.
  const tl = compareCar && !isOwner ? getTradeLabel(compareCar, car) : null;
  const carImages = getCarImages(car).filter(Boolean);
  const imageIndex = Math.min(activeImage, Math.max(0, carImages.length - 1));
  const photo = carImages[imageIndex];
  const changeImage = (direction: number) => {
    if (carImages.length > 1) setActiveImage((imageIndex + direction + carImages.length) % carImages.length);
  };
  const condition = vehicleConditionLabel(car.condition);

  const specs = [
    { icon: Gauge, label: 'Kilometraža', value: car.mileage === null ? '' : formatKm(car.mileage) },
    { icon: Fuel, label: 'Gorivo', value: fuelLabel(car.specs.fuelType) },
    { icon: Settings2, label: 'Menjač', value: transmissionLabel(car.specs.transmission) },
    { icon: Info, label: 'Generacija', value: car.generation === String(car.year ?? '') ? '' : car.generation },
    { icon: Calendar, label: 'Godište', value: car.year ? formatYear(car.year) : '' },
    { icon: Zap, label: 'Snaga', value: car.specs.power },
    { icon: Settings2, label: 'Pogon', value: car.specs.drivetrain },
    { icon: CarFront, label: 'Karoserija', value: bodyLabel(car.bodyType) },
    { icon: Palette, label: 'Boja', value: car.color },
  ].filter(({ value }) => knownValue(value));

  const engineDetails = [
    { label: 'Motor', value: car.specs.engine },
    { label: 'Zapremina', value: car.specs.displacement },
    { label: 'Cilindri', value: car.specs.cylinders > 0 ? String(car.specs.cylinders) : 'Nije navedeno' },
    { label: 'Obrtni moment', value: car.specs.torque },
    { label: 'Maks. brzina', value: car.specs.topSpeed },
    { label: '0–100 km/h', value: car.specs.acceleration?.replace(/\s*\(0-100\)/i, '').replace(/(\d)\.(\d)\s*s/, '$1,$2 s') },
  ].filter(({ value }) => knownValue(value));

  function handleOfferClick() {
    if (isOwner) return;
    if (isDemo) {
      toast.message('Ovo je demo oglas i ne prima ponude.', { description: 'Pogledaj prave oglase na stranici Oglasi.', action: { label: 'Oglasi', onClick: () => router.push('/search') } });
      return;
    }
    if (traded) {
      toast.message('Ovaj auto je već zamenjen.', { description: 'Vlasnik više ne prima ponude za njega.' });
      return;
    }
    startAction('offer', 'Prijavi se da pošalješ ponudu za zamenu');
  }

  async function handleMessage() {
    if (!car.ownerId) { toast.message('Demo oglas nema stvarnog vlasnika. Poruke se ne šalju.'); return; }
    if (chatBusy.current || isOwner) return;
    if (!requireAuth('Prijavi se da pošalješ poruku vlasniku.')) return;
    chatBusy.current = true; setOpeningChat(true);
    const result = await openListingConversation(car.id, selectedCar?.id);
    chatBusy.current = false; setOpeningChat(false);
    if (!result.ok) { toast.error(result.message); return; }
    router.push(`/messages?conversation=${result.id}`);
  }

  async function handleCall() {
    if (!requireAuth('Prijavi se da proveriš dostupnost broja vlasnika.')) return;
    const contact = await ownerContact.dial();
    const message = contactPhoneMessage(contact.status);
    if (message) toast.message(message);
  }

  function handleOwnListingEdit() {
    if (!garageMounted) return;
    if (!ownerGarageCar) {
      router.push('/garage');
      return;
    }
    setOwnEditOpen(true);
  }

  async function handleOwnListingSave(updatedCar: MyGarageCar) {
    const result = await updateCar(updatedCar);
    if (!result.ok) {
      toast.error(garageErrorMessage(result.error, 'update'));
      return;
    }
    setEditedListing(updatedCar);
    setActiveImage(0);
    setOwnEditOpen(false);
    toast.success('Oglas je ažuriran.');
  }

  const ownerActionLabel = !garageMounted
    ? 'Učitavanje…'
    : ownerGarageCar
      ? 'Uredi oglas'
      : 'Otvori garažu';

  return (
    <div className={`${styles.detail} pb-24 lg:pb-0`}>
      <section id="oglas" className="app-container py-4 sm:py-6">
        <nav aria-label="Putanja oglasa" className="mb-4 flex min-w-0 items-center gap-2 text-xs text-app-muted">
          {fromSwap
            ? <Link href="/zamena" className="-my-2 shrink-0 py-2 font-semibold text-brand-text transition-colors hover:underline">← Nazad na zamene</Link>
            : <Link href={isLoggedIn ? '/' : '/search'} className="-my-2 shrink-0 py-2 transition-colors hover:text-app-primary">Oglasi</Link>}
          <ChevronRight size={12} aria-hidden="true" />
          <span className="truncate" aria-current="page">{brandLabel(car.brand)} {modelLabel(car.model)}</span>
        </nav>
        <div className="grid min-w-0 grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-x-5 xl:gap-x-6">
          <div className="min-w-0 lg:col-start-1 lg:row-start-1">
            <div className="relative isolate aspect-[4/3] overflow-hidden rounded-2xl border border-surface bg-elevated sm:aspect-[16/10]">
              <button
                type="button"
                aria-label="Uvećaj fotografiju vozila"
                className="absolute inset-0 w-full touch-pan-y cursor-zoom-in"
                onTouchStart={(event) => { touchStart.current = { x: event.touches[0].clientX, y: event.touches[0].clientY }; swiped.current = false; }}
                onTouchEnd={(event) => {
                  if (!touchStart.current) return;
                  const dx = event.changedTouches[0].clientX - touchStart.current.x;
                  const dy = event.changedTouches[0].clientY - touchStart.current.y;
                  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) { changeImage(dx < 0 ? 1 : -1); swiped.current = true; }
                  touchStart.current = null;
                }}
                onTouchCancel={() => { touchStart.current = null; }}
                onClick={() => { if (swiped.current) { swiped.current = false; return; } if (photo && !failedImages.has(photo)) setLightboxOpen(true); }}
              >
                {photo && !failedImages.has(photo) ? <img src={photo} alt={`${brandLabel(car.brand)} ${modelLabel(car.model)} — slika ${imageIndex + 1}`} width={1200} height={750} className={`${styles.photo} h-full w-full object-cover`} draggable={false} onError={() => setFailedImages(previous => new Set(previous).add(photo))} /> : <span className="flex h-full flex-col items-center justify-center gap-3 text-app-muted"><ImageOff size={36} aria-hidden="true" /><span className="text-sm">Fotografija nije dostupna</span></span>}
              </button>
              <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/40 to-transparent" />
              {carImages.length > 1 && <span className="pointer-events-none absolute left-3 top-3 rounded-lg bg-black/65 px-3 py-2 text-xs font-semibold tabular-nums text-white" aria-live="polite">{`${imageIndex + 1} / ${carImages.length}`}</span>}
              <div className="absolute right-3 top-3 flex gap-2">
                {authReady && !isOwner && <button type="button" onClick={() => { setHeartTapped(true); void toggleSave(car.id); }} aria-pressed={isSaved(car.id)} aria-label={`${isSaved(car.id) ? 'Sačuvano:' : 'Sačuvaj'} ${brandLabel(car.brand)} ${modelLabel(car.model)}`} title={isSaved(car.id) ? 'Oglas je sačuvan' : 'Sačuvaj oglas'} className="listing-photo-control"><Heart size={19} fill={isSaved(car.id) ? 'currentColor' : 'none'} aria-hidden="true" className={heartTapped && isSaved(car.id) ? 'motion-heart' : undefined} /></button>}
                <button type="button" onClick={shareCar} aria-label="Podeli oglas" className="listing-photo-control"><Share2 size={18} aria-hidden="true" /></button>
              </div>
              {carImages.length > 1 && <>
                <button type="button" onClick={() => changeImage(-1)} aria-label="Prethodna fotografija" className="listing-photo-control absolute left-3 top-1/2 -translate-y-1/2"><ChevronLeft size={23} aria-hidden="true" /></button>
                <button type="button" onClick={() => changeImage(1)} aria-label="Sledeća fotografija" className="listing-photo-control absolute right-3 top-1/2 -translate-y-1/2"><ChevronRight size={23} aria-hidden="true" /></button>
              </>}
              {photo && !failedImages.has(photo) && <span className="pointer-events-none absolute bottom-3 right-3 rounded-lg bg-black/65 p-2 text-white"><Maximize2 size={16} aria-hidden="true" /></span>}
            </div>
            {!car.ownerId && car.id.startsWith('demo-dodatni-') && <p className="mt-1.5 text-right text-[12px] text-app-muted"><a href={`/demo-photo-credits.html#${car.id}`} target="_blank" rel="noreferrer" className="inline-block py-2 underline">Autor fotografije</a></p>}
            {carImages.length > 1 && <div aria-label="Fotografije vozila" className="mt-2.5 flex gap-2 overflow-x-auto overscroll-x-contain pb-1">
              {carImages.map((image, index) => <button key={`${image}-${index}`} type="button" aria-label={`Prikaži fotografiju ${index + 1}`} aria-pressed={imageIndex === index} onClick={() => setActiveImage(index)} className={`relative aspect-[4/3] w-[calc((100%-1.5rem)/4)] max-w-[110px] shrink-0 overflow-hidden rounded-xl border-2 transition-colors ${imageIndex === index ? 'border-brand-500' : 'border-surface hover:border-app-muted'}`}>
                {failedImages.has(image) ? <span className="flex h-full items-center justify-center bg-elevated text-app-muted"><ImageOff size={20} aria-hidden="true" /></span> : <img src={image} alt="" width={160} height={120} loading="lazy" className="h-full w-full object-cover" onError={() => setFailedImages(previous => new Set(previous).add(image))} />}
              </button>)}
            </div>}
          </div>

          <section aria-label="Vozilo i ponuda za zamenu" className={`${CARD} ${styles.sidebar} min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start`}>
            {(isOwner || traded || !car.ownerId) && <div className="mb-3 flex flex-wrap items-center gap-2">
              {isOwner && <span className="rounded bg-elevated px-3 py-1 text-[13px] font-semibold text-app-secondary">Tvoj oglas</span>}
              {traded && <span className="rounded bg-tone-warn-surface px-3 py-1 text-[12px] font-semibold uppercase tracking-wide text-tone-warn">Zamenjen</span>}
              {!car.ownerId && <span className="text-xs text-app-muted">Demo oglas</span>}
            </div>}
            <h1 className="break-words font-heading text-3xl font-bold leading-tight tracking-tight text-app-primary xl:text-4xl">{brandLabel(car.brand)} {modelLabel(car.model)}</h1>
            <p className="mt-2 break-words text-base font-medium leading-relaxed text-app-secondary">{[car.year ? formatYear(car.year) : '', car.mileage === null ? '' : formatKm(car.mileage), knownValue(fuelLabel(car.specs.fuelType)), car.specs.transmission ? transmissionLabel(car.specs.transmission) : ''].filter(Boolean).join(' · ')}</p>
            {location && <p className="mt-1.5 flex items-center gap-1.5 text-sm text-app-muted"><MapPin size={15} className="shrink-0" aria-hidden="true" />{location}</p>}
            <div className="my-4 border-t border-surface pt-4">
              <p className="text-xs font-medium text-app-muted">Vrednost vozila</p>
              <p className="mt-1 break-words font-heading text-[2rem] font-bold leading-tight tracking-tight tabular-nums text-app-primary sm:text-4xl">{formatEuro(car.price)}</p>
              <OfferCount carId={car.id} />
            </div>
            {!isOwner && <div className="mb-4">
              <h2 className="sr-only">Poređenje zamene</h2>
              {!authReady || (isLoggedIn && !garageMounted) ? <p role="status" className="text-sm text-app-muted">Učitavanje tvog vozila…</p> : showTrade && tl && compareCar ? <>
                <div className="overflow-hidden rounded-xl border border-surface">
                  <dl className="divide-y divide-surface">
                    {[
                      { who: 'Tvoj auto', name: `${brandLabel(compareCar.brand)} ${modelLabel(compareCar.model)}`, price: compareCar.price },
                      { who: 'Ovaj auto', name: `${brandLabel(car.brand)} ${modelLabel(car.model)}`, price: car.price },
                    ].map(row => <div key={row.who} className="flex items-center justify-between gap-3 px-4 py-3">
                      <dt className="min-w-0"><span className="block text-[13px] text-app-muted">{row.who}</span><span className="block truncate text-base font-semibold text-app-primary">{row.name}</span></dt>
                      <dd className="shrink-0 text-base font-semibold tabular-nums text-app-primary">{formatEuro(row.price)}</dd>
                    </div>)}
                  </dl>
                  <p className={`flex items-center justify-between gap-3 px-4 py-4 ${GAP_SURFACE[tl.tone]}`}><span className="text-base font-bold">{GAP_NAME[tl.tone]}</span><strong className="font-heading text-[1.75rem] font-bold leading-none tabular-nums">{tl.tone === 'even' ? 'Bez doplate' : formatEuro(Math.abs(tl.diff))}</strong></p>
                </div>
                <p className="mt-2 text-[13px] leading-relaxed text-app-muted">Okvirno, po oglašenim cenama.{comparingGuest && selectedCar && <> Ponuda se šalje sa autom iz garaže.</>}</p>
                {comparingGuest && <Link href="/zamena" className="inline-flex min-h-[44px] items-center text-sm font-semibold text-brand-text hover:underline">Izmeni svoj auto</Link>}
              </> : <>
                <p className="text-sm leading-relaxed text-app-secondary">Upiši svoj auto da vidiš kolika je doplata za ovaj.</p>
                {!isLoggedIn && <Link href="/zamena" className="mt-1 inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-brand-text">Upiši svoj auto<ChevronRight size={16} aria-hidden="true" /></Link>}
                {isLoggedIn ? <Link href="/garage" className="mt-1 inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-secondary-accent"><Plus size={16} aria-hidden="true" />Dodaj auto u garažu</Link> : null}
              </>}
            </div>}
            {isOwner ? <div className="hidden lg:block"><button onClick={handleOwnListingEdit} disabled={!garageMounted} className="btn-primary min-h-[48px] w-full text-sm disabled:opacity-60"><Pencil size={17} aria-hidden="true" />{ownerActionLabel}</button></div> : authReady && <>
              <div className="hidden lg:block">
              {isDemo
                ? <p className="flex items-start gap-2 text-sm leading-relaxed text-app-secondary"><Info size={17} className="mt-0.5 shrink-0 text-tone-info" aria-hidden="true" /><span>Ovo je demo oglas i ne prima ponude. <Link href="/search" className="font-semibold text-brand-text hover:underline">Pogledaj prave oglase</Link></span></p>
                : <button type="button" onClick={handleOfferClick} className="btn-primary min-h-[48px] w-full text-[15px]"><ArrowLeftRight size={19} aria-hidden="true" />Ponudi zamenu</button>}
              {!isDemo && <button onClick={() => void handleMessage()} disabled={openingChat} className={`${CHIP} mt-2 w-full disabled:opacity-60`}><MessageCircle size={17} aria-hidden="true" />{openingChat ? 'Otvaram razgovor…' : 'Pošalji poruku'}</button>}
              </div>
              {/* The call button shows only when the owner's number can actually be revealed. */}
              {ownerContact.href && <a href={ownerContact.href} onClick={event => { event.preventDefault(); void handleCall(); }} aria-label={`Pozovi ${car.owner.name}`} className={`${CHIP} mt-2 w-full`}><Phone size={17} aria-hidden="true" />Pozovi vlasnika</a>}
            </>}
            {authReady && !isOwner && !isDemo && !traded && <div className="mt-2">
              <button type="button" onClick={() => startAction('like', 'Prijavi se da označiš da ti se oglas sviđa')} disabled={isLiking(car.id) || likedCarIds.has(car.id)} className={`${CHIP} w-full disabled:opacity-60`}><ThumbsUp size={17} aria-hidden="true" />{likedCarIds.has(car.id) ? 'Označeno: sviđa ti se' : 'Sviđa mi se'}</button>
              <p className="mt-1.5 text-[12px] leading-relaxed text-app-muted">Ako se i vlasniku sviđa tvoj auto, otvara se razgovor.</p>
            </div>}
            {isOwner && !traded && <ShareListing car={car} className={`${CHIP} mt-2 w-full`} />}
            {traded && <p role="status" className="mt-4 rounded-xl border border-surface bg-elevated p-3 text-xs leading-relaxed text-app-secondary">{isOwner ? 'Ovaj auto je označen kao zamenjen. Ne prikazuje se drugima i ne prima ponude. Možeš ga vratiti u garaži.' : 'Ovaj auto je već zamenjen i vlasnik više ne prima ponude.'}</p>}
          </section>
          <div className="min-w-0 space-y-4 lg:col-start-1 lg:row-start-2">
            {car.ownerId && !traded && <OwnerWishes carId={car.id} isOwner={isOwner} className={CARD} />}
            {specs.length > 0 && <section className={CARD}>
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2"><h2 className="text-lg font-semibold text-app-primary">Osnovne informacije</h2>{condition && <p className="text-xs text-app-secondary">Stanje: <span className="font-medium text-app-primary">{condition}</span></p>}</div>
              {/* Wide screens: as many columns as give even rows, so no field is left on its own. */}
              <dl className={styles.specs} style={{ '--spec-cols': specs.length <= 5 ? specs.length : specs.length === 6 || specs.length === 9 ? 3 : 4 } as CSSProperties}>
                {specs.map(({icon:Icon,label,value}) => <div key={label} className={styles.spec}><dt className="text-[13px] leading-5 text-app-muted"><Icon size={23} strokeWidth={1.7} className={`${styles.specIcon} text-app-secondary`} aria-hidden="true" />{label}</dt><dd className="break-words text-base font-semibold leading-6 text-app-primary">{value}</dd></div>)}
              </dl>
            </section>}
            {knownValue(car.description) && <section className={CARD}><h2 className="text-lg font-semibold text-app-primary">Opis vozila</h2><p className="mt-3 whitespace-pre-line break-words text-sm leading-7 text-app-secondary">{car.description}</p></section>}
            {engineDetails.length > 0 && <section className={CARD}><h2 className="text-lg font-semibold text-app-primary">Tehnički podaci</h2><dl className="mt-3 divide-y divide-surface">{engineDetails.map(({label,value}) => <div key={label} className="flex min-w-0 items-start justify-between gap-4 py-3 text-sm"><dt className="text-app-muted">{label}</dt><dd className="min-w-0 break-words text-right font-medium text-app-primary">{value}</dd></div>)}</dl></section>}
            {car.equipment && car.equipment.length > 0 && <section className={CARD}><h2 className="text-lg font-semibold text-app-primary">Oprema</h2><ul className="mt-4 grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">{EQUIPMENT_CATEGORIES.flatMap(category =>
              category.items.filter(item => car.equipment!.includes(item.id)).map(item => <li key={item.id} className="flex items-start gap-2 text-sm text-app-secondary"><Check size={15} className="mt-0.5 shrink-0 text-secondary-accent" aria-hidden="true" /><span><span className="sr-only">{category.label}: </span>{item.label}</span></li>)
            )}</ul></section>}
            {car.modifications?.some(knownValue) && <section className={CARD}><h2 className="text-lg font-semibold text-app-primary">Modifikacije</h2><ul className="mt-3 space-y-2">{car.modifications.filter(knownValue).map((mod,index) => <li key={`${index}-${mod}`} className="flex gap-2 break-words text-sm leading-relaxed text-app-secondary"><Check size={15} className="mt-1 shrink-0 text-secondary-accent" aria-hidden="true" /><span className="min-w-0 break-words">{mod}</span></li>)}</ul></section>}
            <section className={CARD}>
              <h2 className="text-base font-semibold text-app-primary">{isOwner ? 'Tvoj oglas' : 'O vlasniku'}</h2>
              <div className="mt-4 flex min-w-0 items-center gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-elevated font-heading text-lg font-semibold text-app-primary" aria-hidden="true">{car.owner.name?.trim().charAt(0) || 'K'}</span>
                <div className="min-w-0"><p className="break-words font-semibold text-app-primary">{car.owner.name || 'Vlasnik vozila'}</p>{knownValue(car.owner.city) && car.owner.city !== car.city && <p className="mt-1 break-words text-xs text-app-muted">{car.owner.city}</p>}</div>
                {/* No owner rating badge until ratings come from real reviews: every account starts at 5.0. */}
              </div>
              {isOwner && <p className="mt-4 text-sm leading-relaxed text-app-secondary">Podatke i fotografije možeš da promeniš dugmetom „Uredi oglas”.</p>}
                          {!isOwner && car.ownerId && <button type="button" onClick={() => { if (requireAuth('Prijavi se da prijaviš oglas', () => setReportOpen(true))) setReportOpen(true); }} className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-app-muted underline-offset-2 hover:text-app-primary hover:underline"><Flag size={13} aria-hidden="true" />Prijavi oglas</button>}
            </section>
          </div>
        </div>
      </section>
      {authReady && !lightboxOpen && !offerOpen && !ownEditOpen && <div style={isLoggedIn && bottomNavHeight !== null ? { bottom: bottomNavHeight } : undefined} className={`fixed inset-x-0 z-40 border-t border-surface bg-card-surface px-4 py-3 shadow-[0_-10px_24px_-14px_rgb(11_22_40/0.4)] lg:hidden ${isLoggedIn ? 'bottom-[calc(72px+env(safe-area-inset-bottom))]' : 'bottom-0 pb-[calc(12px+env(safe-area-inset-bottom))]'}`}>
        <div className="mx-auto flex max-w-2xl items-center gap-3">
          {isDemo && !isOwner ? null : showTrade && tl ? <div className="shrink-0 leading-tight"><p className="text-[12px] text-app-muted">{tl.tone === 'even' ? 'Zamena' : GAP_NAME[tl.tone]}</p><p className={`font-heading text-lg font-bold tabular-nums ${TONE_TEXT[tl.tone]}`}>{tl.tone === 'even' ? 'Ravna' : formatEuro(Math.abs(tl.diff))}</p></div> : <p className="min-w-0 shrink-0 font-heading text-lg font-bold tabular-nums text-app-primary">{formatEuro(car.price)}</p>}
          {isOwner ? <button onClick={handleOwnListingEdit} disabled={!garageMounted} className="btn-primary min-h-[48px] min-w-0 flex-1 px-3 text-sm disabled:opacity-60"><Pencil size={17} aria-hidden="true" /><span className="truncate">{ownerActionLabel}</span></button> : isDemo ? <><p className="min-w-0 flex-1 text-[13px] leading-snug text-app-secondary">Demo oglas, ne prima ponude.</p><Link href="/search" className={`${CHIP} shrink-0 px-4`}>Pravi oglasi</Link></> : <button onClick={handleOfferClick} className="btn-primary min-h-[48px] min-w-0 flex-1 px-3 text-sm"><ArrowLeftRight size={18} className="shrink-0" aria-hidden="true" /><span className="truncate">Ponudi zamenu</span></button>}
          {!isOwner && !isDemo && <button onClick={() => void handleMessage()} disabled={openingChat} aria-label="Pošalji poruku vlasniku" className={`${CHIP} h-12 w-12 shrink-0 disabled:opacity-60`}><MessageCircle size={20} aria-hidden="true" /></button>}
        </div>
      </div>}
      {car.ownerId && <ReportListingSheet carId={car.id} open={reportOpen} onClose={() => setReportOpen(false)} />}
      {lightboxOpen && <ImageLightbox images={carImages} index={imageIndex} onIndexChange={setActiveImage} onClose={() => setLightboxOpen(false)} altPrefix={`${brandLabel(car.brand)} ${modelLabel(car.model)}`} />}
      {isOwner && ownEditOpen && ownerGarageCar && <CarForm editingCar={ownerGarageCar} onSave={handleOwnListingSave} onCancel={() => setOwnEditOpen(false)} />}
      {pending && garageLoaded && !selectedCar && !isOwner && <CarForm onSave={handleAddCar} onCancel={() => setPending(null)} />}
      <TradeOfferSheet car={offerOpen ? car : null} myCar={selectedCar} onClose={() => setOfferOpen(false)} />
    </div>
  );
}
