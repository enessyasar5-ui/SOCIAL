# Design Tokens — Atla!

Use these tokens as the default UI contract for any frontend work.
Source of truth in code: `frontend/src/index.css` (CSS variables) and `frontend/src/lib/brand.ts` (plain hex for Google Maps etc.).
Figma: "Atla! — Marka & Logo" (logo set, palette, in-app color usage).

**Never hardcode hex colors in components.** Use `var(--…)` in Tailwind classes (`bg-[var(--ana)]`), or `BRAND.*` where CSS variables cannot be used (map markers/polylines).
The old cream/terracotta palette (`#F9F6F0`, `#D96C4A`, `--kiremit`, `--adacayi`) is retired — do not reintroduce it.

## Brand

- Name: **Atla!** (logo: "Atla" + exclamation mark whose stem is a location pin)
- Logo files: `frontend/src/assets/brand/` (`atla-logo.svg` light bg, `atla-logo-koyu.svg` dark bg, `atla-logo-siyah.svg`, `atla-logo-beyaz.svg`, `atla-ikon.svg`), component `<Logo koyu? />`
- Favicon / app icon: `frontend/public/favicon.svg`, `frontend/public/app-icon.svg`

## Typography

- Headings (`h1`, `h2`, `.font-baslik`): **Bricolage Grotesque** (600–800), letter-spacing −2%
- Body/UI: **Onest** (400–700)
- Loaded from Google Fonts in `frontend/index.html`

## Color usage rule (important)

- Green (`--ana`) covers roughly **10%** of a screen: primary button, active tab/chip, route line, positive state.
- **Do not paint large surfaces green.** Structure is carried by ink (`--baslik`) on neutral stone/white.
- Sun yellow (`--vurgu`) has ONE meaning: **gain / opportunity** — points (Nexo Puan, `+N` rewards), discounts ("%50 indirim"), scarcity ("Son 3 yer"), new-request counters, passenger-intent map dots. ~3–5% of a screen.
  - Always a small filled pill/dot with `--vurgu-yazi` (ink) text. Never yellow text on white, never a yellow button, never large yellow surfaces.
  - Green = "act / go"; yellow = "don't miss this". "Full / Dolu" is neutral ink, not a brand color.
- Text on a `--ana` background: `text-[var(--ana-yazi)]`. Green text/icons: `text-[var(--ana-metin)]`. The green itself is identical in light and dark mode; do not introduce a lime/yellow-green for dark mode.

## Light theme — "Taş" (`:root`)

| Token | Value | Use |
|---|---|---|
| `--zemin` | `#F2F2EE` | page background, inset surface inside cards |
| `--kart` | `#FFFFFF` | card surface |
| `--kenar` | `#E3E3DD` | borders, dividers |
| `--baslik` | `#1B2116` | primary text (ink) |
| `--altmetin` | `#6B6F66` | secondary text |
| `--ana` | `#557A2B` | brand green — primary action |
| `--ana-yazi` | `#FFFFFF` | text on `--ana` |
| `--ana-metin` | `#557A2B` | green text / icons (use this, not `text-[var(--ana)]`) |
| `--ikincil` | `#3F5C1F` | deep olive — savings/carbon metric, secondary emphasis |
| `--vurgu` | `#F2B33D` | sun yellow — small highlights |
| `--vurgu-yazi` | `#1B2116` | text on `--vurgu` |

## Dark theme — "Gece" (`.dark-mode`, also `.corporate`)

Surfaces are neutral black/graphite; all color comes from the green (and yellow) accents.

| Token | Value |
|---|---|
| page bg (`--koyu-zemin` / `--corp-bg`) | `#0C0D0C` (neutral black — no olive tint) |
| `--kart` | `#171917` |
| `--zemin` (inset) | `#111211` |
| `--kenar` | `rgba(255,255,255,0.09)` |
| `--baslik` | `#F1F3EF` |
| `--altmetin` | `#9CA09A` |
| `--ana` | `#557A2B` (same green as light — brand consistency) |
| `--ana-yazi` | `#FFFFFF` |
| `--ana-metin` | `#9DBB77` (lighter tint of the same green, readable on dark) |
| `--ikincil` | `#5E7F3A` |
| `--corp-accent` (bottom nav in corporate mode) | `#1F221F` |

## Map colors (`BRAND` in `lib/brand.ts`)

- Route / pickup (B) / stops: `ana` `#557A2B`
- Destination / work (H, İ): `murekkep` `#1B2116`
- Origin / home (E): `amber` `#B7790A`
- You / driver live position: `ikincil` `#3F5C1F`
- Passenger intents: `vurgu` `#F2B33D`
- Inactive pin: `pasif` `#A3A79C`; alternative route: `alternatif` `#9AA092`
- Car color swatches (beyaz, kırmızı, …) are real car colors — not brand tokens.

## Product tone

- Warm, natural (Aegean olive), friendly
- clear and calm — not flashy
- operationally trustworthy
