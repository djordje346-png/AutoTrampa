# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: private car owners in Serbia who want a different car without first selling their own, and without going through a car dealer who buys it cheap. They browse on their phone, often in the evening, comparing what their car could become. Secondary: auto-placevi (used-car lots) that list cars and accept trades. Both list cars and both make offers.

## Product Purpose

AutoTrampa (autotrampa.rs) is a marketplace for swapping cars (trampa / zamena), not selling them. An owner adds their own car once; every other listing is then shown relative to it: the price gap tells them whether it is an even swap (*Ravna zamena*), whether the other owner adds cash (*Vlasnik doplaćuje X*) or whether they do (*Tvoja doplata X*). Owners make trade offers and agree the deal directly with each other in chat.

Success for the landing page: a visitor understands within seconds that this is about swapping, not selling, and adds their own car (the primary action). Browsing listings is the secondary path.

## Positioning

Every listing carries a doplata label computed against the visitor's own car. Classic classifieds (Polovni automobili, Kupujem prodajem) show a price; AutoTrampa shows what the swap would cost or pay you. Swipe review of candidates, matches, and a direct deal without a middleman.

## Operating Context

Mobile-first. Serbian (Latin script) throughout. Listings come from real users (Supabase) plus seeded demo cars. Sign-in is asked only when an action needs it; browsing is public and indexed.

## Capabilities and Constraints

- Free to use, no commission, the deal happens directly between owners.
- Up to three cars per garage; per-car swap preferences (budget, trade direction, radius, body styles, favourite models).
- Feed with swipe mode and classic grid; search by brand, model, fuel, body, gearbox, price, year.
- Trade offers (pending / accepted / declined / withdrawn), chat, saved listings.
- Next.js App Router on Vercel; landing is server-rendered and must stay indexable.

## Brand Commitments

- Name and logo: autotrampa.rs (existing logo asset) stays.
- Orange (#F58A38) and navy (#0B1628) stay.
- Fonts stay: Barlow (body) and Barlow Condensed (display).
- Doplata colours are fixed semantics: green = you receive cash, red = you pay, blue = even swap. Never orange for these.
- Copy is plain, direct Serbian; no "Tinder za automobile" framing in the product copy.
- Standing preference (chosen after a themed "auto-pijaca" landing read as unserious and cheap): a conventional, serious, tidy look at the craft level of the big European car marketplaces (AutoScout24, mobile.de). No themed or playful visual worlds.

## Evidence on Hand

- Real newest listings from the database (some are the owner's own test listings, which must not be touched or removed).
- Cut-out car photos in `public/images/landing/` and body-type photos in `public/images/body/` (Unsplash / Pexels, free to use).
- No user counts, testimonials, press or ratings: do not show figures or invent social proof until the database grows.

## Product Principles

1. Swap, not sale: every screen answers "what would this trade cost me?".
2. Your car first: the product becomes useful the moment the visitor adds their car, so the landing leads there.
3. Ask for an account only when an action needs it.
4. Direct between people: no middleman, no commission.
5. Honest numbers: no invented figures or claims.

## Accessibility & Inclusion

WCAG AA contrast, visible keyboard focus, 44px touch targets, reduced-motion respected.
