# Eminence Institute — JEE Main Mock Tests: Setup Guide

Added to the existing site (frontend unchanged except a "Mock Tests · Login"
nav link and mobile bottom-nav "Mock Test" entry):

| Route | Who | What |
|---|---|---|
| `/login` | Students (open registration) | Student portal: full registration form (name, class 11/12/dropper, target exam, board, phone, school, email, password) + login. Dashboard opens immediately — NO admin approval. The admin account is rejected here |
| `/admin/login` | Admin ONLY | Admin Portal login: only the allow-listed admin Firebase email/password credential, login only (no registration). Student accounts are rejected here |
| `/dashboard` | Student | Live mock tests (realtime), start/resume, past scores |
| `/mock?id=…` | Student | Exam screen: JEE Main pattern, timer, palette, mark-for-review, autosave, auto-submit |
| `/score?attempt=…` | Student | Realtime scorecard: total, subject-wise, rank, percentile, live leaderboard |
| `/admin` | Admin only | Registered-students list (search/class filter, Remove/Restore outsiders), upload test (JSON/CSV with answers), publish/draft, live results table, CSV export |

**JEE Main pattern:** 75 questions — Physics/Chemistry/Maths × (20 MCQ Section A
+ 5 numerical Section B), 300 marks, +4 / −1, 180 minutes (duration editable
per test; smaller chapter tests allowed, admin sees a pattern warning).

## 1. Firebase project — DONE 22 Dec 2026

Project **`eminence-institute-mock-tests`** was created on the free Spark
plan ($0/month): Email/Password auth enabled (email-link, Google and
Anonymous OFF), Firestore created in `asia-south1` (Mumbai, production
mode), web app registered. Config is wired in `.env.local` (local) and
`.env.example` (values for Cloudflare; API key itself stays out of git).

Still to do before students can use it:

1. **Deploy Firestore rules + indexes** (production-mode defaults deny all
   access until then). `.firebaserc` already points at the project:
   ```bash
   npm i -g firebase-tools   # if needed
   firebase login
   firebase deploy --only firestore:rules,firestore:indexes
   ```
   (Or paste `firestore.rules` into Firebase Console → Firestore → Rules → Publish.)
2. **Admin credential (admin only, never a student):** admin access belongs
   only to the Firebase Authentication email/password user allow-listed as
   `chandrilmallick1@gmail.com` in `firestore.rules` (`isAdminEmailValue`)
   and `NEXT_PUBLIC_ADMIN_EMAILS` (Cloudflare env + `.env.example`). Create
   that user in Firebase Console -> Authentication -> Users -> Add user
   (email + password chosen by the admin; the password is stored only by
   Firebase Auth, never in code/rules), then login at **`/admin/login`** (Admin Portal, separate from the
   student `/login`) with it — it lands on `/admin`. The admin email is
   rejected on the student login page, and student emails are rejected on
   `/admin/login`, before any sign-in attempt. A student account can never become admin: profile
   `role` fields grant nothing, rules reject student attempts to write
   `role: "admin"`, and the admin email cannot be blocked/removed
   or used for attempts/leaderboard. To change the admin email,
   create the new Auth user first, then update BOTH allow-list places and
   redeploy rules + Cloudflare.
3. **Open student registration + admin removal (23 Dec 2026 change):**
   students register themselves on `/login` with the full form (name,
   class, target exam, board, mobile/WhatsApp, school, email, password)
   and enter the dashboard immediately — there is **no approval step** and
   the old Approved Students panel is removed. The admin cross-checks
   **Admin Dashboard -> Registered students** against the institute Google
   Form responses (name + email) and clicks **Remove** for anyone who is
   not an Eminence Institute student; removal writes
   `blockedEmails/{email}` + profile `status: "removed"`, and
   `firestore.rules` blocks that account instantly (dashboard, tests,
   scorecard). **Restore** undoes both. Never collect student passwords in
   the Google Form. In Firebase Console keep ONLY Email/Password enabled
   (Google + Anonymous OFF); rules also reject non-password providers.
   **After this change, redeploy `firestore.rules`** (step 1) or the live
   rules will still expect the old approval list and new students will be
   blocked.

## 2. Cloudflare Pages hosting

The app is a **static export** (`output: "export"` in `next.config.mjs`), so
Cloudflare serves everything from its CDN — no server to overload.

- Cloudflare Dashboard → **Workers & Pages → Create → Pages → Connect to Git**
  (or direct upload of the `out/` folder).
- Build command: `npm run build` · Build output directory: `out`
- Add all `NEXT_PUBLIC_*` env vars in Pages → Settings → Environment variables,
  then redeploy (env vars are baked in at build time).
- In Firebase Console → Authentication → Settings → **Authorized domains**,
  add your Cloudflare domain (e.g. `the-eminence-institute.pages.dev` and any
  custom domain), otherwise login will be blocked there.
- `wrangler.toml` and `public/_headers` (cache headers) are already in the repo.

Local check: `npm run build` then `npx serve out` (or `npx wrangler pages dev out`).

## 3. Uploading a mock test (admin)

`/admin` → title + duration → upload `.json` / `.csv` or paste → check the
validation summary → **Publish Test**. Students see it instantly.

JSON format (see `sample-mock-test-upload.json`):
```json
[
  {"subject":"Physics","section":"A","question":"…","options":["…","…","…","…"],"answer":"B"},
  {"subject":"Mathematics","section":"B","question":"…","answer":7}
]
```
- `answer`: `"A"`–`"D"` (or 0–3) for MCQ; a number for numerical.
- Optional `imageUrl` per question for figures/diagrams.
- CSV columns: `subject,section,question,optionA,optionB,optionC,optionD,answer`

Answers are stored in a separate locked Firestore document
(`mockTests/{id}/private/answers`). Students **cannot** read them before
submitting — `firestore.rules` unlocks the key only after their attempt is
marked submitted, which is also when scoring happens.

## 4. How 100 simultaneous students are handled (main requirement)

Design rule: **no shared/hot document, no origin server, no listener that
streams autosaves.** Every student touches only their own documents.

- **Pages:** static files on Cloudflare's global CDN — 100 (or 20,000)
  simultaneous loads never touch an origin server; nothing to crash.
- **Login/start spike:** Firebase Auth + one blocklist/profile read per
  student. 100 at once is trivial for Firebase.
- **Paper load:** one Firestore document read per student (all 75 questions
  in one doc), not 75 reads. 100 students = 100 reads.
- **Autosave:** each student writes only their own attempt document,
  debounced 8s + random jitter with a 20s max-wait, so writes spread out
  instead of spiking, and every answer is also backed up instantly
  on-device (refresh/crash/internet drop loses nothing).
- **Submit spike:** even if all 100 submit in the same second (timer end),
  each does 3 small writes to their own docs + 1 answer-key read — no
  contention. Submit is staged/idempotent, so a dropped connection
  mid-submit retries safely.
- **Realtime scorecard/leaderboard:** `onSnapshot` listeners; the
  leaderboard doc is written once per student at submit. Worst case
  100 listeners × 100 submissions ≈ 10k listener reads.
- **Admin results page deliberately does NOT stream attempts** — that
  would deliver every autosave from all 100 students to the admin page
  (tens of thousands of reads over 3 hours) and could exhaust the free
  daily quota mid-exam, breaking student saves. Submitted students stream
  live via the leaderboard; the full table refreshes on demand.
- **Free-tier math (Spark: 50k reads + 20k writes/day):** one 100-student
  exam ≈ 1–2k login/dashboard/paper reads + up to ~10k leaderboard reads
  + ~3–8k autosave/submit writes. Fits with headroom. Two full 100-student
  exams the same day, or daily exams at this size, should monitor usage
  in Firebase Console and consider Blaze pay-as-you-go (a few rupees per
  exam at this scale) — quota exhaustion, not concurrency, is the only
  realistic failure mode, and it fails safe: answers stay backed up
  on-device and submit can be retried.
- **Exam-day checklist:** publish the test before students arrive; ask
  students to login 10 minutes early (spreads the login spike); keep only
  one test published at a time if possible (dashboard loads published
  papers); admin keeps results page open freely (it is quota-safe now).

## 5. Known limitation (honest note)

Scoring runs in the student's browser right after submit (that is what makes
the scorecard instant without a paid backend). Rules lock answers after
submit and allow only a one-time score write, but a technically skilled
student could tamper with their own score value before that write. For
high-stakes use, move scoring to a Firebase Cloud Function (requires Blaze
plan) — the data model already supports it without changes.

## 23 Dec 2026 — Audit + hardening (see AUDIT-2026-12-23.md)

Deploy order: (1) code push → Cloudflare redeploy, (2) publish updated `firestore.rules`,
(3) admin opens `/admin` once to backfill `testIndex`,
(4) student end-to-end retest. Rules before new client would reject
old-client submits. Server-side scoring still needs an owner decision
(Blaze Cloud Functions vs free Cloudflare Worker + service-account secret);
until then scores are arithmetic-consistency-checked in rules, not
cheat-proof. Load-test scripts are in `scripts/loadtest/` (staging only,
not yet run — no 200-concurrent claim until they are).
