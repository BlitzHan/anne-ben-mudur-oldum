---
name: "Anne Ben Müdür Oldum"
description: "Modern Tycoon Dashboard design system for an AVM flagship technology retail simulation with dual-edge KPI telemetry, Canvas2D portraits, and a live isometric Three.js store stage."
colors:
  aura-blue: "#2563EB"
  aura-blue-hover: "#1D4ED8"
  aura-blue-bar: "#3B82F6"
  aura-blue-ink: "#60A5FA"
  emerald-good: "#34D399"
  amber-warn: "#FBBF24"
  coral-danger: "#F87171"
  crimson-danger: "#EF4444"
  series-staff: "#38BDF8"
  series-customer: "#F59E0B"
  series-hq: "#A78BFA"
  series-finance: "#10B981"
  audit-lavender: "#C4B5FD"
  slate-ground: "#111827"
  slate-surface: "#182132"
  slate-card: "#1F2937"
  slate-card-hover: "#263244"
  slate-border: "#374151"
  slate-border-hover: "#4B5563"
  slate-border-subtle: "#2B3544"
  ink-primary: "#F9FAFB"
  ink-body: "#E5E7EB"
  ink-muted: "#9CA3AF"
  pure-white: "#FFFFFF"
typography:
  display:
    fontFamily: "Manrope, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "clamp(36px, 5vw, 54px)"
    fontWeight: 800
    lineHeight: 1.04
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Manrope, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "clamp(24px, 2.8vw, 30px)"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Manrope, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "21px"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Manrope, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "15px"
    fontWeight: 500
    lineHeight: 1.5
    letterSpacing: "normal"
  label:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "normal"
rounded:
  sm: "6px"
  md: "8px"
  ctrl: "10px"
  choice: "12px"
  card: "14px"
  pill: "999px"
spacing:
  xs: "8px"
  sm: "10px"
  md: "12px"
  lg: "14px"
  xl: "16px"
  2xl: "18px"
  3xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.aura-blue}"
    textColor: "{colors.pure-white}"
    typography: "{typography.body}"
    rounded: "{rounded.ctrl}"
    padding: "0 20px"
    height: "46px"
  button-primary-hover:
    backgroundColor: "{colors.aura-blue-hover}"
  button-secondary:
    backgroundColor: "{colors.slate-surface}"
    textColor: "{colors.ink-primary}"
    typography: "{typography.body}"
    rounded: "{rounded.ctrl}"
    padding: "0 20px"
    height: "46px"
  button-secondary-hover:
    backgroundColor: "{colors.slate-card-hover}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink-muted}"
    typography: "{typography.body}"
    rounded: "{rounded.ctrl}"
    padding: "0 20px"
    height: "46px"
  button-ghost-hover:
    backgroundColor: "{colors.slate-surface}"
    textColor: "{colors.ink-primary}"
  icon-button:
    backgroundColor: "{colors.slate-card}"
    textColor: "{colors.ink-muted}"
    rounded: "{rounded.ctrl}"
    width: "40px"
    height: "40px"
  choice-button:
    backgroundColor: "{colors.slate-surface}"
    textColor: "{colors.ink-primary}"
    typography: "{typography.body}"
    rounded: "{rounded.choice}"
    padding: "12px 14px"
    height: "58px"
  choice-button-hover:
    backgroundColor: "{colors.slate-card-hover}"
  kpi-card:
    backgroundColor: "{colors.slate-card}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.card}"
    padding: "12px 14px 10px"
  decision-card:
    backgroundColor: "{colors.slate-card}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.card}"
    padding: "24px 26px"
  status-pill:
    backgroundColor: "{colors.slate-card}"
    textColor: "{colors.ink-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "6px 12px"
  input-text:
    backgroundColor: "{colors.slate-ground}"
    textColor: "{colors.ink-primary}"
    typography: "{typography.body}"
    rounded: "{rounded.ctrl}"
    padding: "0 14px"
    height: "44px"
---

# Design System: Anne Ben Müdür Oldum

## Overview

**Creative North Star: "The Live Store Command Deck"**

*Anne Ben Müdür Oldum* treats retail branch management as a crisp, high-contrast command deck. Every surface sits on a disciplined dark slate stack framed by 1px structural hairlines, leaving zero room for drop-shadow clutter or noisy decoration. Aura Blue anchors interactive affordances and brand identity, while high-legibility semantic accents and tabular monospace telemetry surface store fragility at a glance.

The experience balances two real-time storytelling layers side by side: a live isometric Three.js Aura Store diorama on the left that shifts lighting, shopper density, and physical upgrade fixtures in response to game state, and a character-led decision card on the right featuring cel-shaded Canvas2D portraits and tactile A/B/C response rows. The interface rejects the earlier warm-cream paper-and-ink back-office memo look as well as generic translucent glassmorphism.

**Key Characteristics:**
- Dark slate tonal hierarchy (`slate-ground` → `slate-surface` → `slate-card` → `slate-card-hover`) separated by crisp 1px borders (`slate-border` and `slate-border-subtle`).
- Zero CSS `box-shadow` elevation across the entire 2D interface; depth is conveyed through tonal stepping, hairline framing, and real-time Three.js lighting inside the 3D viewport.
- Dual-edge KPI meters where both `0` and `100` carry explicit crimson danger endcaps (`crimson-danger`), paired with smooth cubic-bezier bar transitions and difficulty-gated hover previews.
- Geometric sans (`Manrope`) for Turkish (`tr-TR`) headlines and prose paired with `JetBrains Mono` (`tabular-nums`) for weeks, scores, budgets, and telemetry badges.
- Responsive command deck that scales from a `1260px` two-column desktop cockpit down to a compact one-handed mobile stack (`<= 639px`) with collapsible 3D viewport.

## Colors

A dark slate foundation (`slate-ground`) gives semantic telemetry and Aura Blue interactive accents sharp figure-ground separation without competing glow.

### Primary
- **Aura Blue** (`colors.aura-blue`): Primary interactive fill for primary CTA buttons, `A`/`B`/`C` option badges, active segmented controls, focus outlines, caret color, and hover/preview borders.
- **Aura Blue Hover** (`colors.aura-blue-hover`): Pressed/hover state fill for primary buttons and shop purchase actions.
- **Aura Blue Bar** (`colors.aura-blue-bar`): Default healthy fill for KPI progress tracks, Aura Store 3D trim emissive lighting, and brand icon border accents.
- **Aura Blue Ink** (`colors.aura-blue-ink`): Readable light-blue foreground for brand icon marks, hover stat-preview dots, leaderboard scores, difficulty tags (`normal`), talent point counters, and achievement toast headings.

### Secondary
- **Emerald Good** (`colors.emerald-good`): Positive stat deltas (`+N`), met monthly goal progress and labels, positive effect badges, unlocked achievement/talent states, easy difficulty tag, completion badge, and positive budget total.
- **Amber Warn** (`colors.amber-warn`): Caution KPI bar fill (`<= 28` or `>= 78` on main bars; `<= 30` or `>= 78` in monthly review bars), campaign pills/banners (`black_friday`, `new_year`), top leaderboard `#1` rank, talent prerequisite warnings, and `warm` character portrait ring.
- **Coral Danger** (`colors.coral-danger`): Warning KPI card border and value color (`<= 20` or `>= 85`), negative stat deltas (`-N`), negative effect badges, missed monthly goals, `hard` difficulty tag, form error state, and `stressed`/`urgent` portrait rings.
- **Crimson Danger** (`colors.crimson-danger`): Warning KPI bar fill (`<= 20` or `>= 85`), explicit `0` and `100` danger endcaps on every KPI track, and 3D emergency lighting (`night_robbery` / danger state).
- **Telemetry Series** (`colors.series-staff`, `colors.series-customer`, `colors.series-hq`, `colors.series-finance`): Dedicated 4-line end-of-run SVG progression chart colors and Three.js hover-preview mood lighting—Sky Blue for `Personel` (`staff`), Amber for `Müşteri` (`customer`), Violet for `Bölge` (`hq`), and Emerald for `Kasa` (`finance`).
- **Audit Lavender** (`colors.audit-lavender`): Foreground accent for the `Merkez Denetimi` (`audit`) campaign pill and banner title.

### Neutral
- **Slate Ground** (`colors.slate-ground`): Root viewport background (`body`), overlay backdrop (`overlay-screen`), progress track wells, input fields, effect badge wells, and icon well backgrounds.
- **Slate Surface** (`colors.slate-surface`): Secondary surface layer used inside secondary buttons, choice buttons, radio cards, achievement/talent list items, active upgrade tags, campaign strips, and the 3D viewport canvas backing.
- **Slate Card** (`colors.slate-card`): Primary elevated container background for KPI cards, decision cards, status pills, icon buttons, modal panels, and achievement toasts.
- **Slate Card Hover** (`colors.slate-card-hover`): Interactive hover background for secondary buttons, choice buttons, KPI previewing cards, radio cards, and available talent cards.
- **Hairline Border** (`colors.slate-border`) & **Subtle Divider** (`colors.slate-border-subtle`): Primary 1px structural borders (`slate-border`) around cards, buttons, pills, and inputs; lighter 1px internal dividers (`slate-border-subtle`) beneath the topbar, speaker header, modal headers, ledger rows, and SVG chart grid lines. Hovering buttons shifts borders to `slate-border-hover`.
- **Ink Ramp** (`colors.ink-primary`, `colors.ink-body`, `colors.ink-muted`, `colors.pure-white`): High-contrast off-white (`ink-primary`) for headings, values, and controls; soft neutral (`ink-body`) for long-form event descriptions, rules prose, and ending summaries; muted gray (`ink-muted`) for secondary metadata, timestamps, hints, and ghost button text; pure white (`pure-white`) for text inside solid Aura Blue buttons and `A`/`B`/`C` badges.

### Named Rules
**The Dual-Edge Danger Rule.** Every KPI track renders crimson endcaps (`crimson-danger`) at both `0` and `100`, shifting the card into caution (`amber-warn` at `<= 28` or `>= 78`) and warning (`coral-danger` / `crimson-danger` at `<= 20` or `>= 85`) at either extreme.

**The Blue-Action / Semantic-Telemetry Rule.** Reserve `aura-blue` and `aura-blue-ink` for player actions, focus states, and brand framing; never paint arbitrary decorative chrome in green, amber, violet, or red outside their assigned stat, campaign, or danger/success meanings.

## Typography

**Display Font:** `Manrope` (weights 700, 800; fallback `-apple-system, BlinkMacSystemFont, sans-serif`)
**Body Font:** `Manrope` (weights 500, 600, 700; fallback `-apple-system, BlinkMacSystemFont, sans-serif`)
**Label / Telemetry Font:** `JetBrains Mono` (weights 400, 600; fallback `ui-monospace, SFMono-Regular, monospace`, `font-variant-numeric: tabular-nums`)

**Character:** Tight, assertive geometric sans headlines (`-0.03em` to `-0.02em` tracking) paired with crisp tabular monospace numbers that stay rock-steady as weekly telemetry and TL budgets update.

### Hierarchy
- **Display** (`800`, `clamp(36px, 5vw, 54px)`, line-height `1.04`, tracking `-0.03em`): Welcome screen hero headline (`.hero-title`); drops to `clamp(28px, 3.6vw, 38px)` on ending summary modals (`.hero-title.compact`).
- **Headline** (`800`, `clamp(24px, 2.8vw, 30px)`, line-height `1.2`, tracking `-0.02em`): Active decision card event title (`.event-title`); scales to `20px` on small mobile (`<= 639px`).
- **Title** (`800` / `700`, `21px` modal/briefing headers, `18px` topbar brand title, `15px–16px` panel/analytics headings, tracking `-0.02em` to `-0.01em`): Section and panel titles.
- **Body** (`500`–`600`, `15px` base, `16px` event narrative capped at `62ch` and hero lead capped at `46ch`, line-height `1.5`–`1.6`): Event descriptions, rules, choice option labels (`15px`, weight `600`, line-height `1.38`), and modal copy.
- **Label / Telemetry** (`JetBrains Mono` `600`, `12px`, `tabular-nums`): Date/week counter, `0`/`100` bar caps, `A`/`B`/`C` key badges (`13px`), effect pills, campaign tags, leaderboard ranks/scores, uppercase category pills (`letter-spacing: 0.04em`), and SVG axis ticks (`10px`).

### Named Rules
**The Tabular Telemetry Rule.** Every numeric counter, date (`Ay X, Hafta Y`), budget (`₺`), delta (`+N`/`-N`), and rank (`#1`) applies `.mono` (`JetBrains Mono` with `font-variant-numeric: tabular-nums`) so live updates never cause horizontal jitter.

**The Readable Prose Cap Rule.** Long-form narrative copy is constrained in measure (`62ch` on `.event-desc`, `46ch` on `.hero-lead`) at `1.6` line-height in `ink-body` / `ink-muted` for rapid scanning between decisions.

## Layout

The application uses an edge-to-edge dark viewport (`#app`, `min-height: 100vh`) containing a centered command shell (`.game-shell`, `max-width: 1260px`, padding `14px 24px 20px`, vertical gap `14px`) plus full-screen overlays (`.overlay-screen`) for the command center welcome menu, monthly review/shop, endings, quick rules, and confirmation dialogs.

- **Top Utility Bar (`.topbar`):** Flex row with `12px` gap and `1px solid` `slate-border-subtle` bottom divider—brand mark + title left, `.topbar-pills` (`Ay X, Hafta Y · N / 48`, `Müdür · Şube · Zorluk`, `Rekor`) center, and four `40px` square `.icon-btn` actions right.
- **Four-Column KPI Strip (`.kpi-strip`):** CSS Grid `repeat(4, minmax(0, 1fr))` with `12px` gap holding equal-width dual-edge meters (`Personel`, `Müşteri`, `Bölge`, `Kasa`).
- **Two-Column Stage (`.stage-grid`):** CSS Grid `minmax(320px, 40%) minmax(0, 1fr)` with `16px` gap. Left column (`.stage-left`) stacks the Three.js 3D store viewport (`16/10` aspect, `min-height: 220px`, `max-height: 310px`), active monthly goal panel, and installed upgrades strip. Right column holds the full-height `.decision-card` with `.choices-wrap` anchored via `margin-top: auto`.
- **Overlay Shells (`.overlay-shell`):** Centered containers capped at `980px` (default welcome/setup/lists), `1040px` (`.wide` two-column monthly report `1fr 1.05fr` and ending analytics `1fr 1.05fr`), and `460px` (`.narrow` quick rules and confirm dialogs).
- **Responsive Breakpoints:**
  - `<= 959px` (Tablet): `.kpi-strip` switches to `repeat(2, minmax(0, 1fr))`; `.stage-grid`, `.welcome-grid`, `.monthly-layout`, and `.ending-layout` collapse to `1fr`; `.store-3d-host` switches to `16/9` (`max-height: 220px`).
  - `<= 639px` (Mobile): Shell padding tightens to `10px 12px 20px` (`gap: 10px`), `.topbar-pills` wraps to row 3 (`order: 3; width: 100%`), `#toggle-3d-btn` becomes visible (`Gizle` / `3D Göster`), `.store-3d-host` compacts to `128px` fixed height, `.portrait-wrap` shrinks from `68px` to `50px`, `.kbd-hint` hides, `.choice-effects` wraps underneath `.option-text` (`padding-left: 40px`), and `.modal-actions` stacks vertically (`column-reverse`).

## Elevation & Depth

This design system uses **strictly flat tonal layering with 1px structural borders**—there are **zero CSS `box-shadow` declarations** anywhere in `src/style.css`.

Depth is established by stepping surfaces across four dark slate tiers from `slate-ground` (`#111827`) up to `slate-card-hover` (`#263244`), reinforced by `1px solid` borders in `slate-border` and `slate-border-subtle`. Full-screen overlays either replace the ground (`slate-ground`) or dim the stage with `rgba(11, 16, 27, 0.86)` (`.modal-dim`) while setting `inert` and `aria-hidden="true"` on `#game-shell`. Inside the 3D viewport (`src/store3d.js`), Three.js uses an orthographic isometric camera (`frustum = 6.2`, `PCFSoftShadowMap` at `1024x1024`) with ambient, directional key, blue rim, and dynamic mood point lighting.

### Named Rules
**The Zero-Shadow Surface Rule.** Never apply CSS `box-shadow` to cards, buttons, modals, or toasts; communicate hierarchy and hover lift through stepped slate fills (`slate-surface` → `slate-card` → `slate-card-hover`) and border color shifts (`slate-border` → `slate-border-hover` or `aura-blue`).

**The Three-Step Slate Stack Rule.** Keep wells and recessed tracks on `slate-ground`, nested interactive rows on `slate-surface`, and outer primary containers on `slate-card`.

## Shapes

- **Corner Radius Scale:** Outer panels and cards use `14px` (`--radius-card`); decision choice buttons and achievement toasts use `12px`; primary/secondary/ghost buttons, icon buttons, radio cards, text inputs, segmented wrappers, and list items use `10px` (`--radius-ctrl`); `A/B/C` option labels, icon wells, shop buy buttons, and fallback grid cells use `8px`; compact toggles and talent cost tags use `6px`; status pills, category tags, progress tracks, upgrade tags, and custom scrollbars use `999px` (`--radius-pill`).
- **Circular Portrait Disc:** Character portraits sit inside a `68px × 68px` (`50px × 50px` on mobile `<= 639px`) circular frame (`border-radius: 50%`) backed by a `160 × 160` HiDPI Canvas2D cel-shaded geometric portrait (`src/portraits.js`) and framed by a `2px` mood-reactive ring (`mood-neutral`: `slate-border`, `mood-stressed`/`mood-urgent`: `coral-danger`, `mood-warm`: `amber-warn`, `mood-alert`: `aura-blue`).
- **Unified Stroke Iconography:** All UI, stat, upgrade, and talent icons (`src/icons.js`) share a `24 × 24` SVG viewBox with `fill="none"`, `stroke="currentColor"`, `stroke-width="1.75"`, `stroke-linecap="round"`, and `stroke-linejoin="round"`.

## Components

### Buttons
Clean, flat tactile buttons with `0.15s ease` color transitions and a `1px` downward press (`transform: translateY(1px)` on `:active`).
- **Shape:** `10px` radius (`--radius-ctrl`); `46px` min-height (`40px` `.compact`, `28px` `.compact-btn`, `40px × 40px` `.icon-btn` or `34px × 34px` on mobile).
- **Primary (`.btn-primary`):** `aura-blue` fill and `1px` border, `pure-white` `15px` bold label, `0 20px` padding; shifts to `aura-blue-hover` on hover.
- **Secondary (`.btn-secondary`):** `slate-surface` fill, `1px solid` `slate-border`, `ink-primary` text; shifts to `slate-card-hover` and `slate-border-hover` on hover.
- **Ghost (`.btn-ghost`):** Transparent fill, `1px solid` `slate-border`, `ink-muted` text; shifts to `slate-surface` fill, `ink-primary` text, and `slate-border-hover` on hover.
- **Focus:** Universal `:focus-visible` `2px solid` `aura-blue` outline with `2px` offset.

### Dual-Edge KPI Metric Cards
Four equal-width status cards (`.kpi-card`) communicating two-sided game-over danger (`0` and `100`).
- **Shape:** `14px` radius card with `12px 14px 10px` padding (`8px 10px 7px` on mobile); `10px`-tall `999px`-rounded track with `3px × 12px` crimson (`crimson-danger`) endcaps at `-1px` left and right, plus a `3px × 14px` `ink-primary` position marker.
- **States:** Default healthy fill (`aura-blue-bar`), caution (`amber-warn` at `<= 28` or `>= 78`), warning (`crimson-danger` fill + `coral-danger` border & value at `<= 20` or `>= 85`), hover preview (`.previewing`: `aura-blue` border + `slate-card-hover` fill + magnitude dot in `.stat-indicator`), and transient delta indicator (`+N`/`-N` fading over `1400ms`).
- **Motion:** Bar width and marker position animate over `0.42s cubic-bezier(0.22, 1, 0.36, 1)`.

### Decision Card & Tactical Choice Buttons
Primary narrative surface (`.decision-card`) pairing a speaker header with 2–3 keyboard-accessible options (`A`/`B`/`C` or `1`/`2`/`3`).
- **Speaker Header (`.speaker-row`):** Circular `68px` Canvas2D portrait (`160×160` buffer, 11 named characters + `Mağaza` emblem) with mood ring, speaker name, uppercase monospace category pill (`.category-pill`), and role subtitle, separated by `1px solid` `slate-border-subtle`.
- **Choice Buttons (`.choice-btn`):** `58px` min-height (`50px` on mobile), `12px` radius, `slate-surface` fill with `slate-border`; shifts to `slate-card-hover` + `aura-blue` border on hover/focus. Leads with a `30px × 30px` `8px`-radius `aura-blue` letter badge (`A`, `B`, `C`), bold `15px` option text, and difficulty-accurate `.effect-badge` pills (`easy`: green/red arrow + stat + `6px`/`10px` dot; `normal`: neutral stat + `6px`/`10px` dot; `hard`: neutral stat name only; never numeric deltas).
- **Motion:** Enters with `cardIn` (`0.28s cubic-bezier(0.22, 1, 0.36, 1)`, `translateY(8px)` → `none`); exits via `.slide-left` / `.slide-right` (`0.22s ease`, `±18px` horizontal slide + opacity fade).

### Isometric 3D Aura Store Stage
Live Three.js WebGL diorama (`.store-viewport-card`, `src/store3d.js`) framed like a telemetry module, with a 2×2 schematic fallback (`.store3d-fallback`) if WebGL fails.
- **Architecture & Actors:** Isometric cutaway room with illuminated `AURA` signage, recessed glass entrance doors, checkout counter with POS screen, two oak/aluminum demo tables with glowing devices, wall shelves, 2 staff actors (speed scaled by `stats.staff`), and `2`–`8` shopper actors (count scaled by `stats.customer`; `0` on `night_robbery`, `1` on `mall_blackout`).
- **Physical Upgrades:** Toggles 7 dedicated 3D props live (`coffee_machine`, `charging_station`, `security_cams`, `heavy_duty_ac`, `smart_lighting`, `vr_experience`, `ergonomic_chairs`).
- **Atmospheric Priority States:** Smoothly lerps (`0.08` factor) mood point light, ambient light, and wall trim emissive color in strict priority order: `mall_blackout` (dim deep blue `0x1D4ED8`) → `night_robbery` (crimson `0xEF4444`) → `ac_broke` (overheated orange `0xF97316`) → `anyDanger` (`<=20` or `>=85`, crimson `0xEF4444`) → seasonal campaigns (`black_friday` amber, `new_year` violet, `audit` bright clinical white `0xF8FAFC`) → `hoverStat` preview tint (`staff`/`customer`/`hq`/`finance`) → default Aura Blue (`0x3B82F6`).
- **Interaction & Motion:** Horizontal pointer drag rotates yaw within `[-0.34, 0.34]` rad; option selection triggers a vertical spring bounce (`triggerDecisionPulse`); `prefers-reduced-motion: reduce` freezes idle yaw float and actor walking.

### Left-Column Telemetry Panels & Monthly Shop Ledger
- **Goal & Upgrades Panels (`.panel-card`):** `14px` radius cards (`14px 16px` padding) displaying `6px` progress tracks (turning `emerald-good` when met) and pill-shaped `.active-upgrade-tag` chips with `14px` SVG icons.
- **Monthly Shop Ledger (`.shop-item`):** Flat list rows separated by `1px solid` `slate-border-subtle` (no nested card borders), pairing a `36px` `.item-icon-box` with upgrade details and a `96px`-min-width `8px`-radius monospace `.shop-buy-btn`.

### Inputs, Segmented Controls, Charts & Modals
- **Text Input (`.name-input-row input`):** `44px` height, `10px` radius, `slate-ground` fill, `slate-border` stroke; shifts border to `aura-blue` on focus or triggers `coral-danger` + `nameShake` (`±4px` over `0.3s`) when empty.
- **Segmented Control (`.segmented`):** 3-column radio group inside `slate-ground` pill-well (`3px` padding, `10px` radius); active option fills `aura-blue` with `pure-white` text at `7px` inner radius.
- **Radio Cards (`.radio-card`):** `10px` radius `slate-surface` cards using `:has(input:checked)` to highlight with `aura-blue` border and `rgba(59, 130, 246, 0.08)` tint.
- **End-of-Run SVG Chart (`.chart`):** `180px`-tall 4-polyline chart (`2.2px` stroke) over `slate-border-subtle` horizontal grid lines (`0`, `25`, `50`, `75`, `100`) and `10px` monospace ticks.
- **Accessibility & Reduced Motion:** Open overlays apply `inert` and `aria-hidden="true"` to `#game-shell`, restore focus on close (`openConfirm`/`closeConfirm`, quick rules), support `A/B/C`, `1/2/3`, `M`, and `Escape`, and honor `@media (prefers-reduced-motion: reduce)` by disabling all CSS animations/transitions and 3D idle/actor loops.

## Do's and Don'ts

### Do:
- **Do** use the stepped dark slate stack (`slate-ground` → `slate-surface` → `slate-card` → `slate-card-hover`) with 1px `slate-border` / `slate-border-subtle` dividers to separate UI layers.
- **Do** mark both `0` and `100` danger caps in `crimson-danger` on every dual-edge stat gauge and apply `.mono` (`JetBrains Mono` with `tabular-nums`) to all numbers, dates, budgets, and telemetry badges.
- **Do** preserve difficulty-accurate choice hints (`easy`: arrow + stat + dot size; `normal`: neutral stat + dot size; `hard`: stat name only) and never expose raw numeric deltas on option buttons.
- **Do** pair `inert` + `aria-hidden="true"` on `#game-shell` whenever any modal/overlay opens and respect `prefers-reduced-motion: reduce` in both CSS and Three.js animation loops.
- **Do** render UI icons through the unified `1.75px` stroke `24×24` SVG set and character portraits through the `160×160` Canvas2D disc pipeline with mood rings.

### Don't:
- **Don't** add CSS `box-shadow` drop shadows, glowing neon-purple glassmorphism, or warm-cream paper/stamp memo styling anywhere in the interface.
- **Don't** use `aura-blue` for passive status indicators or mix semantic telemetry colors (`series-staff`, `series-customer`, `series-hq`, `series-finance`, `emerald-good`, `amber-warn`, `coral-danger`) into unrelated buttons or borders.
- **Don't** wrap monthly shop ledger rows or ending stat rows in heavy inner card boxes when `1px solid` `slate-border-subtle` dividers already establish clean rhythm.
- **Don't** hardcode unscaled text measures beyond `62ch` on narrative cards or strip keyboard shortcuts (`A/B/C`, `1/2/3`, `M`, `Escape`) and `:focus-visible` rings.
