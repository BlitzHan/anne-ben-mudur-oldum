# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Vite 5 + Vanilla ES Modules + Three.js (preserving `src/engine.js`, `src/events.js`, `src/shop.js`, `src/talents.js`, `src/sound.js`, and Supabase REST leaderboard; full UI rebuild from scratch).

## Users

Turkish web and mobile gamers (casual/commute mobile players and desktop players equally prioritized) who enjoy humorous, relatable retail and workplace decision-management games.

## Product Purpose

*Anne Ben Müdür Oldum* puts the player in charge of an AVM flagship technology store (**Aura Store**) for 1 year (12 months / 48 weeks). Success means delivering a lively, high-energy, tactile game experience with expressive character portraits, living store atmosphere (including a reactive Three.js 3D scene), and crisp dual-edge stat clarity—replacing the current dry back-office paper and receipt UI.

## Positioning

Reigns-inspired two-sided danger (hitting **0 OR 100** on Staff, Customer, HQ, or Cash ends the run—except HQ = 100 after week 24 with all other stats >= 40 triggers Regional Manager promotion), set in Turkish AVM tech retail with 11 recurring characters (including Mom calling from home, tracking a hidden `flags.anne` relationship that shapes the ending), 87 events (65 two-option, 22 three-option), 3 seasonal campaigns (Black Friday, Yılbaşı, Genel Merkez Denetimi), monthly goals/TL budget/13 upgrades, 9 achievements, and 6 talents.

## Operating Context

Played equally on mobile (one-handed touch) and desktop (full-stage layout). Sessions run 5–15 minutes per career. All UI copy is Turkish (`tr-TR`, full diacritics `ğüşıİöç`).

## Capabilities and Constraints

- Must preserve `src/engine.js` rules, seeded RNG, `npm run sim`, all 87 events (supporting both 2-option and 3-option cards cleanly), all 11 characters, 3 store profiles (`new_store`, `old_store`, `near_hq`), 3 difficulties (`easy`, `normal`, `hard`) with difficulty-based hint visibility rules (never show exact numeric deltas on choices), monthly review + 1-upgrade/month shop (`src/shop.js`), 9 achievements, 6 talents with reset (`src/talents.js`), Web Audio SFX (`src/sound.js`), end-of-run 4-line SVG progression chart, and Supabase leaderboard + localStorage fallback (keep existing localStorage keys: `high_score_points`, `aura_unlocked_achievements`, `aura_talent_points`, `aura_unlocked_talents`, `game_leaderboard`).
- Must integrate **Three.js** meaningfully into the game atmosphere (e.g., living 3D Aura Store stage/diorama/lighting/props reacting to stats, upgrades, campaigns, and hover/decision states) while maintaining smooth performance on mobile and graceful fallback if WebGL is unavailable.
- Deploy target: GitHub Pages (`vite.config.js` `base: '/anne-ben-mudur-oldum/'`).

## Brand Commitments

- User explicitly chose the **Category Standard · Modern Tycoon Dashboard** direction (`canon.png` reference): dark slate surfaces (`#111827` / `#1F2937`), crisp hairline borders (`#374151`), electric Aura blue (`#3B82F6`), high-contrast geometric sans + tabular monospace telemetry, executed at full craft fidelity with zero irony.
- Rejects the incumbent warm-cream paper/ink/red-stamp back-office memo aesthetic.
- Must feel like a lively, expressive, tactile modern tycoon game with custom character portraits and a reactive 3D Three.js Aura Store viewport.

## Evidence on Hand

Real game data in `src/events.js` (87 Turkish events, 11 named characters), `src/shop.js` (13 upgrades), `src/talents.js` (6 talents), `src/engine.js` (full rules & scoring), `src/sound.js` (Web Audio synth). No existing character portraits exist yet—they will be generated/authored during the asset phase.

## Product Principles

1. Two-sided danger (0 and 100) must be immediately legible at a glance on every stat gauge.
2. Characters and their weekly dilemmas lead the stage; stats and store atmosphere frame and react to them.
3. Choices (2 or 3 options) feel tactile, snappy, and crystal-clear on both thumb (mobile) and mouse/keyboard (desktop), honoring difficulty-based hint visibility.
4. The Three.js 3D world serves gameplay feedback (lighting, store energy, campaigns, installed upgrades) rather than distracting from readability.
