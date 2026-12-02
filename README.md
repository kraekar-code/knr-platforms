# KNR Platforms — website

Website for KNR Platforms: our own AI-powered platforms open to the public (Lumarcs, Veyra, Kairen, FlipLab) and custom apps and platforms built for clients.

It is a standalone Next.js app. It used to live in the `knr-platforms/` folder of the [KNR Studio repository](https://github.com/kraekar-code/knr-studio), whose history for that folder this repository keeps; the two sites share no code.

## Stack

- [Next.js](https://nextjs.org) 16 (App Router; two static public pages, `/` and `/privacy`, and a private back office under `/admin`)
- React 19, TypeScript
- Tailwind CSS 4 with design tokens declared in `app/globals.css`
- [Motion](https://motion.dev) for scroll-linked and in-view animations
- A hand-written canvas particle network in the hero (`components/HeroCanvas.tsx`)

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npm run start      # serve the production build
npm run typecheck  # TypeScript only
npm test           # unit and database tests (Vitest)
```

## Where things live

| What | Where |
| --- | --- |
| All copy: products, services, steps, FAQs, vision, nav | `lib/site.ts` |
| Colours, fonts, radii, keyframes | `app/globals.css` (`@theme`) |
| Privacy policy copy (update it when what the site or the back office collects changes) | `lib/legal.ts` |
| Page composition | `app/page.tsx` (home), `app/privacy/page.tsx` |
| Sections | `components/*.tsx` |
| Animated app mockups (Kairen, Veyra) | `components/AppMockups.tsx` |
| Animated illustrations (Lumarcs, FlipLab) | `components/ProductVisuals.tsx` |
| Logo (transparent) | `public/logo.png` |
| Favicon (picked up automatically by Next.js) | `app/icon.png` |

## Deploying on Vercel

The Vercel project builds this repository from its root: leave **Root Directory** empty. Every push to a branch gets a preview deployment; `main` is production. The back office needs the environment variables listed below.

## Back office

`/admin` is a private tool, behind a login, for finding local businesses whose website deserves a redesign. Its design is in `docs/superpowers/specs/2026-12-02-prospection-back-office-design.md`.

1. **Recherches** — a place, a radius and a type of business; Google Maps returns up to 60 businesses.
2. **Classement** — each business gets a redesign score from 0 to 100. No website scores 100, a social page only 95, a broken site 90. A working site is captured in a headless browser and judged by Claude on design and content (not SEO): `score = 100 − (0.6 × design + 0.4 × content)`.
3. **Sélection** — the businesses ticked in a ranking, kept for the design proposals to come.

Analyses run while a ranking page is open: the page asks the server for one analysis at a time, three in parallel. Close the page and the queue waits.

### Environment variables

Names are in `.env.example`. Set them in Vercel (Production and Preview) and in `.env.local` for local work.

| Variable | What it is |
| --- | --- |
| `DATABASE_URL` | Neon Postgres connection string (already set on Vercel) |
| `BLOB_READ_WRITE_TOKEN` | Private Vercel Blob store for screenshots (already set on Vercel) |
| `ADMIN_EMAIL` | The single account's email |
| `ADMIN_PASSWORD_HASH` | Output of `node scripts/hash-password.mjs`, which asks for the password without showing it |
| `SESSION_SECRET` | At least 32 random characters, e.g. `openssl rand -base64 48` |
| `GOOGLE_MAPS_API_KEY` | Google Cloud key with **Places API (New)** and **Geocoding API** enabled, billing on |
| `ANTHROPIC_API_KEY` | Claude API key, used to judge websites |
| `CHROMIUM_PATH` | Local only: path to a Chromium binary. On Vercel, `@sparticuz/chromium` provides it |

### Database

```bash
npm run db:generate   # after editing lib/admin/db/schema.ts: writes a migration in drizzle/
npm run db:migrate    # applies migrations to DATABASE_URL (reads .env.local)
```

Tests never touch the real database: they run the same migrations on an in-memory Postgres.

### Where things live

| What | Where |
| --- | --- |
| Score weights, thresholds, radius limits, prices, model | `lib/admin/config.ts` |
| Score rules and ranking order | `lib/admin/scoring.ts` |
| Instructions given to the model | `lib/admin/analysis/judge.ts` |
| Page capture and facts read off a site | `lib/admin/analysis/browser.ts`, `facts.ts` |
| Analysis queue | `lib/admin/analysis/queue.ts`, `analyze.ts` |
| Google Maps calls | `lib/admin/google/` |
| Login, session, rate limit | `lib/admin/auth/` |
| Screens | `app/admin/`, `components/admin/` |

### Google Maps data

Google Maps Platform terms allow keeping a place ID indefinitely but caching a place's coordinates for 30 days at most, and ask that listing content not be kept as a standing copy. The rule applied here (`lib/admin/retention.ts`): a business fetched more than 30 days ago is deleted with its analyses and screenshots, unless it is in the selection; running the search again fetches it afresh. Selected businesses are kept as the working list for proposals — refreshing them from Google every 30 days is not built yet. Screens that show listing data credit Google Maps.

## Before going live

- Add the domain `knrplatforms.com` to the Vercel project. It is set in `lib/site.ts` (`site.url`, used for Open Graph metadata) and in the KNR Studio `next.config.ts` (`platformsUrl`), which redirects the old `knr-studio.com/platforms` page here; change both if the domain ever changes.
- Check the contact address in `lib/site.ts` (`site.email`); the contact form opens the visitor's email client with that address.

Motion respects `prefers-reduced-motion`: animations are shortened or disabled for users who ask for it.
