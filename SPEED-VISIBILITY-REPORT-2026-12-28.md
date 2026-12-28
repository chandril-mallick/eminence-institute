# Eminence speed + visibility pass — 28 Dec 2026

Scope checked: home, courses/Physics Lab, mock-test, student login, admin login,
dashboard, admin, mock exam, scorecard, privacy, terms, checkout redirect;
mobile bottom navigation and desktop header/footer.

## Fixed
- Login: blocked-check and profile reads now run in parallel; profile/admin
  role writes no longer block redirect; dashboard/admin route is prefetched;
  redirect is client-side (no full reload). CSS shake replaces motion library
  on the login page. Registration profile writes run in parallel.
- Removed-account check now also honours profile status "removed".
- Internal links use Next Link (prefetch + instant client navigation) instead
  of full-page reloads: portal, footer, login, courses, mock-test, practice,
  dashboard scorecard, checkout redirect. Logout and exam submit also use
  client navigation; score route prefetched during the exam.
- Home: projectile lab extracted to a lightweight component (no longer pulls
  all labs + motion into home). Google Maps is click-to-load, so the heavy
  map iframe does not load on mobile data until tapped.
- Courses: Physics Lab bundle lazy-loads below the course rail.
- Dashboard: practice section lazy-loads; profile options moved out of
  LoginForm (dashboard no longer imports the whole login form + motion);
  tests show a real loading state instead of false "No mock test is live".
- Scorecard: missing/error attempt shows a clear message + dashboard button
  instead of an endless spinner.
- Header logos eager + fetchPriority high (portal, home, courses); footer
  logo stays lazy. Root MotionProvider/ImageReload removed from every page.
- Cache headers: images/logo 30 days stale-while-revalidate; static chunks
  immutable 1 year. Compression on, package-import optimisation on.

## First Load JS (Next build, before -> after)
- Home 325 -> 292 kB
- Courses 215 -> 178 kB
- Login / Admin login 461 -> 434 kB
- Dashboard 469 -> 390 kB
- Mock-test 209 -> 214 kB, Admin 400 -> 409 kB, Mock 381 -> 392 kB,
  Score 296 -> 302 kB (client-navigation/router additions; Astryx + Firebase
  remain the main cost and are required features)

## Verified
- tsc clean, production build pass (15 routes).
- Static HTML contains bottom navigation, click-to-load map, all routes.
- Live verification after deploy: all routes 200 (see parent report).

## Not verified
- Logged-in student/admin attempt (no credentials used).
- Real-device touch feel; no local browser in this subagent.
