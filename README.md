# TD Physics Classes — Premium EdTech Website

Real-code website for **TD Physics Classes (Tanmoy Sir)** — Physics for Classes IX–XII, JEE, NEET & Boards.
Tagline: *Understand Physics. Master Your Future.* · *Learn. Explore. Excel.*

## Stack
- Next.js 15 (App Router) + React 19 + TypeScript
- Tailwind CSS 3 (navy `#0B1730` / cyan `#19C5D2` / amber `#F4B942`)
- Three.js interactive 3D atom hero (mouse-responsive, reduced-motion aware, WebGL fallback)

## Run locally
```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # production build
npm start
```

## What's inside
- 3-screen onboarding (localStorage, skip/continue)
- Sticky nav + mobile drawer, mobile sticky Enquire/WhatsApp bar
- 3D atom hero with floating equations, 4.9★ / 274 Google reviews (verify on Google)
- About + Tanmoy Sir profile (qualifications/experience = placeholders, nothing invented)
- 8 courses with working filters + detail modal (syllabus sample; fee/timing/duration on enquiry)
- Teaching methodology, Why Choose, Results (demo-marked, no fake ranks)
- Gallery with real classroom photos cropped from Google Business Profile screenshot + lightbox
- Reviews section (no invented individual reviews), searchable FAQ
- 5-step frontend-only enrollment with validation + demo reference (no backend, no payment, no data stored)
- Contact placeholders (address/phone/email to confirm), WhatsApp demo panel (no fake number)

## Replace demo data
- Courses/FAQ/gallery: `lib/data.ts`
- Photos: `public/images/` (replace with institute originals)
- Phone/WhatsApp/address: `components/Site.tsx` contact + footer sections, then wire WhatsApp `wa.me/<number>` link

## Deploy (Vercel)
1. Push this repo to GitHub.
2. Import the repo in Vercel (framework preset: Next.js, no env vars needed).
3. Deploy → live on `*.vercel.app` domain. Add custom domain later.

## Brand Guidelines V1.0
- Colours (solid only, no gradients, 60/30/10): Quantum Cobalt `#1D4ED8`, Obsidian Slate `#0F172A`, Kinetic Amber `#F59E0B`, Vector Teal `#0D9488`, Chalk `#F8FAFC`, Border `#E2E8F0`, Graphite `#475569`.
- Fonts: Plus Jakarta Sans (display), Inter (body), JetBrains Mono (equations/data).
- Logo: dark-surface logo (`public/td-physics-dark-logo.svg`) floats transparent with NO white card behind it — mobile centred floating logo + bottom nav, desktop nav, footer and onboarding (all dark surfaces). Keep clear space, never stretch. Mobile floating logo has a soft dark halo so the white wordmark stays readable over light sections while scrolling.
