# Load testing — Eminence mock tests

**Status: scripts prepared, NOT yet run.** No 200-concurrent claim is made
until these run against a staging/emulator project and the report is filled in.

## Safety rules

- NEVER run against the production Firebase project
  (`eminence-institute-mock-tests`): it would create fake students/attempts
  and burn the free Spark daily quota (50k reads / 20k writes), which could
  block a real exam the same day.
- Run against the Firebase Emulator Suite (free, local) or a separate
  staging Firebase project. Emulator needs `firebase-tools` + Java.
- Test users must be pre-created in that staging project; pass their ID
  tokens via environment, never commit tokens.

## Scenarios (k6)

`exam-load.js` covers: A) login burst (token refresh is Auth-side; the script
measures the Firestore reads a login triggers), B) exam start (paper read +
attempt create), C) paper load for a 75–90 question doc, D) autosave writes
at the production ~3-minute batch cadence (compressed in test time),
E) submit burst (submit + score + leaderboard writes), F) reconnect
(re-read attempt + resume).

```bash
# staging only
BASE=https://firestore.googleapis.com/v1/projects/<STAGING_PROJECT>/databases/(default)/documents \
TEST_ID=<published-test-id> TOKENS_FILE=./tokens.json \
k6 run --vus 200 --duration 10m scripts/loadtest/exam-load.js
```

## Report template (fill after a real run)

| Scenario | VUs | p50 | p95 | p99 | Error % | Notes |
|---|---|---|---|---|---|---|
| A login reads | 50 | | | | | |
| B exam start | 100 | | | | | |
| C paper load | 200 | | | | | |
| D autosave | 200 | | | | | |
| E submit burst | 200 | | | | | |
| F reconnect | 50 | | | | | |

Also record: Firestore usage from console, duplicate submissions (must be 0),
lost acknowledged answers (must be 0), Worker CPU (n/a until/unless a Worker
API exists — see AUDIT-2026-12-23.md).
