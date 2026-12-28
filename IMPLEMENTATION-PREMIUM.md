# Eminence premium redesign — implementation report (28 Dec 2026)
Branch: redesign/eminence-premium (from redesign/eminence-notebook). NOT deployed. Live site unchanged.
Changed files: components/Site.tsx (home presentation), app/globals.css (font/focus/selection tokens appended), OWNER_QUESTIONS.md (Q13-17), design-premium.md, this file, redesign-screenshots/premium/*.
Backend zero-breakage: no backend/API/auth/Firebase/Worker/rules/data file touched; lib/data.ts unchanged (fees/courses/reviews/FAQs verbatim); routes /, /checkout (redirects /#enquiry), /dashboard, /login, /admin/login, /mock, /score, /privacy, /terms all 200 locally.
Sections: header+mobile menu, hero "Physics, understood differently.", about, Abir Sir, course cards with fee+₹500 admission, methodology 01-04, physics figures, results+reviews, digital (verified mock/scorecard/teacher papers only), FAQ accordion, WhatsApp enquiry, contact/hours/map, footer, mobile Call/WhatsApp bar.
Conflicts resolved honestly: "100+ students" unverified -> not shown; DPP/resources feature does not exist in repo (grep 28 Dec) -> not claimed; 5-step admission was demo checkout -> WhatsApp enquiry kept; AI-looking photos -> no gallery/teacher photo, typography+line diagrams; mock subjects unconfirmed -> Student login linked, subjects unnamed.
Verification: tsc clean, build pass (home 111 kB first load), screenshots 360/390/430/768/1024/1440/1920 (redesign-screenshots/premium/, report.json): no horizontal overflow any width, no tap target <44px, H1 correct, 100+/DPP claims absent, ₹500 x11. Console: only ERR_TUNNEL_CONNECTION_FAILED for external resources (fonts/maps blocked in sandbox), zero app errors. Enquiry popup opened (wa.me navigation blocked by sandbox tunnel; href logic unchanged from verified notebook branch).
Not verified: Lighthouse (sandbox external blocking), real-device, logged-in mock attempt (credentials not used), Astryx/Hallmark/21st/Hairline/Unslop tool runs (not installed).
Before screenshots: redesign-screenshots/after/* (notebook design). After: redesign-screenshots/premium/*.
Next: owner answers OWNER_QUESTIONS Q1-17, then deploy decision. Do not deploy without approval.

## Premium design on ALL pages (28 Dec 2026, deployed)
User: "all pages design in same way" + mobile bottom navigation same.
Applied home premium tokens to every route via tailwind.config.ts aliases
(cobalt=#0071E3, navy/ink=#111111, chalk/mist=#F5F5F7, border=#D2D2D7,
muted=#5F5F64, system font stack; Google Fonts import removed).
Portal shell header now matches home header (white, icon+name, accent
button), footer #111111; login brand panel #111111, AI-looking classroom
photo removed; dashboard/admin/mock/score/privacy/terms inherit tokens,
subject/status chips made premium-neutral, start/submit accent.
Mobile bottom nav unchanged (fixed colours in Site.tsx, verified in
screenshot). Backend/auth/Firebase/Worker/rules/lib untouched; only
presentation classes + tokens changed.
Verified local: tsc clean, build pass 13 routes, screenshots all 10
routes x 360/1440 (redesign-screenshots/premium-all/), no overflow,
no console errors, checkout redirects home.

## Mobile-first optimisation (28 Dec 2026, deployed)
User: optimise all devices, focus mobile; bottom navigation same.
- Removed render-blocking Google Fonts @import (3 families); system font
  stack only. 100dvh min-height, 16px form fields (no iOS focus zoom),
  hover effects off on touch, smaller hero/H2 clamp + tighter section
  spacing + full-width hero CTAs + smaller cards/map on mobile.
- Logo imgs: correct aspect attrs + async decode; footer horizontal logo
  lazy-loaded (was 460KB eager on every portal page). Question figures lazy.
- PWA manifest + appleWebApp metadata; og/manifest cache headers.
- Optimised logo files prepared in ~/workspace/eminence-optimized-images/
  (logo 329KB->23KB, horizontal 467KB->54KB, icon 140KB->31KB) — binary,
  needs browser upload to public/ (text push cannot carry them).
Verified local: tsc clean, build pass 13 routes, Playwright 10 routes x
320/360/390/430/768/1024/1440/1920 — no overflow, no page errors, no
Google Fonts, inputs >=16px, bottom nav present <1024px.
