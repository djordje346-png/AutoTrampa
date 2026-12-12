---
name: AutoTrampa landing
description: The public landing at / in a classic, serious marketplace style. App screens keep the semantic tokens in app/globals.css.
colors:
  navy: "#0B1628"
  orange: "#F58A38"
  orange-hover: "#E87A26"
  burnt-orange-text: "#A6521A"
  white: "#FFFFFF"
  tint: "#F5F7FA"
  line: "#DDE3EB"
  ink: "#0B1628"
  ink-secondary: "#43516A"
  ink-muted: "#5B6779"
  receive-green: "#15803D"
  pay-red: "#DC2626"
  even-blue: "#2563EB"
typography:
  display:
    fontFamily: "Barlow Condensed"
    fontSize: "clamp(40px, 9vw, 64px)"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "Barlow Condensed"
    fontSize: "clamp(30px, 6vw, 42px)"
    fontWeight: 700
    lineHeight: 1.05
  title:
    fontFamily: "Barlow Condensed"
    fontSize: "22px"
    fontWeight: 700
    lineHeight: 1.15
  body:
    fontFamily: "Barlow"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.55
  lead:
    fontFamily: "Barlow"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Barlow"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: 1.4
rounded:
  control: "10px"
  card: "14px"
  panel: "18px"
  band: "20px"
spacing:
  section: "56px"
  section-wide: "80px"
components:
  button-primary:
    backgroundColor: "{colors.orange}"
    textColor: "{colors.navy}"
    rounded: "{rounded.control}"
    height: "50px"
    padding: "0 22px"
  button-primary-hover:
    backgroundColor: "{colors.orange-hover}"
    textColor: "{colors.navy}"
  button-secondary:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "50px"
    padding: "0 22px"
  card:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
  doplata-plate:
    backgroundColor: "{colors.receive-green}"
    textColor: "{colors.white}"
    rounded: "8px"
  cta-band:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.white}"
    rounded: "{rounded.band}"
---

# Design System: AutoTrampa landing

## Overview

**Creative North Star: "The serious marketplace."** A tidy, trustworthy page at the craft level of AutoScout24 and mobile.de. The one product-specific move is the swap preview: your car and the car you want side by side, with the doplata label exactly as the app shows it.

Anti-references: themed visual worlds (a market, a contract, a poster wall), giant shouty headlines, cream grounds, neon.

**Key characteristics:** white and cool light-grey sections alternate; navy carries text, the header, footer and closing band; orange appears only on primary actions; thin borders and one soft shadow.

## Colors

### Primary
- **Navy** (#0B1628): text, header, footer, step numbers, closing band.
- **Orange** (#F58A38): primary buttons only.

### Neutral
- **White** (#FFFFFF) and **Tint** (#F5F7FA): alternating section grounds and photo wells.
- **Line** (#DDE3EB): 1px borders on cards, tiles and the preview.
- **Burnt orange text** (#A6521A): links, icons and focus on light grounds.

### Named Rules
**The Plate Rule.** Doplata colours carry meaning only, with the app's own wording: green "Doplata tebi", red "Tvoja doplata", blue "Ravna zamena". Never orange.
**The One Orange Rule.** Orange fills only the primary action; everywhere else on light grounds it is burnt orange text or an icon.

## Typography

### Hierarchy
- **Display** (Barlow Condensed 700, 40–64px, 1.0): hero headline only.
- **Headline** (Barlow Condensed 700, 30–42px, 1.05): section titles.
- **Title** (Barlow Condensed 700, 21–22px): steps, features, card names.
- **Body / Lead** (Barlow 400, 16 / 18px, 1.55, max 46–60ch).
- **Label** (Barlow 600, 13px): small roles such as "Tvoj auto".

## Layout

Mobile first inside `.app-container`. Sections 56px vertical, 80px from 1024px, alternating white and tint. Hero is two columns from 1024px (copy left, swap preview right). Body types scroll horizontally on phones and become six tiles from 900px. Listings are 2-up on phones and 4-up from 1024px.

## Elevation & Depth

Mostly flat: 1px borders define surfaces, one soft shadow on the swap preview and on hover.

## Shapes

Controls 10px, cards and tiles 14px, the preview 18px, the closing band 20px, step numbers fully round.

## Components

- **Swap preview:** two car photos on tint wells with role, name and year · price; a swap icon between; the doplata plate and one sentence below; "Primer" caption.
- **Body tile:** white bordered tile, car cut-out, condensed label; border darkens on hover.
- **Step:** bordered card with a round navy number.
- **Feature:** tinted icon square, title, text.
- **Listing card:** photo 16:10, name, price, city.
- **Closing band:** navy rounded band with headline, text and the primary button.

## Do's and Don'ts

- Do use the app's exact doplata wording on the landing.
- Do mark example figures as examples.
- Do keep orange for the primary action.
- Don't add themed backgrounds, textures or handwriting.
- Don't use cream or warm paper grounds.
- Don't set headlines heavier than 700 or larger than 64px.
