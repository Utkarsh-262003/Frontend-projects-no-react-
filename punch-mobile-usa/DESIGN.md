# Punch Mobile USA — design system

Every page must look like it came from the same hand. Read this before writing a page.

## Stack

- Next.js 16 App Router, React 19, TypeScript, plain CSS (global tokens in `app/globals.css` + CSS Modules per page/component). No Tailwind, no UI kits, no icon libraries.
- Frontend only. All "backend" behaviour lives in `lib/store.tsx` (React context persisted to localStorage). Nothing is sent anywhere.
- `page.tsx` files are **server components** that export `metadata` and render client components. Put `"use client"` only in the interactive component files.
- `useSearchParams()` must sit under a `<Suspense>` boundary (static export rule), or read `window.location.search` in an effect.
- Route params are async in Next 16 (`params: Promise<{...}>`). Prefer query strings + client components for this demo.

## Tone

Technical, confident, plain-spoken. Short sentences. No hype words ("seamless", "elevate", "unleash", "revolutionary"). No emoji. Never invent numbers, customer counts, reviews, ratings or testimonials. All prices come from `lib/data.ts` (sample data). When something is simulated, say so in small print (`.notice` or `.field__hint`), once, not on every element.

Use typographic punctuation: ’ “ ” — … in copy.

## Tokens (always reference by name — no raw hex, no raw font-family)

| Token | Use |
|---|---|
| `--ink` `--ink-2` `--ink-3` `--ink-4` | dark surfaces, dark rules |
| `--paper` `--paper-0` `--paper-2` `--paper-3` | light surfaces (paper-0 = cards/fields, paper-3 = rules) |
| `--fog` / `--stone` | muted text on ink / on paper |
| `--punch` | THE accent. Primary buttons, a live dot, a punched hole. Keep under ~5% of any screen. |
| `--punch-deep` | accent text on paper (`.accent-text`) |
| `--ok` `--warn` `--bad` (+ `-deep` variants for paper) | status only |
| Contextual: `--bg --fg --fg-muted --line --surface --field-bg --accent-text --ok-text --warn-text --bad-text` | **Use these in components** so they work on paper and inside `.on-ink` |
| Fonts: `--font-display` (Archivo, expanded 112–125%, weight 750–850), `--font-body` (Instrument Sans), `--font-mono` (JetBrains Mono — labels, numbers, IDs) |
| Space: `--s-1`…`--s-10` = 4 8 12 16 24 32 48 64 96 128 px. Never off-scale values. |
| `--radius` 6px (controls), `--radius-lg` 14px (panels/tickets) |
| Motion: `--fast` 120ms, `--mid` 240ms, `--ease-out`. Name properties in `transition` (never `transition: all`). Every keyframe needs a `prefers-reduced-motion` path (a global rule already shortens all animations; still don't make meaning depend on motion). |

Contexts: page background is paper. Wrap a dark band in `className="on-ink"` and every contextual token flips. `on-paper-2` is the shifted light band.

## Global classes (in `app/globals.css`)

- Layout: `.wrap` (max 1280 + gutters), `.wrap--narrow`, `.section`, `.section--tight`, `.rule`, `.stack`, `.stack-lg`
- Type: `.display`, `.h1`, `.h2`, `.h3`, `.lede`, `.prose`, `.eyebrow` (mono caps label), `.mono`, `.num` (tabular), `.muted`, `.small`, `.accent-text`
- Buttons: `.btn` + `.btn--primary` (punch, one per view ideally) / `.btn--solid` (fg on bg) / `.btn--quiet` / size `.btn--lg` `.btn--sm` / `.btn--block`. Arrow icon: `<Icon name="arrow" className="arrow" />`. Loading: `aria-busy="true"` adds a spinner. Disabled: `disabled`.
- Links: `.link` (underlined, arrow-friendly)
- Forms: `.field` > `.field__label` + `.input|.select|.textarea` + `.field__hint` / `.field__error`; `.input--mono` for numbers/IDs, `.input--xl` for hero inputs; `aria-invalid="true"` styles errors; `.form-row` (auto grid), `.inline-form` (input + button); `.check` (checkbox/radio row); `.choice` (radio card: `<label class="choice"><input type="radio"/>…<span class="choice__title"/><span class="choice__meta"/></label>`); `.seg` + `.seg__btn[aria-pressed|aria-selected]` (segmented control)
- Bits: `.badge` (+ `--punch --ok --warn --bad`), `.dot`, `.notice` (dashed, for "demo" disclaimers), `.panel` (the ONE level of containment — never nest panels), `.kv` (dl key/value), `.table-wrap` + `.table` (`td.r` right-aligns), `.bars` (via `<SignalBars/>`), `.meter` + `<span style={{width:"40%"}}/>`  (or transform scaleX), `.steps` (ol stepper: `li[aria-current="step"]`, `li[data-done="true"]`), `.faq` (wraps `<details><summary/><div/></details>`), `.tickets` (grid for `<PlanTicket/>`), `.rise` (one-shot entrance)

## Shared components (`components/`)

- `PageHead` — every inner page starts with it: `<PageHead crumb="Plans" title="…" lede="…" aside={…}>children</PageHead>` (dark band, breadcrumb, h1).
- `Icon` — the only icon set. Names: arrow check x plus minus menu cart user pin phone sim signal bolt chat send refresh shield copy download link logout wifi globe card. Add glyphs there if you must (20×20, stroke 1.6).
- `PlanTicket` — plan card printed as a punched ticket. Props `plan`, `lines`, `cta`, `onChoose`. Default click adds a line to the cart and goes to `/checkout`. Put inside `.tickets`.
- `CoverageChecker` (ZIP → coverage, `onResult` to drive a map), `ImeiChecker` (IMEI → compatibility; stores the IMEI for BYOD lines), `UsMap` (`state`, `tier`, `caption`), `SignalBars`.
- `Logo`, `Mark`, `Header`, `Footer`, `ChatAssistant` — global, already mounted by the layout.

## Data & state

- `lib/data.ts`: `PLANS`, `planById`, `linePrice(plan, lineCount)`, `MULTI_LINE`, `INCLUDED`, `ADD_ONS`, `PHONES`, `phoneById`, `FAQS`, `LIFELINE`.
- `lib/validate.ts`: `luhn`, `digits`, `formatPhone`, `isPhone`, `isEmail`, `isZip`, `formatCard`, `formatExpiry`, `checkCard`, `checkImei`, `formatImei`, `checkIccid`, `assignNumber`, `makeId`, `DEMO_INPUTS` (valid test values — surface them as "Use test number" helpers so a demo never dead-ends).
- `lib/zip.ts`: `estimateCoverage(zip)`, `stateForZip`, `stateName`, `TIER_LABEL`, `TIER_DETAIL`.
- `lib/store.tsx`: `useStore()` → `cart`, `totals`, `addLine`, `updateLine`, `removeLine`, `clearCart`, `agentId`, `setAgentId`, `byodImei`, `placeOrder(customer)`, `orders`, `recordActivation`, `activations`, `recordRefill`, `refills`, `submitApplication`, `applications`, `session`/`signIn`/`signOut`, `agentSession`/`agentSignIn`/`agentSignOut`, `hydrated`. Also `cartTotals`, `money`, `fmtDate`, `normalizeAgentId`, `WEB_AGENT`.
  - Render nothing store-dependent until `hydrated` is true (avoids hydration mismatch) — show a quiet skeleton or the logged-out state.
  - Agent attribution: `?agent=ID` on any URL sets `agentId`. Orders, activations and refills record the `agentId` at the time (or `WEB`). The agent portal reads them back — this is how the demo proves the agent flow end to end.

## Rules that fail review

1. No italic headings, no gradient text, no purple/blue gradients, no glassmorphism except the sticky header.
2. No 3-equal-column icon-card grids. Let the content pick its shape: numbered lists with rules, tables, spec sheets, split layouts.
3. No card inside a card. One `.panel` level max.
4. Every interactive element: default, hover, `:focus-visible` (global outline), `:active`, disabled. Forms: inline error messages tied with `aria-describedby`, `aria-invalid`, labels on every input.
5. No horizontal scroll at 320px. Grid tracks use `minmax(0, 1fr)`. Button/link text never wraps (`white-space: nowrap` is on `.btn`/`.link`).
6. Headings in order (one `h1` per page — PageHead provides it).
7. Mobile first-class: test mentally at 360px.
8. Comments only where they explain a non-obvious why.
