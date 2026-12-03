# Punch Mobile USA — website (frontend preview)

A complete, working frontend for a prepaid 5G wireless brand. Built with Next.js 16 (App Router), React 19 and plain CSS — no UI kit.
Everything runs in the browser: plans, cart and checkout, SIM activation, refills, account, agent program and portal, Lifeline pre-screen, help centre and an assistant. State is saved in `localStorage`, so the demo survives reloads and nothing is sent anywhere.

> **Sample data.** Plan prices, phone prices, coverage results, device checks and account usage are placeholders. Edit `lib/data.ts` for the catalogue; swap the functions in `lib/zip.ts`, `lib/validate.ts` and `lib/store.tsx` for real APIs (e.g. the Telgoo5 BSS) when the backend is ready.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Deploy to Vercel

1. **Get the code onto the branch Vercel deploys.** Vercel builds the repository's default branch (`main`) for production. If this folder is still only on a feature branch, merge that branch into `main` first — or, in Vercel, set **Settings → Git → Production Branch** to that branch.
2. In Vercel: **Add New → Project**, import the repository.
3. Set **Root Directory** to `punch-mobile-usa` (this folder). Framework preset: **Next.js** (auto-detected). No environment variables are needed.
4. Deploy, then open the URL in a private/incognito window before sharing it. Preview deployments (non-production branches) can sit behind Vercel's login if **Deployment Protection** is on; production deployments are public.

## Demo script (2 minutes)

| Try this | Where |
|---|---|
| Type ZIP `78701` (or any ZIP) — the map lights up your state | Home hero, `/coverage` |
| "Check my phone" → "use a test IMEI" | Home hero, `/bring-your-phone` |
| Switch lines 1–5 and watch every price change | Home, `/plans` |
| Choose a plan → checkout → "Use test card" → place order | `/checkout` |
| Activate a SIM with "Use test SIM number" → get a number + eSIM QR | `/activate` |
| Refill any 10-digit number | `/refill` |
| Apply as an agent → open the portal → "Start an assisted sale" → place an order → it shows up in the portal (run this in **one browser** — demo data lives in that browser) | `/agents`, `/agents/portal` |
| Open "Ask Punch" (bottom right), type a ZIP or an IMEI | everywhere |
| Moon/sun icon in the header | dark / light theme |
| "Reset demo data" in the footer | clears everything |

Test values: card `4242 4242 4242 4242`, any future expiry, any CVC · IMEI `352099001761481` · SIM `8901260123456789011`.

## Map of the code

```
app/                 routes (each page.tsx is a server component + client pieces)
components/          shared UI: Header, Footer, PageHead, PlanTicket, UsMap, checkers, assistant, theme toggle
components/<area>/   page-specific components (home, commerce, self-service, programs)
lib/data.ts          plans, phones, add-ons, FAQs, Lifeline facts  ← edit the catalogue here
lib/store.tsx        cart, orders, activations, refills, sessions, agent attribution
lib/zip.ts           ZIP → state (real USPS prefixes) + simulated coverage tier
lib/validate.ts      Luhn checks for IMEI / ICCID / cards, formatters
lib/us-map.json      dot-matrix US map generated from US Census state shapes (us-atlas)
DESIGN.md            the design system: tokens, classes, rules
```
