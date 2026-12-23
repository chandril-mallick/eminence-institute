// k6 load test for the Eminence exam flow against STAGING / EMULATOR ONLY.
// See README.md. Never point BASE at the production project.
//
// Env: BASE (Firestore REST documents base), TEST_ID, TOKENS_FILE
// (JSON array of {uid, idToken} for pre-created staging students).
import http from "k6/http";
import { check, sleep } from "k6";
import { SharedArray } from "k6/data";

const BASE = __ENV.BASE;
const TEST_ID = __ENV.TEST_ID;
const users = new SharedArray("users", () => JSON.parse(open(__ENV.TOKENS_FILE || "./tokens.json")));

export const options = {
  scenarios: {
    start_burst: { executor: "ramping-vus", startVUs: 0,
      stages: [{ duration: "1m", target: 200 }, { duration: "3m", target: 200 }, { duration: "1m", target: 0 }] },
  },
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<2000", "p(99)<5000"],
  },
};

export default function () {
  const u = users[(__VU - 1) % users.length];
  const headers = { Authorization: `Bearer ${u.idToken}`, "Content-Type": "application/json" };
  const attemptId = `${TEST_ID}_${u.uid}`;

  // C) paper load: one document read
  let r = http.get(`${BASE}/mockTests/${TEST_ID}`, { headers });
  check(r, { "paper 200": (x) => x.status === 200 });

  // B) exam start: attempt create (server timestamp via transform is
  // approximated here with a client timestamp; staging rules may need the
  // deadline branch relaxed — record any 403s in the report, do not hide them)
  r = http.patch(`${BASE}/attempts/${attemptId}?updateMask.fieldPaths=status`, JSON.stringify({
    fields: { status: { stringValue: "in-progress" } },
  }), { headers });
  check(r, { "attempt write ok/403-recorded": (x) => [200, 403].includes(x.status) });

  // D) autosave cadence (compressed): a few batched writes
  for (let i = 0; i < 3; i++) {
    sleep(2 + Math.random() * 3);
    r = http.patch(`${BASE}/attempts/${attemptId}?updateMask.fieldPaths=answers`, JSON.stringify({
      fields: { answers: { mapValue: { fields: { q1: { integerValue: "1" } } } } },
    }), { headers });
    check(r, { "autosave ok/403-recorded": (x) => [200, 403].includes(x.status) });
  }

  // F) reconnect/resume read
  r = http.get(`${BASE}/attempts/${attemptId}`, { headers });
  check(r, { "resume read": (x) => [200, 404, 403].includes(x.status) });
  sleep(1);
}
