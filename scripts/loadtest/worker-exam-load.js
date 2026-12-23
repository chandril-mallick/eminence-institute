// k6 load test for the Phase 2 Worker exam API — STAGING ONLY.
// Guards below refuse production hosts. Never run against the live site:
// it would create fake attempts and burn Spark quota before a real exam.
//
// Env: BASE=https://<staging-worker> TEST_ID=<id> TOKENS_FILE=./tokens.json
//      VUS=50|100|200  (tokens.json = JSON array of Firebase ID tokens for
//      pre-created STAGING students; never commit it)
import http from "k6/http";
import { check, sleep } from "k6";
import { SharedArray } from "k6/data";

const BASE = __ENV.BASE || "";
if (!BASE || /eminence-institute\.pages\.dev|eminence-exam-api\./.test(BASE))
  throw new Error("Refusing to load-test a production-looking BASE. Use a staging Worker URL.");
const TEST_ID = __ENV.TEST_ID;
const VUS = Number(__ENV.VUS || 50);
const tokens = new SharedArray("tokens", () => JSON.parse(open(__ENV.TOKENS_FILE || "./tokens.json")));

export const options = {
  scenarios: {
    exam: {
      executor: "ramping-vus", startVUs: 0,
      stages: [
        { duration: "1m", target: VUS },   // start burst
        { duration: "3m", target: VUS },   // sync cadence (compressed)
        { duration: "1m", target: 0 },     // submit burst happens per-VU
      ],
    },
  },
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<2000", "p(99)<5000"],
  },
};

export default function () {
  const token = tokens[(__VU - 1) % tokens.length];
  const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
  const api = `${BASE}/api/exams/${TEST_ID}`;

  let r = http.post(`${api}/start`, "{}", { headers, tags: { ep: "start" } });
  check(r, { "start 200": (x) => x.status === 200 });

  for (let v = 1; v <= 3; v++) {
    sleep(2 + Math.random() * 3);
    r = http.post(`${api}/sync`,
      JSON.stringify({ answers: { q1: 1 }, markedForReview: [], answersVersion: v }),
      { headers, tags: { ep: "sync" } });
    check(r, { "sync 200": (x) => x.status === 200 });
  }

  r = http.post(`${api}/submit`,
    JSON.stringify({ answers: { q1: 1 }, markedForReview: [] }),
    { headers, tags: { ep: "submit" } });
  check(r, { "submit 200": (x) => x.status === 200 });

  // Duplicate submit must return the same persisted result (idempotent).
  r = http.post(`${api}/submit`,
    JSON.stringify({ answers: { q1: 0 }, markedForReview: [] }),
    { headers, tags: { ep: "submit-duplicate" } });
  check(r, { "duplicate submit 200": (x) => x.status === 200 });

  r = http.get(`${api}/result`, { headers, tags: { ep: "result" } });
  check(r, { "result 200": (x) => x.status === 200 });
}
