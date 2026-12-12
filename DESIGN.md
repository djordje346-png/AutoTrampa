---
name: AutoTrampa landing
description: The public landing at / as a Sunday car market before dawn. App screens keep the semantic tokens in app/globals.css.
colors:
  asphalt: "#0B1628"
  asphalt-lit: "#12203A"
  lamp-orange: "#F58A38"
  lamp-orange-hover: "#E87A26"
  burnt-orange-text: "#A6521A"
  line-paint: "#E9EEF5"
  on-asphalt: "#B9C4D4"
  concrete: "#EDF0F4"
  poster-board: "#FFFFFF"
  ink: "#0B1628"
  ink-secondary: "#3F5068"
  receive-green: "#15803D"
  pay-red: "#DC2626"
  even-blue: "#2563EB"
typography:
  display:
    fontFamily: "Barlow Condensed"
    fontSize: "clamp(46px, 12vw, 88px)"
    fontWeight: 800
    lineHeight: 0.92
    letterSpacing: "-0.015em"
  headline:
    fontFamily: "Barlow Condensed"
    fontSize: "clamp(34px, 7vw, 52px)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Barlow Condensed"
    fontSize: "24px"
    fontWeight: 700
    lineHeight: 1.1
  figure:
    fontFamily: "Barlow Condensed"
    fontSize: "42px"
    fontWeight: 800
    lineHeight: 0.95
    fontFeature: "tnum"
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
  marker:
    fontFamily: "Caveat Brush"
    fontSize: "22px"
    fontWeight: 400
    lineHeight: 1
  stencil:
    fontFamily: "Barlow Condensed"
    fontSize: "24px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "0.08em"
rounded:
  board: "4px"
  plate: "6px"
  control: "12px"
  card: "16px"
spacing:
  section: "56px"
  section-wide: "88px"
  bay-inset: "12px"
components:
  button-primary:
    backgroundColor: "{colors.lamp-orange}"
    textColor: "{colors.asphalt}"
    rounded: "{rounded.control}"
    height: "52px"
    padding: "0 24px"
  button-primary-hover:
    backgroundColor: "{colors.lamp-orange-hover}"
    textColor: "{colors.asphalt}"
  windshield-sign:
    backgroundColor: "{colors.poster-board}"
    textColor: "{colors.ink}"
    typography: "{typography.marker}"
    rounded: "{rounded.board}"
  doplata-plate:
    backgroundColor: "{colors.receive-green}"
    textColor: "{colors.poster-board}"
    rounded: "{rounded.plate}"
  listing-card:
    backgroundColor: "{colors.poster-board}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
---

# Design System: AutoTrampa landing

## Overview

**Creative North Star: "The Sunday market before dawn."** The landing is the auto-pijaca at six in the morning: navy wet asphalt under orange lot lamps, painted bays, cars with a board behind the windshield saying what the owner would take, and one empty bay left for the visitor's car. Direct, local, a little handmade on the signs and disciplined everywhere else.

Anti-references: the classifieds-portal hero (a search box over a stock photo), the generic split hero, cream and serif, neon on black.

**Key characteristics:** asphalt bands alternate with cool concrete; painted lines are the structure; marker lettering lives only on signs; the doplata is always a semantic plate or figure.

## Colors

### Primary
- **Asphalt** (#0B1628): ground of the header, hero, steps and close. Always the brand navy.
- **Lamp orange** (#F58A38): the primary button, step numbers and the lamp glow. Never text on a light ground.

### Neutral
- **Concrete** (#EDF0F4): ground of the light sections. Cool, never cream.
- **Line paint** (#E9EEF5): bay lines and dashed empty bays on asphalt, 40–75% opacity.
- **Poster board** (#FFFFFF): signs and listing cards.
- **Burnt orange text** (#A6521A): orange for text and focus on light grounds.

### Named Rules
**The Plate Rule.** Doplata colours carry meaning only: green you receive, red you pay, blue even. Never orange, never decoration.
**The Lamp Rule.** Orange is light and action on asphalt; on concrete it appears only as burnt orange text, focus and hover.

## Typography

### Hierarchy
- **Display** (Barlow Condensed 800, clamp 46–88px, 0.92): hero headline only.
- **Headline** (Barlow Condensed 800, clamp 34–52px, 1.0): section titles. Body text below sits at least 20px down because the tight leading lets descenders hang.
- **Title** (Barlow Condensed 700, 24–26px): perks and steps.
- **Figure** (Barlow Condensed 800, 34–42px, tabular): doplata amounts on boards.
- **Body / Lead** (Barlow 400, 16 / 18px, 1.55, max 44–46ch).
- **Marker** (Caveat Brush 17–24px): sign lettering only, never headings or UI.
- **Stencil** (Barlow Condensed 800 caps, 0.08em): paint on asphalt ("Tvoje mesto") only.

## Layout

Mobile first, `.app-container` for width. Sections 56px vertical, 88px from 1024px. The hero ends with the market row: two bays on phones (empty bay with the button, one car), three from 720px. Body types scroll horizontally on phones and become a six-bay row from 900px. Steps are three bays separated by painted lines.

## Elevation & Depth

Flat ground with real cast shadows: cars drop a dark shadow onto the asphalt, boards a short soft one. Cards use one ambient shadow. No glass, no glow on text.

## Shapes

Boards 4px, plates 6px, controls 12px, cards 16px. Painted lines are 2–3px square-ended strokes.

## Components

- **Market row:** bays bounded by painted lines with a back line on top; a car cut-out with a windshield sign per bay.
- **Empty bay:** dashed paint outline inset 12px, stencil label, primary button; the outline turns lamp orange on hover and focus.
- **Windshield sign:** white board rotated about -3°, marker text, optional doplata plate.
- **Doplata board:** car name, marker note, big semantic figure with an arrow icon.
- **Listing card:** photo 16:10, name, price, city.

## Do's and Don'ts

- Do put the primary action inside an empty bay.
- Do keep every doplata in its semantic colour.
- Do mark example figures as examples.
- Don't use marker lettering outside signs.
- Don't use cream or warm paper grounds.
- Don't add grid-line or gradient-mesh backgrounds to the asphalt.
