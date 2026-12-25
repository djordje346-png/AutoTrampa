"use client";

import { useState, useRef, useEffect, type RefObject } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowLeftRight, Archive, CarFront, Check, Loader2, MessageCircle, Phone, Search, Send } from "lucide-react";
import { toast } from "@/lib/toast";
import { useOffers } from "@/hooks/use-offers";
import { useMessages } from "@/hooks/use-messages";
import type { ChatMessage, Conversation } from "@/hooks/use-messages";
import { useAuth } from "@/hooks/use-auth";
import { useContactPhone } from "@/hooks/use-contact-phone";
import { contactPhoneMessage } from "@/lib/contact-phone";
import { offerActive, offerStatus, type OfferCar, type TradeOffer } from "@/lib/trade-offers";
import { brandLabel, modelLabel } from "@/lib/car-brands";
import { BottomSheet } from "@/components/BottomSheet";
import { SignedOutPage } from "@/components/SignedOut";

/**
 * One list, one row per deal. An offer and the talk about it are the same deal,
 * so they share a row and a screen: the swap on top, the messages below.
 */
interface Deal {
  key: string;
  conversation: Conversation | null;
  offer: TradeOffer | null;
  name: string;
  image: string;
  summary: string;
  preview: string;
  updated: number;
  unread: number;
}

const carName = (car: OfferCar) => `${brandLabel(car.brand)} ${modelLabel(car.model)}`;

function buildDeals(conversations: Conversation[], offers: TradeOffer[], userId: string): Deal[] {
  const used = new Set<string>();
  const describe = (offer: TradeOffer) =>
    offer.recipient_id === userId
      ? `Nudi ${carName(offer.offered_car)} za tvoj ${carName(offer.target_car)}`
      : `Ponudio si ${carName(offer.offered_car)} za ${carName(offer.target_car)}`;
  const isNew = (offer: TradeOffer | null) =>
    offer && offer.recipient_id === userId && !offer.recipient_read_at && offerActive(offer) ? 1 : 0;

  // "Pošalji poruku" opens a thread before anything is written. The other side
  // should not see it until there is something in it.
  const visible = conversations.filter(
    (conversation) =>
      conversation.isBuyer || conversation.hasMatch || conversation.messages.length > 0 ||
      offers.some((offer) => offer.conversation_id === conversation.id),
  );

  const deals: Deal[] = visible.map((conversation) => {
    const linked = offers.filter((offer) => offer.conversation_id === conversation.id);
    const offer = linked.find(offerActive) ?? linked[0] ?? null;
    linked.forEach((item) => used.add(item.id));
    const last = conversation.messages[conversation.messages.length - 1];
    return {
      key: conversation.id,
      conversation,
      offer,
      name: conversation.ownerName,
      image: conversation.carImage,
      summary: offer ? describe(offer) : conversation.carTitle,
      preview: last ? `${last.sender === "me" ? "Ti: " : ""}${last.text}` : "Još nema poruka",
      updated: conversation.lastUpdated,
      unread: Math.max(conversation.unread, isNew(offer)),
    };
  });
  for (const offer of offers) {
    if (used.has(offer.id)) continue;
    const incoming = offer.recipient_id === userId;
    deals.push({
      key: offer.id,
      conversation: null,
      offer,
      name: incoming ? offer.sender_name : offer.recipient_name,
      image: (incoming ? offer.offered_car : offer.target_car).image ?? "",
      summary: describe(offer),
      preview: offer.note,
      updated: new Date(offer.updated_at ?? offer.created_at).getTime(),
      unread: isNew(offer),
    });
  }
  return deals.sort((a, b) => b.updated - a.updated);
}

/** What the row says about where the deal stands. */
function dealStatus(offer: TradeOffer, userId: string, replied: boolean) {
  if (offer.status === "pending" && offerActive(offer) && replied) return "U dogovoru";
  if (offer.status === "pending" && offerActive(offer))
    return offer.recipient_id === userId ? "Čeka tvoj odgovor" : "Čeka odgovor";
  return offerStatus(offer);
}

/** The owner of the wanted car has written back. */
function ownerReplied(offer: TradeOffer, conversation: Conversation | null, userId: string) {
  const owner = offer.recipient_id === userId ? "me" : "them";
  const since = Date.parse(offer.created_at);
  return Boolean(conversation?.messages.some((message) => message.sender === owner && message.timestamp >= since));
}

function statusTone(offer: TradeOffer, userId: string, replied: boolean) {
  if (offer.status === "pending" && replied) return "bg-elevated text-app-secondary";
  if (offer.status === "accepted") return "bg-tone-positive-surface text-tone-positive";
  if (offer.status === "pending" && offerActive(offer) && offer.recipient_id === userId)
    return "bg-brand-500/15 text-brand-text";
  return "bg-elevated text-app-secondary";
}

function formatTime(ts: number): string {
  const diff = Date.now() - ts;
  const days = Math.floor(diff / 86400000);
  if (days > 0) return `${days}d`;
  const hours = Math.floor(diff / 3600000);
  if (hours > 0) return `${hours}h`;
  const mins = Math.floor(diff / 60000);
  if (mins > 0) return `${mins}m`;
  return "sada";
}

function formatMessageTime(ts: number): string {
  return new Date(ts).toLocaleTimeString("sr-Latn-RS", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDayLabel(ts: number): string {
  const date = new Date(ts);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  if (sameDay(date, today)) return "Danas";
  if (sameDay(date, yesterday)) return "Juče";
  return date.toLocaleDateString("sr-Latn-RS", { day: "numeric", month: "long" });
}

function MessageHistory({
  messages,
  scrollRef,
  note,
}: {
  messages: ChatMessage[];
  scrollRef: RefObject<HTMLDivElement>;
  /** The note sent with the offer, shown where the talk starts. */
  note?: { text: string; mine: boolean };
}) {
  let lastDay = "";

  return (
    <div
      ref={scrollRef}
      className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-4 py-4"
    >
      {note && (
        <div className={`flex ${note.mine ? "justify-end" : "justify-start"}`}>
          <div className="max-w-[82%] rounded-2xl border border-surface bg-card-surface px-3.5 py-2">
            <p className="text-xs font-semibold text-app-muted">Napomena uz ponudu</p>
            <p className="mt-0.5 whitespace-pre-wrap break-words text-[16px] leading-snug text-app-primary">{note.text}</p>
          </div>
        </div>
      )}
      {messages.length === 0 ? (
        <p className="py-8 text-center text-sm text-app-muted">Još nema poruka. Napiši prvu.</p>
      ) : (
        messages.map((msg) => {
          const day = formatDayLabel(msg.timestamp);
          const showDay = day !== lastDay;
          lastDay = day;
          const mine = msg.sender === "me";

          return (
            <div key={msg.id}>
              {showDay && (
                <div className="my-4 flex justify-center">
                  <span className="rounded bg-elevated px-3 py-1 text-[12px] font-semibold uppercase tracking-wider text-app-muted">
                    {day}
                  </span>
                </div>
              )}
              {msg.sender === "system" ? (
                <div className="flex justify-center">
                  <div className="max-w-[90%] whitespace-pre-wrap rounded-2xl border border-brand-500/25 bg-brand-500/10 px-4 py-3 text-center text-xs leading-relaxed text-app-secondary dark:text-app-secondary">
                    <p className="font-semibold text-brand-text">{msg.text}</p>
                    <span className="mt-1 block text-[12px] text-app-muted">
                      {formatMessageTime(msg.timestamp)}
                    </span>
                  </div>
                </div>
              ) : (
                <div
                  className={`flex ${mine ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[78%] rounded-2xl px-3.5 py-2 ${
                      mine
                        ? "rounded-br-md bg-brand-500 text-on-accent"
                        : "rounded-bl-md bg-elevated text-app-primary dark:text-app-primary"
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words text-[16px] leading-snug">
                      {msg.text}
                    </p>
                    <div
                      className={`mt-1 flex items-center gap-1 ${mine ? "justify-end text-primary-foreground/60" : "text-app-muted"}`}
                    >
                      <span className="text-[12px]">
                        {formatMessageTime(msg.timestamp)}
                      </span>
                      {mine && <Check size={12} />}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}

function SwapSide({ car, id, label }: { car: OfferCar; id: string | null; label: string }) {
  const body = (
    <>
      <span className="flex h-11 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-elevated sm:h-12 sm:w-16">
        {car.image ? <img src={car.image} alt="" className="h-full w-full object-cover" /> : <CarFront size={20} className="text-app-muted" />}
      </span>
      <span className="min-w-0">
        <span className="block text-xs text-app-muted">{label}</span>
        <span className="line-clamp-2 text-sm font-semibold leading-snug text-app-primary">{carName(car)}</span>
        {car.year && <span className="block text-xs text-app-muted">{car.year}.</span>}
      </span>
    </>
  );
  return id ? (
    <Link href={`/car/${id}`} className="control-focus flex min-w-0 items-center gap-2 rounded-lg">{body}</Link>
  ) : (
    <div className="flex min-w-0 items-center gap-2">{body}</div>
  );
}

/** The swap this deal is about, with the one thing the user can do about it. */
function SwapCard({ offer, userId, busy, replied, onWithdraw }: {
  offer: TradeOffer;
  replied: boolean;
  userId: string;
  busy: boolean;
  onWithdraw: () => void;
}) {
  const received = offer.recipient_id === userId;
  const active = offerActive(offer);
  return (
    <div className="mx-3 mt-3 shrink-0 rounded-xl border border-surface bg-card-surface p-3">
      <div className="grid grid-cols-[minmax(0,1fr)_16px_minmax(0,1fr)] items-center gap-2">
        <SwapSide car={offer.offered_car} id={offer.offered_car_id} label={received ? "Dobijaš" : "Daješ"} />
        <ArrowLeftRight size={16} className="text-app-muted" aria-hidden="true" />
        <SwapSide car={offer.target_car} id={offer.target_car_id} label={received ? "Daješ" : "Dobijaš"} />
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <span className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${statusTone(offer, userId, replied)}`}>{dealStatus(offer, userId, replied)}</span>
        {active && !received && (
          <button type="button" onClick={onWithdraw} disabled={busy} className="control-focus min-h-[40px] rounded-lg px-2 text-sm font-semibold text-app-secondary underline underline-offset-4">
            Povuci ponudu
          </button>
        )}

        {!(active && !received) && <span className="text-xs text-app-muted">Doplata po dogovoru</span>}
      </div>
      {active && offer.status === "accepted" && (
        <p className="mt-2 text-sm leading-relaxed text-app-secondary">
          Dogovorite pregled i doplatu porukama. Kad zamenite, označite auto kao zamenjen u garaži.
        </p>
      )}
    </div>
  );
}

function DealView({
  deal, userId, busy, contact, input, onInputChange, sending, onSend, onStartChat, onArchive, onWithdraw, scrollRef, onBack,
}: {
  deal: Deal;
  userId: string;
  busy: boolean;
  contact: ReturnType<typeof useContactPhone>;
  input: string;
  onInputChange: (value: string) => void;
  sending: boolean;
  onSend: () => void;
  onStartChat: () => void;
  onArchive: () => void;
  onWithdraw: () => void;
  scrollRef: RefObject<HTMLDivElement>;
  onBack?: () => void;
}) {
  const { conversation, offer } = deal;
  const contactNote =
    contact.status === "hidden"
      ? "Broj telefona je privatan. Nastavite dogovor porukama."
      : contactPhoneMessage(contact.status);
  // A new offer already writes its note into the chat.
  const note = offer?.note && !conversation?.messages.some((message) => message.text.includes(offer.note)) ? { text: offer.note, mine: offer.sender_id === userId } : undefined;

  async function handleCall() {
    const current = await contact.dial();
    const message = current.status === "hidden" ? contactNote ?? "Broj telefona je privatan." : contactPhoneMessage(current.status);
    if (message) toast.message(message);
  }

  return (
    <section
      aria-label={`Razgovor sa ${deal.name}`}
      className={onBack ? "fixed inset-0 z-[60] flex flex-col bg-app" : "flex h-full min-h-0 flex-col bg-app"}
    >
      <header className={`flex shrink-0 items-center gap-2 border-b border-surface bg-card-surface px-3 py-2.5 ${onBack ? "safe-top" : ""}`}>
        {onBack && (
          <button type="button" onClick={onBack} aria-label="Nazad na poruke" className="control-focus -ml-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-app-primary">
            <ArrowLeft size={20} />
          </button>
        )}
        <div className="min-w-0 flex-1 px-1">
          <p className="truncate text-base font-bold text-app-primary">{deal.name}</p>
          {conversation?.hasMatch && <p className="text-xs font-semibold text-brand-text">Obostrano interesovanje</p>}
        </div>
        {conversation && (
          <>
            <button type="button" onClick={() => void handleCall()} aria-label={`Pozovi ${deal.name}`} className="control-focus flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-surface text-app-primary">
              <Phone size={18} />
            </button>
            <button type="button" onClick={onArchive} aria-label="Arhiviraj razgovor" className="control-focus flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-app-muted">
              <Archive size={18} />
            </button>
          </>
        )}
      </header>

      {offer ? (
        <SwapCard offer={offer} userId={userId} busy={busy} replied={ownerReplied(offer, conversation, userId)} onWithdraw={onWithdraw} />
      ) : (
        conversation?.carId && (
          <Link href={`/car/${conversation.carId}`} className="control-focus mx-3 mt-3 flex shrink-0 items-center gap-3 rounded-xl border border-surface bg-card-surface p-3">
            <span className="h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-elevated">
              {conversation.carImage && <img src={conversation.carImage} alt="" className="h-full w-full object-cover" />}
            </span>
            <span className="min-w-0 flex-1 truncate text-sm font-semibold text-app-primary">{conversation.carTitle}</span>
            <span className="shrink-0 text-sm font-semibold text-brand-text">Oglas</span>
          </Link>
        )
      )}

      <MessageHistory messages={conversation?.messages ?? []} scrollRef={scrollRef} note={note} />

      {conversation ? (
        <div className={`flex shrink-0 items-center gap-2 border-t border-surface bg-card-surface px-3 py-3 ${onBack ? "safe-bottom" : ""}`}>
          <input
            value={input}
            onChange={(event) => onInputChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                onSend();
              }
            }}
            maxLength={1000}
            placeholder="Napiši poruku..."
            aria-label="Poruka"
            className="control-focus min-h-[44px] min-w-0 flex-1 rounded-lg border border-surface bg-elevated px-4 text-[16px] text-app-primary placeholder:text-app-muted"
          />
          <button type="button" onClick={onSend} disabled={!input.trim() || sending} aria-label="Pošalji poruku" className="control-focus flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-brand-500 text-on-accent disabled:opacity-40">
            <Send size={18} />
          </button>
        </div>
      ) : (
        offer && offerActive(offer) && (
          <div className={`shrink-0 border-t border-surface bg-card-surface px-3 py-3 ${onBack ? "safe-bottom" : ""}`}>
            <button type="button" onClick={onStartChat} disabled={busy} className="btn-primary text-[16px] flex min-h-[48px] w-full items-center justify-center gap-2 disabled:opacity-60">
              <MessageCircle size={18} /> Pošalji poruku
            </button>
          </div>
        )
      )}
    </section>
  );
}

export default function MessagesClient() {
  const router = useRouter();
  const params = useSearchParams();
  const conversationId = params.get("conversation");
  const offerId = params.get("offer");
  const { conversations, sendMessage, markRead, deleteConversation, mounted, error, refresh } = useMessages({ poll: true });
  const {
    offers,
    mounted: offersReady,
    error: offerError,
    refresh: refreshOffers,
    updateOffer,
    openConversation,
  } = useOffers({ poll: true });
  const { isLoggedIn, userId, mounted: authReady } = useAuth();
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const [sending, setSending] = useState(false);
  const [busy, setBusy] = useState(false);
  const [desktop, setDesktop] = useState(false);
  const [pendingArchive, setPendingArchive] = useState<Conversation | null>(null);
  const [pendingCancel, setPendingCancel] = useState<TradeOffer | null>(null);
  const busyRef = useRef(false);
  const sendingRef = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const deals = userId ? buildDeals(conversations, offers, userId) : [];
  const selected = conversationId
    ? deals.find((deal) => deal.conversation?.id === conversationId)
    : offerId
      ? deals.find((deal) => deal.offer?.id === offerId)
      : undefined;
  // A wide screen has room for both, so the newest deal opens by itself.
  const active = selected ?? (desktop && !conversationId && !offerId ? deals[0] : undefined);
  const activeConversation = active?.conversation ?? null;
  const contact = useContactPhone(activeConversation ? { conversationId: activeConversation.id } : null);
  const currentConversation = useRef(activeConversation?.id);
  currentConversation.current = activeConversation?.id;
  const query = search.trim().toLocaleLowerCase("sr");
  const shown = query ? deals.filter((deal) => `${deal.name} ${deal.summary}`.toLocaleLowerCase("sr").includes(query)) : deals;

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1200px)");
    const update = () => setDesktop(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    setInput("");
  }, [active?.key, userId]);
  const unreadConversationId = activeConversation && activeConversation.unread > 0 ? activeConversation.id : null;
  useEffect(() => {
    if (unreadConversationId) void markRead(unreadConversationId);
  }, [unreadConversationId, markRead]);
  const unreadOfferId =
    active?.offer && active.offer.recipient_id === userId && !active.offer.recipient_read_at ? active.offer.id : null;
  useEffect(() => {
    if (unreadOfferId) void updateOffer(unreadOfferId, "read");
  }, [unreadOfferId, updateOffer]);
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [activeConversation?.messages.length, active?.key, desktop]);
  const fullScreen = !desktop && Boolean(active);
  useEffect(() => {
    if (!fullScreen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [fullScreen]);

  const openDeal = (deal: Deal) =>
    router.push(deal.conversation ? `/messages?conversation=${deal.conversation.id}` : `/messages?offer=${deal.offer!.id}`, { scroll: false });
  const closeDeal = () => router.push("/messages", { scroll: false });

  async function handleSend() {
    const text = input.trim();
    const id = activeConversation?.id;
    if (!text || !id || sendingRef.current) return;
    sendingRef.current = true;
    setSending(true);
    const ok = await sendMessage(id, text);
    sendingRef.current = false;
    setSending(false);
    if (!ok) {
      toast.error("Poruka nije poslata. Proveri vezu i pokušaj ponovo.");
      return;
    }
    if (currentConversation.current === id) setInput("");
  }
  async function runBusy(work: () => Promise<void>) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    await work();
    busyRef.current = false;
    setBusy(false);
  }
  const startChat = (offer: TradeOffer) =>
    runBusy(async () => {
      const result = await openConversation(offer.id);
      if (!result.ok) return void toast.error(result.message);
      await refresh();
      router.replace(`/messages?conversation=${result.id}`, { scroll: false });
    });
  const withdraw = (offer: TradeOffer) =>
    runBusy(async () => {
      const result = await updateOffer(offer.id, "withdraw");
      if (!result.ok) return void toast.error(result.message);
      toast.success("Ponuda je povučena.");
    });
  const archive = () =>
    runBusy(async () => {
      if (!pendingArchive) return;
      if (!(await deleteConversation(pendingArchive.id))) return void toast.error("Razgovor nije arhiviran. Pokušaj ponovo.");
      closeDeal();
      setPendingArchive(null);
      toast.success("Razgovor je arhiviran.");
    });

  if (authReady && !isLoggedIn)
    return (
      <SignedOutPage
        heading="Poruke"
        title="Tvoje ponude i razgovori"
        description="Prijavi se da vidiš ponude za svoje automobile i razgovaraš sa vlasnicima."
        reason="Prijavi se da otvoriš poruke i ponude"
      />
    );
  const ready = authReady && mounted && offersReady;
  const currentError = error ?? offerError;
  const view = active && userId && (
    <DealView
      deal={active}
      userId={userId}
      busy={busy}
      contact={contact}
      input={input}
      onInputChange={setInput}
      sending={sending}
      onSend={() => void handleSend()}
      onStartChat={() => active.offer && void startChat(active.offer)}
      onArchive={() => setPendingArchive(activeConversation)}
      onWithdraw={() => setPendingCancel(active.offer)}
      scrollRef={scrollRef}
      onBack={desktop ? undefined : closeDeal}
    />
  );

  return (
    <section className="pb-6">
      <header className="app-page-header safe-top">
        <div className="app-container py-4">
          <h1 className="app-page-title text-app-primary">Poruke</h1>
        </div>
      </header>
      <div className="app-container pt-3 desktop:pt-5">
        {currentError && (
          <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-surface bg-elevated p-4 text-sm text-app-primary">
            <p>{currentError}</p>
            <button type="button" onClick={() => { void refresh(); void refreshOffers(); }} className="min-h-[44px] px-3 font-semibold text-brand-text">
              Pokušaj ponovo
            </button>
          </div>
        )}
        {!ready ? (
          <div role="status" aria-label="Učitavanje" className="h-80 animate-pulse rounded-xl bg-card-surface" />
        ) : !deals.length ? (
          <div className="flex flex-col items-center px-6 py-24 text-center">
            <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-elevated">
              <MessageCircle size={32} className="text-app-muted" />
            </div>
            <h2 className="text-base font-bold text-app-primary">Još nema poruka</h2>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-app-secondary">
              Ovde stižu ponude za tvoj auto i razgovori sa vlasnicima.
            </p>
            <Link href="/search" className="btn-primary text-[14px] mt-5 inline-flex min-h-[44px] items-center px-5">Pogledaj oglase</Link>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-surface bg-card-surface desktop:grid desktop:h-[calc(100dvh-13rem)] desktop:min-h-[560px] desktop:grid-cols-[380px_minmax(0,1fr)]">
            <aside aria-label="Poruke" className="min-h-0 overflow-y-auto border-surface desktop:border-r">
              {deals.length > 6 && (
                <label className="m-3 flex items-center gap-2 rounded-lg border border-surface bg-elevated px-3">
                  <Search size={17} className="shrink-0 text-app-muted" />
                  <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Ime ili auto" aria-label="Pretraži poruke" className="min-h-[44px] w-full min-w-0 bg-transparent text-[16px] text-app-primary outline-none placeholder:text-app-muted" />
                </label>
              )}
              {!shown.length && <p className="px-4 py-10 text-center text-sm text-app-muted">Nema rezultata pretrage.</p>}
              {shown.map((deal) => (
                <button
                  key={deal.key}
                  type="button"
                  onClick={() => openDeal(deal)}
                  aria-current={active?.key === deal.key ? "true" : undefined}
                  className={`flex w-full gap-3 border-b border-surface px-3 py-3.5 text-left last:border-b-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500 ${active?.key === deal.key ? "bg-brand-500/10" : "hover:bg-hover-surface"}`}
                >
                  <span className="flex h-16 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-elevated">
                    {deal.image ? <img src={deal.image} alt="" className="h-full w-full object-cover" /> : <CarFront className="text-app-muted" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-[16px] font-bold text-app-primary">{deal.name}</span>
                      <time className="shrink-0 text-xs text-app-muted">{formatTime(deal.updated)}</time>
                    </span>
                    <span className="mt-0.5 line-clamp-2 text-[14px] leading-snug text-app-secondary">{deal.summary}</span>
                    <span className="mt-1.5 flex items-center justify-between gap-2">
                      {deal.offer && (deal.offer.status !== "pending" || !deal.preview || !deal.conversation) ? (
                        <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${statusTone(deal.offer, userId!, ownerReplied(deal.offer, deal.conversation, userId!))}`}>{dealStatus(deal.offer, userId!, ownerReplied(deal.offer, deal.conversation, userId!))}</span>
                      ) : (
                        <span className={`truncate text-[14px] ${deal.unread ? "font-semibold text-app-primary" : "text-app-muted"}`}>{deal.preview}</span>
                      )}
                      {deal.unread > 0 && (
                        <span aria-label={`Novo: ${deal.unread}`} className="flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full bg-brand-500 px-1.5 text-[12px] font-bold text-on-accent">{deal.unread}</span>
                      )}
                    </span>
                  </span>
                </button>
              ))}
            </aside>
            <div className="hidden min-h-0 desktop:block">
              {desktop && (view || <p className="px-8 py-16 text-center text-sm text-app-muted">Ovaj razgovor više nije dostupan. Izaberi drugi iz liste.</p>)}
            </div>
          </div>
        )}
      </div>
      {!desktop && view}
      <BottomSheet open={Boolean(pendingCancel)} onClose={() => { if (!busy) setPendingCancel(null); }} title="Povući ponudu?">
        <p className="text-sm leading-relaxed text-app-secondary">
          Druga strana će videti da ponuda više nije aktivna. Poruke ostaju sačuvane.
        </p>
        <div className="mt-5 flex gap-3">
          <button type="button" disabled={busy} onClick={() => setPendingCancel(null)} className="min-h-[44px] flex-1 rounded-lg bg-elevated text-sm font-semibold text-app-primary">Odustani</button>
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              if (pendingCancel) await withdraw(pendingCancel);
              setPendingCancel(null);
            }}
            className="btn-primary text-[14px] flex-1 disabled:opacity-60"
          >
            Povuci ponudu
          </button>
        </div>
      </BottomSheet>
      <BottomSheet open={Boolean(pendingArchive)} onClose={() => { if (!busy) setPendingArchive(null); }} title="Arhivirati razgovor?">
        <p className="text-sm leading-relaxed text-app-secondary">
          Razgovor sa {pendingArchive?.ownerName} biće sakriven samo sa tvog naloga. Ponude ostaju sačuvane.
        </p>
        <div className="mt-5 flex gap-3">
          <button type="button" disabled={busy} onClick={() => setPendingArchive(null)} className="min-h-[44px] flex-1 rounded-lg bg-elevated text-sm font-semibold text-app-primary">Odustani</button>
          <button type="button" disabled={busy} onClick={() => void archive()} className="btn-primary text-[14px] flex-1 disabled:opacity-60">{busy ? "Arhiviram…" : "Arhiviraj"}</button>
        </div>
      </BottomSheet>
    </section>
  );
}
