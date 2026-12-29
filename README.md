# KNR Platforms — website

Website for KNR Platforms, which builds custom AI platforms, websites, native apps and serious games. It shows our own products (Lumarcs, Veyra, Kairen, FlipLab, the macOS app Pulse, the games Couac Street and MyLoria) and what we build for clients.

It is a standalone Next.js app. It used to live in the `knr-platforms/` folder of the [KNR Studio repository](https://github.com/kraekar-code/knr-studio), whose history for that folder this repository keeps; the two sites share no code.

## Stack

- [Next.js](https://nextjs.org) 16 (App Router, two static pages: `/` and `/privacy`)
- React 19, TypeScript
- Tailwind CSS 4 with design tokens declared in `app/globals.css`
- [Motion](https://motion.dev) for scroll-linked and in-view animations

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npm run start      # serve the production build
npm run typecheck  # TypeScript only
```

## Where things live

| What | Where |
| --- | --- |
| All copy: products, services, steps, FAQs, vision, nav | `lib/site.ts` |
| Colours, fonts, radii, keyframes | `app/globals.css` (`@theme`) |
| Privacy policy copy (update it if the site starts collecting data) | `lib/legal.ts` |
| Page composition | `app/page.tsx` (home), `app/privacy/page.tsx` |
| Sections | `components/*.tsx` |
| What we make, under the hero title: copy / screens | `offers` in `lib/site.ts` / the products' own screens and `public/offer/` |
| Screens on the platform cards | `shot` of each product in `lib/site.ts` / `public/products/`, `public/kairen/` |
| Kairen section: copy and links / screenshots and film | `kairenShowcase` in `lib/site.ts` / `public/kairen/` |
| Couac Street section: copy and links / screenshots | `couacStreetShowcase` in `lib/site.ts` / `public/couac-street/` |
| Pulse section: copy / screens | `pulseShowcase` in `lib/site.ts` / `public/pulse/` |
| MyLoria section: copy / film and screenshots | `myloriaShowcase` in `lib/site.ts` / `public/myloria/` |
| Logo (transparent) | `public/logo.png` |
| Favicon (picked up automatically by Next.js) | `app/icon.png` |

## Screens

Every product is shown with its own interface and demo data, never a generic drawing. The Pulse images are the exception to replace: they are redrawn from the app's SwiftUI code, because the app only runs on a Mac. To use real captures, replace the four files in `public/pulse/`, update their sizes in `lib/site.ts` if they differ, and change the section's `note`.

`public/offer/website.webp` is a capture of this home page (1680 × 1050). Take it again when the top of the page changes.

## Deploying on Vercel

Create a second Vercel project from the same GitHub repository and set its **Root Directory** to `knr-platforms`. Vercel then builds only this folder; the KNR Studio project keeps building the repository root.

## Before going live

- Add the domain `knrplatforms.com` to the Vercel project. It is set in `lib/site.ts` (`site.url`, used for Open Graph metadata) and in the KNR Studio `next.config.ts` (`platformsUrl`), which redirects the old `knr-studio.com/platforms` page here; change both if the domain ever changes.
- Check the contact address in `lib/site.ts` (`site.email`); the contact form opens the visitor's email client with that address.

Motion respects `prefers-reduced-motion`: animations are shortened or disabled for users who ask for it.
