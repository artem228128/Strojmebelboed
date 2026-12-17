---
name: Strojmebelboed — design system
version: 1.0
description: >-
  Calm, material-first interface for a digital bespoke furniture company. Warm paper ground,
  walnut-black ink, oak as the single accent, a classical serif for headings and a neutral
  sans for everything you read or touch. The furniture (live 3D, decors, real UI) is the
  picture on every screen; the chrome stays quiet.
sources: >-
  Own system. Structure of this file follows the DESIGN.md convention (tokens → components →
  rules) seen in VoltAgent/awesome-design-md; no brand's colours, type or components were copied.
  Build rules from tasteskill (Leonxlnx/taste-skill) and Vercel Web Interface Guidelines.

colors:
  paper:      "#f8f5ef"   # page ground
  cream:      "#efe8dd"   # alternate section ground (surface)
  white:      "#fffdf9"   # cards, fields, the 3D stage
  ink:        "#1c1814"   # text, primary buttons
  muted:      "#6b6256"   # secondary text (4.9:1 on paper)
  line:       "#e2d9cb"   # hairlines, field borders
  oak:        "#a5774a"   # accent: numerals, focus ring, active marks (never body text on paper)
  oak-dark:   "#7a5431"   # accent as text / hover (5.6:1 on paper)
  walnut:     "#241c16"   # brand band + footer ground
  walnut-2:   "#2f251d"   # surface inside the band
  on-walnut:  "#f3ece2"
  on-walnut-muted: "#b5a796"
  ok:         "#4d6b45"
  warn:       "#9a5b1e"
  error:      "#9c3b2b"

typography:
  display: { family: "Cormorant Garamond", weight: 500, tracking: "-0.01em", leading: 1.02 }
  text:    { family: "Inter", weight: 400, leading: 1.55, numerals: "tabular in tables and prices" }
  scale:
    h1:    "clamp(44px, 4.4vw + 12px, 84px)"
    h2:    "clamp(34px, 2.4vw + 14px, 56px)"
    h3:    "22px / Inter 500"
    lead:  "clamp(17px, .4vw + 15px, 20px)"
    body:  "16px"
    small: "14px"
    label: "12px / Inter 500 / uppercase / 0.14em"
  rules:
    - Both faces carry Latin and Cyrillic (NL, EN, ES, RU).
    - Headings in sentence case, `text-wrap: balance`; paragraphs `text-wrap: pretty`.
    - One serif per heading; never serif body text, never sans display.

spacing: [4, 8, 12, 16, 24, 32, 48, 64, 96, 128]
layout:
  wrap: "max-width 1280px, side gutter 20px (phone) / 32px (tablet) / 40px (desktop)"
  grid: "12 columns, 24px gap"
  section: "padding 120px top / 96px bottom at 1440; 80 / 64 on a phone"
  header: "64px, sticky, paper at 88% with blur, hairline bottom"

radius:
  sm: 6px    # buttons, fields, chips
  md: 12px   # cards, panels
  lg: 20px   # the 3D stage on inner pages
  rule: "One scale. No pills except the language switch segment."

elevation:
  rest: "none — separation by ground change and hairlines"
  hover: "0 18px 40px -24px rgba(28,24,20,.35) and translateY(-2px)"

motion:
  enter: "hero words and stage rise 12px + fade, 700ms, cubic-bezier(.2,.7,.2,1), once on load"
  hover: "cards lift 2px; buttons darken; links draw an underline; 160–220ms"
  press: "buttons scale .98"
  reduced: "prefers-reduced-motion: no enter, no lift, 3D auto-rotate off"
  never: "scroll reveals, parallax, tilt, carousels, timed tabs"

components:
  button-primary:   "ink ground, paper text, radius sm, 48px tall (40 small), Inter 500 15px; hover oak-dark"
  button-secondary: "transparent, ink text, 1px ink/25 border, same size; hover border ink"
  button-on-walnut: "on-walnut ground, walnut text"
  link:             "ink text, underline drawn from left on hover (oak-dark)"
  card:             "white ground, 1px line, radius md, padding 28–32; linked card lifts on hover"
  field:            "white, 1px line, radius sm, 44px; focus 2px oak ring; label above, 12px uppercase"
  stage:            "3D canvas on white/cream, no shadowed box on the home hero (the product stands on the ground)"
  decor-swatch:     "square, radius sm, the decor colour with a soft grain, name + supplier code under it inside the card"
  numeral:          "Cormorant 500 oak, used for steps 01–06"
  ui-fragment:      "real app UI (AI request → configuration chips → price) drawn as live HTML, never a screenshot"

rules:
  - The product leads: every page shows furniture (3D) or the material (decors) or the real tool (configurator UI).
  - One accent (oak). Status colours only for checks in the configurator.
  - Buttons: a verb and an object. One primary action per screen.
  - Headings name a thing (wardrobes, decors, price, process); the h1 names the category and the market.
  - No captions under visuals, no invented reviews, figures or clients.
  - No VIYAR or any supplier logo anywhere; suppliers appear only as material codes.
  - Focus visible everywhere (2px oak ring, offset 2px). Tap targets ≥ 44px.
---

# Strojmebelboed — how it should feel

A quiet workshop showroom. Warm paper, dark walnut, the smell of oak. Nothing shouts; the
furniture is lit and everything else steps back.

## Pages

| Page | Lead visual | Ground rhythm |
|---|---|---|
| Home | the wardrobe in 3D, big, on the page ground | paper → cream → walnut band (AI) → paper (decors) → cream (process) → walnut close + footer |
| Configurator | the 3D stage (lg radius) + control panel | paper |
| Collections | three presets in 3D, one per card | paper |
| Studio | form beside a short process list | paper / cream |
| Account | project list cards | paper |

## Do / don't

- Do: hairlines, generous space, tabular prices, decor codes in small caps.
- Do: 3D auto-rotate only in the hero, and stop it under reduced motion.
- Don't: gradients, glass, drop-shadow stacks, rounded-full buttons, emoji, violet, stock photos passed off as our work.

---

## Revision 2 (2026-12-17): closer to VIYAR, styled after legitdelivery.com.ua

The site moved from the warm serif look to a neutral catalogue look, at the client's request.

- **Ground and surfaces.** Page #f6f6f4, product tiles #ecebe7 (photos sit on them with `mix-blend-multiply`), white cards #ffffff with no borders. Dark surfaces are #111111 (hero, AI block, closing block, footer, header pill). Ink #0f0f0f, muted #6e6e6b. The oak #b0814f stays as the only accent: logo, bullet dots, 3D. Status colours: ok #2f8f46, sale #e5484d.
- **Type.** Inter only. Display headings are weight 500 with tight tracking (-0.045em), as on legitdelivery; no serif.
- **Shape.** Radius 12 / 20 / 28 px. Buttons, chips, the search field and pagination are pills (999px). `.btn-arrow` is a pill ending in a round arrow that turns on hover.
- **Header.** A thin utility bar (location, call, delivery, projects, languages), then a floating dark pill that sticks to the top. It holds the logo, a white **Catalogue** button that opens a VIYAR-style mega menu (sections left, subcategories and a photo right, loaded from `/api/catalog/sections`), a search field, links, and the cart pill with its count.
- **Catalogue.** Section chips with counts under a large title with a superscript count; filters in a white card; product cards are grey photo tiles with a stock badge, a 2-line name, brand · code, a bold price and a round black "+" button.
- **Home.** Dark rounded hero with the rotating 3D wardrobe, three service cards with ↗ (VIYAR's fronts/stone/metal row), catalogue sections with photos, an "In stock now" strip, then paths, AI, decors, values, process, close — each block a rounded card inside the page margins rather than a full-bleed band.

## Revision 3 (2026-12-17): name and logo

The site is now **Strojmebelboed**. The wordmark is lowercase Inter 600, tracking -0.03em: `strojmebel` in ink (white on dark), `boed` in oak. The mark is an oak rounded square (radius 11 of 40) holding a white "S" drawn as a shelving unit: three shelves joined by alternate side panels, 4-unit board strokes with square ends. The mark alone is the site icon (`src/app/icon.svg`); `LogoMark tile={false}` draws the S without the tile in `currentColor`.
