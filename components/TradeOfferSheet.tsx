"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeftRight, CheckCircle, CarFront, MapPin } from "lucide-react";
import TradeBadge from "@/components/TradeBadge";
import { formatEuro } from "@/lib/cars";
import { BottomSheet } from "@/components/BottomSheet";
import { isActiveCar, useGarage } from "@/hooks/use-garage";
import { useAuth } from "@/hooks/use-auth";
import { sendTradeOffer, startOfferChat } from "@/lib/trade-offers";
import { getTradeLabel } from "@/lib/trade";
import { brandLabel, modelLabel } from "@/lib/car-brands";
import type { Car, MyGarageCar } from "@/types";

type Direction = "me" | "owner" | "even";

const DIRECTIONS: { value: Direction; label: string }[] = [
  { value: "me", label: "Ja doplaćujem" },
  { value: "owner", label: "Vlasnik doplaćuje" },
  { value: "even", label: "Ravna zamena" },
];

interface TradeOfferSheetProps {
  car: Car | null;
  myCar: MyGarageCar | null;
  onClose: () => void;
}

/** The database allows 500; the line with the top-up takes up to 60 of them. */
const NOTE_LIMIT = 440;

export function TradeOfferSheet({ car, myCar, onClose }: TradeOfferSheetProps) {
  const { cars: garageCars } = useGarage();
  const cars = garageCars.filter(isActiveCar);
  const { userId } = useAuth();
  const router = useRouter();
  const [chosenId, setChosenId] = useState("");
  const [message, setMessage] = useState("");
  // The cash gap is what a trampa is negotiated over: start from the listed
  // difference and let the sender propose their own figure.
  const [amount, setAmount] = useState<string | null>(null);
  const [direction, setDirection] = useState<Direction | null>(null);
  const [error, setError] = useState("");
  const [brokenImages, setBrokenImages] = useState<Record<string, true>>({});
  const [result, setResult] = useState<{
    id: string;
    alreadyExists: boolean;
  } | null>(null);
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const listing = useRef(car?.id);
  listing.current = car?.id;
  useEffect(() => {
    setChosenId(myCar?.id ?? "");
    setMessage("");
    setAmount(null);
    setDirection(null);
    setError("");
    setResult(null);
    setPending(false);
  }, [car?.id, myCar?.id]);
  const offered = cars.find((item) => item.id === chosenId) ?? myCar;
  if (!car || !offered) return null;
  const trade = getTradeLabel(offered, car);
  const listedGap = Math.round(Math.abs(car.price - offered.price) / 100) * 100;
  // The listing suggests who pays; the sender may still propose otherwise.
  const listedDirection: Direction =
    trade.tone === "even" ? "even" : trade.tone === "you-add" ? "me" : "owner";
  const dir = direction ?? listedDirection;
  const amountText = amount ?? (dir === "even" ? "" : String(listedGap));
  const proposed = amountText === "" ? null : Number(amountText);
  const offeredName = `${brandLabel(offered.brand)} ${modelLabel(offered.model)}`;
  const carName = `${brandLabel(car.brand)} ${modelLabel(car.model)}`;
  const summary =
    dir === "even"
      ? `Ravna zamena: ${offeredName} za ${carName}, bez doplate.`
      : dir === "me"
        ? `Daješ ${offeredName} i ${proposed ? formatEuro(proposed) : "… €"} za ${carName}.`
        : `Daješ ${offeredName} za ${carName}, a vlasnik ti doplaćuje ${proposed ? formatEuro(proposed) : "… €"}.`;
  // A soft check, not a rule: flag proposals far from what the listings say.
  const farOff =
    dir !== "even" && proposed !== null && listedGap >= 1000 &&
    (dir !== listedDirection || Math.abs(proposed - listedGap) > listedGap * 0.3);
  const buttonLabel =
    dir === "even"
      ? "Pošalji ponudu · ravna zamena"
      : proposed
        ? `Pošalji ponudu · ${dir === "me" ? "doplaćuješ" : "tražiš"} ${formatEuro(proposed)}`
        : "Pošalji ponudu";

  function chooseDirection(next: Direction) {
    setDirection(next);
    setError("");
    if (next === "even") setAmount("");
    else if (dir === "even" || !amountText) {
      setAmount(next === listedDirection && listedGap ? String(listedGap) : "");
    }
  }

  async function send() {
    if (!car || !offered || busy.current) return;
    if (dir !== "even" && !proposed) {
      setError("Upiši iznos doplate ili izaberi ravnu zamenu.");
      document.getElementById("offer-amount")?.focus();
      return;
    }
    const targetId = car.id;
    busy.current = true;
    setPending(true);
    setError("");
    // No separate column for the figure yet: it travels as the first line of
    // the note, which is what the owner reads first.
    const gapLine =
      dir === "even"
        ? "Predlažem ravnu zamenu, bez doplate."
        : dir === "me"
          ? `Predlažem da ja doplatim ${formatEuro(proposed ?? 0)}.`
          : `Predlažem da ti doplatiš ${formatEuro(proposed ?? 0)}.`;
    const note = [gapLine, message.trim()].filter(Boolean).join("\n\n").slice(0, 500);
    const response = await sendTradeOffer(targetId, offered.id, note);
    if (!response.ok) {
      busy.current = false;
      if (listing.current !== targetId) return;
      setPending(false);
      setError(response.message);
      return;
    }
    const name = (item: Car | MyGarageCar) =>
      `${brandLabel(item.brand)} ${modelLabel(item.model)}${item.year ? ` (${item.year})` : ""}`;
    const chatId = userId
      ? await startOfferChat(
          response.id,
          userId,
          response.alreadyExists ? null : `Nudim svoj ${name(offered)} za tvoj ${name(car)}.\n\n${note}`,
        )
      : null;
    busy.current = false;
    if (listing.current !== targetId) return;
    setPending(false);
    if (!chatId) {
      setResult(response);
      return;
    }
    onClose();
    router.push(`/messages?conversation=${chatId}`);
  }
  return (
    <BottomSheet
      open
      onClose={onClose}
      title={result ? "Ponuda za zamenu" : "Ponudi zamenu"}
      className="sm:!max-w-xl"
    >
      {result ? (
        <div className="flex flex-col items-center py-3 text-center">
          <CheckCircle size={42} className="mb-4 text-tone-positive" />
          <h3 className="text-xl font-bold text-app-primary">
            {result.alreadyExists ? "Ponuda već postoji" : "Ponuda je poslata"}
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-app-secondary">
            {result.alreadyExists
              ? "Za ova dva auta već postoji aktivna ponuda. Možeš je pogledati i nastaviti dogovor."
              : `${car.owner.name || "Vlasnik"} dobija obaveštenje i tvoju predloženu doplatu. Odgovor stiže u Poruke, a mi ti javljamo i mejlom.`}
          </p>
          <Link
            href={`/messages?offer=${result.id}`}
            onClick={onClose}
            className="btn-primary text-[14px] mt-6 w-full"
          >
            Pogledaj ponudu
          </Link>
          <button
            onClick={onClose}
            className="mt-3 px-4 py-2 text-sm font-semibold text-app-secondary"
          >
            Zatvori
          </button>
        </div>
      ) : (
        <>
          <p className="mb-4 flex items-center gap-2 text-sm text-app-secondary">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-elevated font-semibold text-app-primary" aria-hidden="true">{car.owner.name?.trim().charAt(0) || "V"}</span>
            <span className="min-w-0">Vlasnik: <strong className="font-semibold text-app-primary">{car.owner.name || "Vlasnik"}</strong>{car.owner.city && <span className="ml-1 inline-flex items-center gap-0.5 text-app-muted"><MapPin size={12} aria-hidden="true" />{car.owner.city}</span>}</span>
          </p>
          <label
            htmlFor="offer-car"
            className="mb-2 block text-sm font-semibold text-app-primary"
          >
            Tvoj auto
          </label>
          <select
            id="offer-car"
            value={offered.id}
            onChange={(e) => setChosenId(e.target.value)}
            disabled={pending}
            className="select-chevron mb-4 w-full rounded-xl border border-surface bg-elevated px-3 py-3 text-sm text-app-primary focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            {(cars.length ? cars : [offered]).map((item) => (
              <option key={item.id} value={item.id}>
                {[`${brandLabel(item.brand)} ${modelLabel(item.model)}`, item.year].filter(Boolean).join(" · ")}
              </option>
            ))}
          </select>
          <div className="mb-5 grid grid-cols-[minmax(0,1fr)_24px_minmax(0,1fr)] items-center gap-3">
            {[offered, car].map((item, index) => (
              <div
                key={item.id}
                className={
                  index === 1
                    ? "col-start-3 row-start-1 min-w-0"
                    : "col-start-1 row-start-1 min-w-0"
                }
              >
                <p className="mb-2 text-xs text-app-muted">
                  {index === 0 ? "Ti nudiš" : "Za njegov auto"}
                </p>
                <div className="aspect-[16/10] overflow-hidden rounded-xl bg-elevated">
                  {item.image && !brokenImages[item.id] ? (
                    <img
                      src={item.image}
                      alt={`${brandLabel(item.brand)} ${modelLabel(item.model)}`}
                      onError={() => setBrokenImages((prev) => ({ ...prev, [item.id]: true }))}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <CarFront className="m-auto h-full text-app-muted" />
                  )}
                </div>
                <p className="mt-2 break-words text-sm font-semibold text-app-primary">
                  {brandLabel(item.brand)} {modelLabel(item.model)}
                </p>
                <p className="text-xs text-app-muted">
                  {[item.year, formatEuro(item.price)].filter(Boolean).join(" · ")}
                </p>
              </div>
            ))}
            <ArrowLeftRight
              size={22}
              className="col-start-2 row-start-1 text-app-muted"
              aria-hidden="true"
            />
          </div>
          <div className="mb-5 rounded-xl border border-surface p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm text-app-secondary">Po oglasima</span>
              <TradeBadge trade={trade} className="text-[14px]" />
            </div>
            <fieldset className="mt-4">
              <legend className="text-sm font-semibold text-app-primary">Tvoj predlog</legend>
              <div className="mt-2 grid grid-cols-3 gap-1 rounded-xl bg-elevated p-1" role="radiogroup" aria-label="Ko doplaćuje">
                {DIRECTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={dir === option.value}
                    onClick={() => chooseDirection(option.value)}
                    disabled={pending}
                    className={`min-h-[44px] rounded-lg px-1 text-[14px] font-semibold leading-tight transition-colors ${
                      dir === option.value
                        ? "bg-card-surface text-app-primary shadow-sm"
                        : "text-app-secondary hover:text-app-primary"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </fieldset>
            {dir !== "even" && (
              <>
                <label htmlFor="offer-amount" className="mt-4 block text-sm font-semibold text-app-primary">
                  {dir === "me" ? "Koliko doplaćuješ" : "Koliko tražiš da ti doplate"}
                </label>
                <span className="relative mt-2 block">
                  <input
                    id="offer-amount"
                    inputMode="numeric"
                    value={amountText}
                    placeholder={listedGap ? String(listedGap) : "0"}
                    onChange={(e) => {
                      setAmount(e.target.value.replace(/[^\d]/g, "").slice(0, 6));
                      setError("");
                    }}
                    aria-invalid={Boolean(error) && !proposed}
                    aria-describedby="offer-summary"
                    disabled={pending}
                    className="h-12 w-full rounded-xl border border-surface bg-elevated pl-4 pr-10 text-base tabular-nums text-app-primary placeholder:text-app-muted focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                  <span aria-hidden="true" className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-app-muted">€</span>
                </span>
              </>
            )}
            <p id="offer-summary" className="mt-3 text-sm font-medium text-app-primary">{summary}</p>
            <p className="mt-1 text-xs leading-relaxed text-app-muted">
              {farOff
                ? `${listedDirection === "me" ? `Po oglasima ti doplaćuješ ${formatEuro(listedGap)}` : `Po oglasima vlasnik doplaćuje ${formatEuro(listedGap)}`}. Možeš da predložiš drugačije, ali u napomeni napiši zašto.`
                : "Razlika iz oglasa je orijentaciona. Vlasnik vidi tvoj predlog i može da odgovori drugim iznosom."}
            </p>
          </div>
          <label
            htmlFor="offer-note"
            className="mb-2 block text-sm font-semibold text-app-primary"
          >
            Napomena{" "}
            <span className="font-normal text-app-muted">(opciono)</span>
          </label>
          <textarea
            id="offer-note"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={NOTE_LIMIT}
            disabled={pending}
            placeholder="Na primer: Zanima me zamena. Kada možemo da pogledamo automobile?"
            className="h-20 w-full resize-none rounded-xl border border-surface bg-elevated px-4 py-3 text-sm text-app-primary placeholder:text-app-muted focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
          <p className="mt-1 text-right text-xs text-app-muted">
            {message.length}/{NOTE_LIMIT}
          </p>
          <ul className="mt-3 space-y-1 text-xs leading-relaxed text-app-muted">
            <li>Vlasnik dobija obaveštenje i odgovara u Porukama.</li>
            <li>Slanje ponude ne otkriva tvoj broj telefona.</li>
            <li>Ponudu možeš da povučeš u svakom trenutku. <Link href="/safety" onClick={onClose} className="font-semibold text-brand-text underline-offset-2 hover:underline">Saveti za bezbednu zamenu</Link></li>
          </ul>
          {/* Stays in reach at the bottom of the sheet while the form scrolls. */}
          <div className="sticky -bottom-6 -mx-6 -mb-6 mt-4 bg-card-surface px-6 pb-[calc(16px+env(safe-area-inset-bottom,0px))] pt-3">
            {error && (
              <p role="alert" className="mb-2 text-sm font-medium text-tone-negative">{error}</p>
            )}
            <button
              onClick={() => void send()}
              disabled={pending}
              className="btn-primary text-[16px] min-h-[48px] w-full disabled:opacity-60"
            >
              {pending ? "Šaljem…" : buttonLabel}
            </button>
          </div>
        </>
      )}
    </BottomSheet>
  );
}
