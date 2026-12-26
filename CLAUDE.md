# AutoTrampa

Serbian-language mobile-first web app for **swapping cars** (trampa/zamena), not selling them.
The whole product revolves around the price gap between your car and someone else's:
`diff = other.price - myCar.price` → *Ravna zamena* (even), *Vlasnik doplaćuje X* (they add cash),
or *Tvoja doplata X* (you add cash). Feed, search and the listing page all filter and label on
that number, and it comes from one place: `lib/trade.ts`.

## Status: Supabase core connected

Supabase Auth (email/password), profiles, user-owned cars, public listings, saved cars,
conversations/messages and car-image Storage are live integrations. `NEXT_PUBLIC_SUPABASE_URL`
and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are
required at runtime; the client is lazy so static pages can still build without them. Never put a
service-role or secret key in a `NEXT_PUBLIC_*` variable. Demo listing saves and feed preferences
remain local state.

## Public vs. signed-in

Browsing is public and server-rendered: the feed, Pretraga, Sačuvano and every `/car/[id]` render
real HTML so listings can be shared and indexed (`app/sitemap.ts`, `app/robots.ts`). The sitemap
lists real Supabase listings as well as demo ones and is rebuilt hourly. A listing page
resolves its car on the server, so a shared link carries that listing's own title and preview
image. Both depend on `NEXT_PUBLIC_SITE_URL` being set — without it the sitemap and every
`og:url`/canonical point at the fallback domain instead of the live one.

**SEO pages**: `/zamena-auta` and `/zamena-auta/[slug]` (`lib/seo.ts`) are city and brand pages
for searches like "zamena auta Beograd" or "zamena BMW", with hand-written Serbian copy per kind
(locative/genitive forms live in the data). Only the listed slugs exist (`dynamicParams = false`).
The home page carries WebSite/Organization JSON-LD; real listings carry `Car` JSON-LD with an
`Offer` for the stated value, demo listings only a breadcrumb.

**Šta mogu da dobijem** (`/zamena`, `app/zamena/SwapFinderClient.tsx`) is the public entry point:
a visitor types brand, model, year and a rough value, and sees every listing split into *Slična
vrednost* (within 1.000 € or 10 %), *Dobijaš doplatu* and *Doplaćuješ* (with a "mogu da doplatim"
cap). No account needed; the described car is kept in `lib/guest-car.ts` (localStorage
`autotrampa_guest_car`) and is never published. Without a garage car, the listing page and
Pretraga also compare against it, so the gap never disappears; offers still need a real car.
Brand keys in `lib/car-brands.ts` are stored identifiers (`Alfa`, `Land`): show them through
`brandLabel()`. Signed-in users without a guest car compare
against their selected garage car. The landing hero's primary button and the public header link
here.

**Ko traži moj auto** (`/zamena?prikaz=traze`, `lib/swap-seekers.ts`) turns the question round: owners whose
"Uslovi zamene" name this model or body style and whose top-up direction fits, with the gap on every card.
`get_swap_seekers` (`20261225090000_public_swap_seekers.sql`) returns only what each listing already shows
publicly, never an amount. The way in is `SeekersLink`, beside the car: above the feed when someone is looking, always in Garaža.
Until the function exists the tab and the links stay hidden.

`LegalPage` has two kinds: `legal` (terms, privacy: update date and operator line) and `guide`
(help, safety: no legal furniture). `/safety/ugovor` is a printable sample swap contract.

A phone number is optional everywhere. A traded or hidden garage car is never "my car"
(`isActiveCar`), and a traded one does not count toward `GARAGE_LIMIT`. Signed-in users with a garage
car are compared against it; a car typed on `/zamena` replaces it only for that tab (`isWhatIf`).
Deleting a listing keeps its conversations (`conversations.car_id` is nullable), and a "Preskoči"
counts for the garage car it was made with (`car_swipes.passed_for`); both need
`20261223180000_logic_fixes.sql`.

A heart only saves a listing. "Sviđa mi se" (which can open a chat) is its own labelled button on the
listing page and in Svajp. Without a garage car, "Ponudi zamenu" and "Sviđa mi se" open the add form on
the listing itself and then continue. The add form is prefilled from the described car (`guestCarStore`),
which is cleared once a car is added.

After sign-up, a password reset or a sign-in with an unconfirmed address, `components/CheckEmail.tsx` replaces the form
(address, inbox link, resend after 60 s). Sign-up for an existing address looks like success from Supabase but sends
nothing; `signUp` detects it by the empty `identities` list.

Sign-in is asked for at the moment an action needs an identity, never as a wall. `useAuth()`
exposes `requireAuth(reason)`: it returns true when the caller may proceed, otherwise it opens
`AuthOverlay` with that reason and returns false. Garaža, Poruke and Profil render `SignedOutPage`
instead of their content, and each of their page shells sets `robots: { index: false }` in
`metadata` (there are no per-route `layout.tsx` files).

Trade maths (the doplata label, the trade filters, the "best trade" sort) only appear when signed
in — without a car in the garage there is nothing to compare against. Signed-out visitors get a
CTA explaining what they are missing. Note these are gated on `authReady && isLoggedIn`, so the
server render is always the public variant.

**Google sign-in** (`components/GoogleSignInButton.tsx`): with `NEXT_PUBLIC_GOOGLE_CLIENT_ID` set, Google's
own button returns an ID token (`signInWithIdToken`), so Google names this site; every origin must be in the
OAuth client's authorized JavaScript origins. Without it, the Supabase redirect flow is used.

## Filters vs. preferences

With a garage car, "Koliko možeš da doplatiš?" in the filter sheet writes that car's saved budget
(`noTopUp`/`budget`), the same value "Uslovi zamene" edits; it is not a search filter. The counts
in the feed band count matches only, so they agree with "Prikaži N oglasa". Alternatives shown for
a sparse search never relax the price limit.
There is one filter panel, `components/SearchPanel.tsx`, used by the feed, Pretraga and Svajp
(`overlay`). Listing counts take their noun from `listingsWord()` in `lib/cars.ts`.

"Prvo oglasi u blizini" (`maxDistance`) orders, it never hides: listings within that many kilometres of the selected
garage car's city come first in the chosen sort, then `FarDivider` and the rest. It is not counted as a filter and is
hidden without a known city. Cards show the distance (`fromCity`).
`car_swap_preferences.radius_km` is always written as 550 so it no longer limits smart swaps.

Two different questions, kept apart on purpose:

- **Search filters** (`use-search-prefs`, localStorage, shared by the feed, Pretraga and swipe):
  what the user is looking at right now: brand, model, fuel, body, gearbox, price, year,
  displacement, sort. The feed and Pretraga on a phone unfold the same quick filters (`SearchPanel`)
  under "Pretraga i filteri"; they set these fields, so they are counted, saved and cleared like the rest.
- **Car preferences** (`use-preferences`, Supabase `car_swap_preferences`, **one row per garage
  car**): what the user would accept for the car they are offering: budget / no top-up / minimum
  cash received, trade direction, plus softer wishes (body styles, favourite models).
  Budget and trade direction are hard rules: `partitionByPreferences` in `lib/listing-ranking.ts`
  splits results into matching and "Van preferencija", and screens list the misfits last under
  their own heading instead of hiding them. The trade-direction bar edits the selected car's
  preference (`setTradeDirection`), never a filter; `SearchFilters.trade` is retired and always
  `'all'`.

Ordering is `rankListings` in the same file: an explicit sort (price, year) is honoured as chosen;
the default "Najbolja zamena" is one weighted score (value gap, favourite model, distance, body style), ties keeping newest first. Do not reintroduce chained sorts, where the
last sort silently overrides the earlier ones.

New accounts start with an empty Supabase garage. `useGarage().selectedCar` is **null** in that
state — it deliberately does not fall back to the demo cars in `DEFAULT_GARAGE_CARS`. Those are
unreferenced seed data kept as a yardstick for realistic listings; using one as the comparison car
made every listing show a confident "Tvoja doplata 2.000 €" derived from a car the user does not
own. Consumers must guard instead: `tradeAware` in the feed, `showTrade` on Pretraga/Sačuvano, and
a "dodaj svoj auto" prompt where the comparison would have been.

**Signed-in feed top** (`components/feed/FeedToolbar.tsx`): your car with its value and "Uslovi
zamene", search and sort, then four counts by who pays the difference. Those counts filter the grid
only (`toneFilter` in `use-feed-state`), are not saved and leave Svajp alone; the saved trade
preference lives in "Uslovi zamene". There is no feed sidebar.
`ViewSwitch` (Lista / Svajp) sits above the grid and in Svajp's header; neither navigation has a Svajp entry,
and a new match is counted in the Poruke badge.

## Stack

Next.js 15.5 App Router · React 18 · TypeScript strict · Tailwind + shadcn/ui (47 primitives in
`components/ui`, all unused except `sonner`) · lucide-react · sonner for toasts. Generated from the
bolt.new `nextjs-shadcn` template (`.bolt/`), deployed to **Vercel** (Next.js is auto-detected;
`netlify.toml` and `@netlify/plugin-nextjs` are leftovers from an earlier host).

Commands: `npm run dev` · `npm run build` · `npm run build:check` · `npm run typecheck` ·
`npm run lint`. No test suite. `build` runs `typecheck` first via `prebuild`, and
`next.config.js` no longer ignores ESLint during builds, so a type or lint error fails the deploy
instead of shipping.

## State: one store per concern

`lib/persistent-store.ts` is the spine. `createPersistentStore(key, initial, revive?)` returns a
module-level value plus a subscriber set; `usePersistentStore(store)` subscribes a component and
returns `[value, ready]`. Every screen that reads the same store sees the same value — that is the
point, because the app used to keep three separate copies of the saved-listing list.

Hydration rule: `get()` returns the SSR-safe `initial` until a mounted component calls `hydrate()`
from an effect, so the first client render always matches the server. Screens gate
localStorage-dependent UI on the `ready`/`mounted` flag.

| Hook | Key(s) | Holds |
|---|---|---|
| `use-auth` | Supabase Auth | email/password session; sign-in prompt uses `createMemoryStore` |
| `use-user` | Supabase `profiles` | current account profile; phone is private by RLS |
| `use-garage` | Supabase `cars`, `autotrampa_selected_car` | own cars + selected car; RLS and a database trigger enforce ownership and the three-car limit |
| `use-marketplace` | Supabase `cars` + `lib/cars.ts` | public DB listings (newest 300) mixed with demo listings; phone numbers are never selected |
| `use-saved` | Supabase `saved_cars` + `autotrampa_saved` | authenticated real listings; demo listing ids stay local |
| `use-messages` | Supabase `conversations`, `messages` | participant-only conversations and messages; per-user archive. Polls only where `{ poll: true }` is passed (Poruke); the footer subscribes for the badge without a timer |
| `use-preferences` | Supabase `car_swap_preferences` (one row per garage car) + `profiles` | per-car budget, no top-up, min received, trade direction, body styles, favourite models; `phoneAfterMatch` lives on the profile |
| `use-search-prefs` | `autotrampa_search_prefs` | search filters + sort, shared by feed, Pretraga and swipe |
| `use-theme` | `autotrampa_theme` | light/dark (also set pre-paint by an inline script) |

`lib/storage.ts` wraps localStorage for demo preferences/messages/saves. `lib/image.ts` downsizes
photos in the browser; `lib/car-images.ts` uploads them into the owner's folder in the public
`car-images` bucket. The SQL migration grants owners upload/delete access to that folder only.

`lib/car-row.ts` is the single mapper from a `public.cars` row to an app object (`rowToCar` for
public listings, `rowToGarageCar` for the owner's own car, plus `CAR_ROW_COLUMNS`). Both hooks used
to carry their own copy, so every new column had to be added twice. Anything not in the row — the
signed-in user's own phone number, for instance — is layered on by the hook that queried.

Invariants worth keeping:
- `selectedCar` is `null` when the garage is empty, and the UI must say "add your car" rather than
  compute a doplata. Never substitute a demo car.
- Any screen that subtracts `selectedCar.price` must run only when `selectedCar` exists.
- `GARAGE_LIMIT` is enforced in `use-garage`, not by hiding a button.
- Garage listings copy only public owner name/city/rating. Phone numbers stay in `profiles` and are
  not returned to anonymous clients.
- Garage mutations return a typed result; callers surface failures to the user.

## Layout

```
app/layout.tsx            metadata, viewport, manifest, pre-paint theme script
middleware.ts             refreshes the Supabase auth cookie, fails open
components/AppShell.tsx   children + Footer + Toaster + on-demand AuthOverlay
components/AuthOverlay.tsx  sign-in as an interruption, opened by requireAuth
components/SignedOut.tsx    placeholder for the personal screens
app/page.tsx              server shell for /: fetches recent listings, Suspense fallback
                          is the full public landing (the only HTML crawlers see)
app/FeedClient.tsx        feed entry: landing vs. signed-in feed, composes components/feed/*
components/feed/use-feed-state.ts  all feed state, derived lists and handlers; the parts
                          (FeedHeader, FeedNotices, FeedFilterSheet, FeedSwipeView,
                          FeedGrid) render from its returned `FeedState`
app/<route>/page.tsx      server shell: metadata + robots, renders the client view
app/<route>/*Client.tsx   the client view (SearchClient, GarageClient, …)
app/car/[id]/page.tsx     server shell: resolve the listing (demo seed OR Supabase),
                          generateStaticParams + per-listing metadata + 404
app/car/[id]/CarDetail.tsx  the client view, receives an already-resolved car
components/CarForm.tsx    add/edit form — renders its own full-screen portal,
                          so never wrap it in a sheet. Steps live in
                          components/car-form/ (StepVehicle, StepListing, StepPhotos);
                          pure options/validation/conversion in lib/car-form.ts
components/BottomSheet.tsx    Escape, backdrop, scroll lock, focus
components/TradeOfferSheet.tsx  the offer flow, shared by feed/search/saved/detail
components/ProfileEditSheet.tsx  edits private profile fields and refreshes public owner labels
lib/cars.ts | car-brands.ts | equipment.ts | labels.ts   seed and reference data
```

Every route is a small server `page.tsx` (metadata + `robots`) rendering a `'use client'` view. Do
**not** add a pass-through nested `layout.tsx` for this — on Next 13.5 (where this was found) a layout that merely
returns `children` breaks the RSC client manifest and the route fails to prerender, which is why
the metadata lives on the page shells. The demo listings are statically generated from
`MARKETPLACE_CARS`.

`app/car/[id]` has two kinds of listing and must serve both: seeded demo cars, and real cars in
Supabase that users add at any moment. So it keeps `dynamicParams` **true** and decides the 404
itself — [`lib/listings.ts`](./lib/listings.ts) looks the id up on the server (demo seed first,
then an anonymous read-only Supabase client using the same public `CAR_ROW_COLUMNS` projection),
and the page calls `notFound()` when nothing matches. Setting `dynamicParams = false` here would
404 every listing that is not in the seed, i.e. every link a user shares to their own car, because
a user-created id can never appear in `generateStaticParams` at build time. `revalidate = 60` is
what makes a brand-new listing shareable without a rebuild.

`components/AppShell.tsx` owns the app's single `<main id="sadrzaj">` (the skip-link target), so
route views must use `<section>`/`<div>` and must not repeat that id.

## Conventions

- **Styling**: use the semantic utilities from `app/globals.css` — `bg-app`, `bg-card-surface`,
  `bg-elevated`, `hover:bg-hover-surface`, `border-surface`, `text-app-primary/-secondary/-muted`,
  `text-brand-text`, `text-tone-positive/-negative/-info/-warn`, `.glass`,
  `.safe-top/.safe-bottom`. They are backed by `--surface-*` / `--text-*` / `--tone-*` vars and are
  what makes light mode work; hardcoded `zinc-*`/`slate-*` (and adding `dark:text-zinc-*` on top of
  a semantic token) breaks it. The accent is **orange** `#F58A38` (`brand-500`, `--primary`) with `--brand-hover` for hover;
  orange means "press this". `--control` (selected chips, tabs, toggles) is navy, blue in dark mode, so
  "selected" never looks like the action; on the navy band the selected count is a white tile. `brand-400` is an alias of `--brand-text`, which is dark
  burnt-orange in light mode and the brand orange in dark, so never use `brand-500` for text on a
  light surface. The dark brand band (header, footer) uses `bg-brand-dark`,
  `border-brand-dark`, `text-brand-dark-primary/-secondary`; no hex values in class names.
  Trade badges: green = you receive, red = you pay, blue = even; never the brand orange.
  The 400-level state colours
  (`emerald-400`, `rose-400`, `sky-400`) wash out on white — use the `.text-tone-*` helpers instead,
  which swap to a readable value per theme. `text-white` is fine on an image overlay, nowhere else.
- **Type and buttons**: 12, 14, 16, 18, 20, 24 and 30px only, nothing under 12. `btn-primary` is flat; 16px text at 48px and
  taller, 14px below. Native lists use `.select-chevron`. Toasts come from `lib/toast.ts`: errors stay until closed.
- **Words**: „Doplata tebi“, „Tvoja doplata“, auto (not vozilo/automobil in labels), vrednost (not cena), € (not EUR).
- **Motion**: the `motion-*` classes and `--ease-*` curves at the end of `app/globals.css`. Presses use the
  `scale` property (not `transform`), sheets use `motion-sheet` over `app-scrim`, hover styles only apply with
  a real pointer. No `transition-all`, no scroll reveals, nothing much over 300ms.
- **Language**: everything the user reads is Serbian (Latin). Data keeps English keys
  (`BodyType`, `FuelType`, `Transmission`) because they are identifiers used in filters and
  storage — render them through `lib/labels.ts`.
- **Numbers**: `formatEuro` and `formatKm` from `lib/cars.ts`. Never call a bare
  `toLocaleString()` — it resolves differently on the Node server than in the browser and shows up
  as a hydration mismatch.
- **Layout width**: every page header and every page body uses `.app-container` (and sticky headers
  use `.app-page-header` with the container inside it, so the background stays full-bleed while the
  title lines up with the content below). Never re-state `max-w-*` or horizontal `px-*` per screen —
  a divergence there is what makes a header look off-centre against its cards. Vertical padding
  stays per screen. The grid in `components/feed/FeedGrid.tsx` is the reference implementation.
- **Overlays**: `CarForm` is `z-[95]`, under `AuthOverlay` and toasts, so its errors stay visible. Anything irreversible asks through
  `components/ConfirmDialog.tsx`. Auth errors go through `lib/auth-errors.ts`, never raw. `ScrollMemory` (AppShell) puts "nazad" back where the list was left.
- **No context providers**: state is module-level stores, by design.
- **Tailwind is 3.3**: the numeric `min-h-10/11/12` utilities do not exist there (added in 3.4) and
  silently do nothing. Use `min-h-[40px]`/`[44px]`/`[48px]` for touch targets.

## Supabase setup

Copy `.env.example` to `.env.local`, set the Supabase URL and publishable key, and configure Auth
URL Configuration with the site URL plus the `/auth/update-password` redirect for localhost and
production. Apply the SQL in `supabase/migrations/` before using the app. The live database schema
already has `profiles`, `cars`, `saved_cars` and `conversations`; the migration aligns its policies,
adds car display/image fields and configures Storage. Don't reintroduce public profile reads because
the profile table contains phone numbers.

**Trade lifecycle** (`20261208010000_trade_lifecycle_reports_limits.sql`): `cars.status` is
`active` or `traded`. In the UI an offer is a message: `startOfferChat` writes it into the chat, there
are no accept/decline buttons (the statuses remain for old offers), and listings show only the number
of active offers (`get_offer_count`). Marketplace queries (`use-marketplace`, `fetchRecentListings`) select only
active cars; a traded car keeps its `/car/[id]` page with a "Zamenjen" notice and takes no offers.
Owners toggle it in Garaža (`setCarStatus`); a trigger closes that car's pending offers. Offers go
`pending` → `accepted` / `declined` / `withdrawn`; an accepted offer can still open its chat.
Triggers cap offers at 20 per sender per 24 h and messages at 60 per 10 min (`RATE_LIMITED`).
`listing_reports` is insert-only for users (one per user and car); the operator reads it in the
Supabase dashboard.

**Moderation** (`20261212200000_listing_moderation.sql`): `cars.status` can also be `hidden`. RLS
hides such a listing from everyone but its owner (Garaža shows a notice), offers to and from it are
closed, and owners cannot hide or un-hide. Three reports from different users hide a listing
automatically; the operator hides or restores one by editing `cars.status` in the dashboard.

**E-mail notifications** (`20261212210000_email_notifications.sql` + `app/api/notify/route.ts`):
triggers on `trade_offers` (new offer, accepted, declined) and `messages` call `/api/notify` through
`pg_net` with only `{ kind, id }`; the route loads the row with the service-role key, honours
`profiles.email_notifications` (Profil → Privatnost), throttles message e-mails to one per
conversation per 30 minutes (`email_notification_log`) and sends through Resend. URL and secret are
Vault secrets `notify_url` / `notify_secret`; without them the triggers do nothing. Server env:
`NOTIFY_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, optional `NOTIFY_FROM` — never
`NEXT_PUBLIC_*`.

**Monitoring**: `@vercel/analytics` and `@vercel/speed-insights` in `app/layout.tsx` (enable both in
the Vercel project). Browser errors and error boundaries post to `/api/client-error`, which logs them
as `[client-error]` in the Vercel runtime logs.

`car_swap_preferences` and the `find_smart_swaps` RPC were created in the live project outside this
folder; `20261208000000_car_swap_preferences_and_smart_swaps.sql` records them verbatim from the live
schema (idempotent), so a database rebuilt from `supabase/migrations/` has them too. Any later change
to either belongs in a new migration, not in the dashboard.

`middleware.ts` is the only server-side session code: it refreshes the Supabase auth cookie on
navigation so a stale cookie cannot make the first server render look anonymous. It fails open (any
error just serves the request) because the client-side session is what every screen actually reads,
and it runs on all routes except static assets. Nothing may be inserted between
`createServerClient` and `getUser()` in it — the refreshed cookies have to reach the response first —
and `config.matcher` must keep excluding `_next/static`, `_next/image` and the metadata routes.

`profiles` is written only through the column grants (`id, name, city, phone` for insert;
`name, city, phone` for update) restored by
`20261009124608_restrict_profiles_write_columns.sql`. `rating`, `trade_count` and `verified` are
server-owned: RLS restricts which row a client may write but never which columns, so a table-level
`grant update` would let a user award themselves a 5.0 rating and the verified badge. Keep any new
profile write inside that column list.
