# Eminence Phase 2 — Server-Side Scoring (Worker + Hono)

Status: **code complete + unit/concurrency tested locally. NOT deployed.**
Nothing in production changed by this phase until the owner completes the
deploy sequence below. The live site keeps the legacy path because
`NEXT_PUBLIC_EXAM_API_URL` is unset.

## Architecture

```
Student browser (Cloudflare Pages, static Next.js — unchanged)
  ├─ Firebase Auth email/password login (unchanged)
  ├─ Dashboard / scorecard / leaderboard reads ──► Firestore (rules)
  └─ Exam start / sync / submit / result
        │  Authorization: Bearer <Firebase ID token>
        ▼
  Cloudflare Worker "eminence-exam-api" (Hono + TypeScript, worker/)
        │  verifies ID token (Google JWKS, iss/aud/exp/provider)
        │  checks admin/blocked, ownership, deadline, answer validity
        │  reads answer key, scores, atomic commit (attempt+leaderboard)
        ▼  service account (Worker secret only, bypasses rules)
     Firestore (same collections: mockTests, private/answers, attempts,
                leaderboard, blockedEmails, testIndex, users)
```

No D1/Redis/Queues, no database migration, no UI change, no paid infra
(Workers free tier: 100k requests/day; one 200-student exam ≈ 200 starts +
~12k syncs at the existing ~3-min cadence is far above that only if sync
cadence is shortened — keep ~3 min).

## Endpoints (worker/src/index.ts)

- `POST /api/exams/:examId/start` — create/retrieve own attempt (server
  start time via Firestore REQUEST_TIME), return paper **without answers**
  (answer-like fields stripped defensively), deadline, saved answers.
- `POST /api/exams/:examId/sync` — versioned idempotent autosave
  (`answersVersion`; replays acknowledged, never overwrite newer).
- `POST /api/exams/:examId/submit` — validates answers, scores on server
  (single/multiple/numerical/integer, per-exam marking), atomic commit of
  attempt + leaderboard guarded by attempt `updateTime`; duplicate or
  concurrent submits return the already-persisted result.
- `GET /api/exams/:examId/result` — own result only, minimum fields.
- `GET /health`.

Security: RS256 vs Google JWKS, issuer/audience/expiry/provider
(email/password only), admin credential rejected, blocked students
rejected on every call, ownership from token uid (never client-supplied),
deadline = server start + duration + 10-min grace, body ≤256 KB, answers
validated against the paper, CORS allow-list, best-effort per-isolate
rate limits (30 start/submit, 120 sync/result per student per minute).

## Files

New: `worker/` (package.json, wrangler.toml, src/{index,auth,firestore,
scoring,validate}.ts, tests/worker.test.mjs), `lib/examApi.ts`,
`firestore.rules.phase2`, `scripts/loadtest/worker-exam-load.js`, this file.
Changed: `app/mock/page.tsx` (Worker path only when env set; legacy path
untouched otherwise), `tsconfig.json` (exclude worker), `.env.example`,
`.gitignore` (credential patterns).

## Deploy sequence (owner, in this exact order)

1. **Service account** (Firebase Console → Project settings → Service
   accounts → Generate new private key) — or better, Google Cloud IAM:
   create a dedicated account with only `roles/datastore.user` on this
   project. Download JSON once; never commit it (gitignored patterns added).
2. **Deploy Worker:**
   ```bash
   cd worker && npm install
   npx wrangler login
   npx wrangler secret put FIREBASE_SERVICE_ACCOUNT_JSON   # paste JSON
   npx wrangler deploy
   curl https://eminence-exam-api.<account>.workers.dev/health
   ```
   Vars in `worker/wrangler.toml`: project id, admin emails, allowed
   origins (add the custom domain here when bought).
3. **Point frontend at it:** Cloudflare Pages → env
   `NEXT_PUBLIC_EXAM_API_URL=https://eminence-exam-api.<account>.workers.dev`
   → redeploy. Legacy Firestore scoring still possible at this point.
4. **End-to-end test:** one student registers → dashboard → sample exam →
   answer → Saved status → submit → scorecard; admin sees result; repeat
   submit shows same score; try editing score in console (still possible
   until step 5 — expected).
5. **Admin opens /admin once** (testIndex backfill), then **deploy
   `firestore.rules.phase2`** (Firebase Console → Firestore → Rules, or
   `firebase deploy --only firestore:rules` after pointing firebase.json
   at it). After this: students cannot read papers/keys, write attempts,
   scores or leaderboard directly — Worker only.
6. Re-run the end-to-end test + console tamper attempt (must now fail).

## Rollback

- Before step 5: unset `NEXT_PUBLIC_EXAM_API_URL`, redeploy Pages → legacy.
- After step 5: first redeploy legacy `firestore.rules`, then unset env.
  Attempts/results already written by the Worker are ordinary Firestore
  docs and remain valid in both modes.

## Tests run (local, 23 Dec 2026)

- `cd worker && npm test` — token verification (valid/expired/audience/
  issuer/provider/tampered), scoring parity with `lib/mocktest.ts`,
  Firestore codec, start/sync/submit/result, answer-key non-exposure,
  admin/blocked rejection, sync replay, invalid answers, duplicate
  submit, submitted-sync rejection, deadline, and **200 concurrent fake
  students** (start+sync+double-submit each, in-memory store): all pass.
- `npx tsc --noEmit` (worker) clean; `npm run build` (Next) clean;
  existing `node tests/mocktest.test.mjs` passes.
- `npx wrangler deploy --dry-run` bundles clean (88.5 KiB / 22.6 KiB gzip).

## Load testing — prepared, NOT run

`scripts/loadtest/worker-exam-load.js` (k6, VUS=50/100/200, refuses
production-looking hosts). Needs a staging Firebase project + staging
Worker + pre-created staging student tokens. Record p50/p95/p99, error %,
Worker CPU (Cloudflare dashboard), Firestore usage, duplicate results
(must be 0), lost acknowledged answers (must be 0) in
`scripts/loadtest/README.md` table. **Do not run against production.**
Until then, no 200-concurrent production claim — the in-memory test proves
logic under concurrency, not network/Firestore/Worker latency.

## Known limitations

- Service account (`datastore.user`) can access all collections if the
  secret leaks; IAM cannot scope to collections. Mitigation: dedicated
  account, secret only in Worker, rotate if exposed. Worker code enforces
  all authorisation (rules are bypassed for it).
- Rate limiting is per-isolate best-effort, not global.
- Open registration still lets anyone start a published exam (they just
  cannot get the key or fake a score now). Close registration / remove
  outsiders before high-stakes tests, as before.
- Sync cadence stays ~3 min for Spark quota; acknowledged = server-acked,
  on-device backup covers the gap. 500 concurrent would exceed Spark
  writes (see AUDIT-2026-12-23.md) — Blaze decision unchanged.
- Teacher role from the master prompt is not implemented (no teacher
  accounts exist today; admin-only is the current product rule).
