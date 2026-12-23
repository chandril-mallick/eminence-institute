// Phase 2 Worker tests: auth verification, scoring parity, validation,
// idempotent submit/sync, ownership, deadline, 200-concurrent fake students
// against an in-memory store. Run: cd worker && npm test
// NOTE: this is a correctness/concurrency test, NOT a load test and NOT
// production evidence (see PHASE2.md load-test section).
import assert from "node:assert";
import { createApp } from "../src/index.ts";
import { verifyFirebaseIdToken } from "../src/auth.ts";
import { scoreAttempt } from "../src/scoring.ts";
import { encodeFields, decodeFields } from "../src/firestore.ts";

// --- scoring parity with lib/mocktest.ts known cases ---
const qs = [
  { id: "q1", subject: "Physics", section: "A", type: "single", text: "p", options: ["a", "b", "c", "d"] },
  { id: "q2", subject: "Chemistry", section: "A", type: "multiple", text: "c", options: ["a", "b", "c", "d"] },
  { id: "q3", subject: "Mathematics", section: "B", type: "integer", text: "m" },
  { id: "q4", subject: "Physics", section: "B", text: "legacy numerical" },
];
const key = { q1: 1, q2: [0, 2], q3: 7, q4: 2.5 };
let r = scoreAttempt({ questions: qs, marksCorrect: 4, marksWrong: 1 }, key, { q1: 1, q2: [2, 0], q3: "7", q4: 2.5 });
assert.equal(r.score, 16); assert.equal(r.correct, 4);
r = scoreAttempt({ questions: qs, marksCorrect: 4, marksWrong: 1 }, key, { q1: 0, q2: [0], q3: 8 });
assert.equal(r.score, -3); assert.equal(r.wrong, 3); assert.equal(r.unattempted, 1);

// --- Firestore codec round-trip incl. timestamps ---
const enc = encodeFields({ a: 1, b: 2.5, c: "x", d: [0, 2], e: { f: true }, submittedAt: "2026-12-23T00:00:00.000Z" });
assert.equal(enc.submittedAt.timestampValue, "2026-12-23T00:00:00.000Z");
assert.deepEqual(decodeFields(enc), { a: 1, b: 2.5, c: "x", d: [0, 2], e: { f: true }, submittedAt: "2026-12-23T00:00:00.000Z" });

// --- Firebase ID token verification with a generated RSA key ---
const pair = await crypto.subtle.generateKey(
  { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
  true, ["sign", "verify"]);
const jwk = await crypto.subtle.exportKey("jwk", pair.publicKey);
jwk.kid = "test-kid";
const b64u = (buf) => Buffer.from(buf).toString("base64url");
async function makeToken(overrides = {}) {
  const now = Math.floor(Date.now() / 1000);
  const header = b64u(JSON.stringify({ alg: "RS256", kid: "test-kid", typ: "JWT" }));
  const payload = b64u(JSON.stringify({
    iss: "https://securetoken.google.com/proj", aud: "proj", sub: "uid1",
    email: "S@Example.com", iat: now - 10, exp: now + 3600,
    firebase: { sign_in_provider: "password" }, ...overrides,
  }));
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", pair.privateKey,
    new TextEncoder().encode(`${header}.${payload}`));
  return `${header}.${payload}.${b64u(new Uint8Array(sig))}`;
}
const fetchJwks = async () => ({ keys: [jwk], maxAgeSec: 3600 });
const id = await verifyFirebaseIdToken(await makeToken(), "proj", fetchJwks);
assert.equal(id.uid, "uid1"); assert.equal(id.email, "s@example.com");
await assert.rejects(verifyFirebaseIdToken(await makeToken({ exp: 1 }), "proj", fetchJwks), /expired/);
await assert.rejects(verifyFirebaseIdToken(await makeToken({ aud: "other" }), "proj", fetchJwks), /audience/);
await assert.rejects(verifyFirebaseIdToken(await makeToken({ iss: "https://evil.example/proj" }), "proj", fetchJwks), /issuer/);
await assert.rejects(verifyFirebaseIdToken(await makeToken({ firebase: { sign_in_provider: "google.com" } }), "proj", fetchJwks), /email\/password/);
const tampered = (await makeToken()).slice(0, -4) + "AAAA";
await assert.rejects(verifyFirebaseIdToken(tampered, "proj", fetchJwks));

// --- App behaviour with in-memory store ---
class FakeStore {
  constructor() {
    this.tests = new Map([["exam1", {
      title: "Sample", status: "published", durationMin: 180,
      marksCorrect: 4, marksWrong: 1,
      questions: qs.map((q) => ({ ...q, answer: key[q.id] })), // poisoned: must be stripped
    }]]);
    this.answers = new Map([["exam1", key]]);
    this.attempts = new Map(); this.board = new Map(); this.blocked = new Set(["blocked@example.com"]);
    this.seq = 0;
  }
  async getTest(id) { return this.tests.get(id) ?? null; }
  async getAnswers(id) { return this.answers.get(id) ?? null; }
  async getAttempt(id) { const a = this.attempts.get(id); return a ? structuredClone(a) : null; }
  async isBlocked(email) { return this.blocked.has(email); }
  async getProfileName() { return "Test Student"; }
  async createAttempt(id, data) {
    if (!this.attempts.has(id))
      this.attempts.set(id, { data: structuredClone(data), updateTime: `t${++this.seq}` });
    return structuredClone(this.attempts.get(id));
  }
  async updateAttempt(id, fields, expected) {
    const a = this.attempts.get(id);
    if (!a || a.updateTime !== expected) return false;
    Object.assign(a.data, structuredClone(fields)); a.updateTime = `t${++this.seq}`;
    return true;
  }
  async commitSubmit(id, expected, attemptFields, boardFields) {
    const a = this.attempts.get(id);
    if (!a || a.updateTime !== expected) return false;
    Object.assign(a.data, structuredClone(attemptFields)); a.updateTime = `t${++this.seq}`;
    this.board.set(id, structuredClone(boardFields));
    return true;
  }
}
const store = new FakeStore();
let nowMs = Date.parse("2026-12-23T04:00:00Z");
const app = createApp({
  store: () => store,
  verify: async (token) => {
    if (token === "admin") return { uid: "adminuid", email: "admin@example.com", name: "" };
    const [uid, email] = token.split(":");
    return { uid, email, name: "" };
  },
  now: () => nowMs,
});
const env = { FIREBASE_PROJECT_ID: "proj", FIREBASE_SERVICE_ACCOUNT_JSON: "{}", ADMIN_EMAILS: "admin@example.com", ALLOWED_ORIGINS: "https://eminence-institute.pages.dev" };
const call = (path, token, body, method = "POST") => app.request(path, {
  method,
  headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", Origin: "https://eminence-institute.pages.dev" },
  body: body === undefined ? undefined : JSON.stringify(body),
}, env);

let res = await call("/api/exams/exam1/start", "u1:s1@example.com", {});
assert.equal(res.status, 200);
let body = await res.json();
assert.equal(body.test.questions.length, 4);
assert.ok(!JSON.stringify(body).includes('"answer"'), "answer key must never leave server");
assert.equal(body.answersVersion, 0);
// duplicate start = same attempt, no reset
res = await call("/api/exams/exam1/start", "u1:s1@example.com", {});
assert.equal((await res.json()).startedAt, body.startedAt);
// admin + blocked rejected
assert.equal((await call("/api/exams/exam1/start", "admin", {})).status, 403);
assert.equal((await call("/api/exams/exam1/start", "u9:blocked@example.com", {})).status, 403);
// sync + idempotent replay + validation
res = await call("/api/exams/exam1/sync", "u1:s1@example.com", { answers: { q1: 1, q2: [2, 0] }, markedForReview: ["q3"], answersVersion: 1 });
assert.equal(res.status, 200);
res = await call("/api/exams/exam1/sync", "u1:s1@example.com", { answers: { q1: 0 }, answersVersion: 1 });
assert.equal((await res.json()).duplicate, true);
assert.equal(store.attempts.get("exam1_u1").data.answers.q1, 1, "replay must not overwrite");
res = await call("/api/exams/exam1/sync", "u1:s1@example.com", { answers: { nope: 1 }, answersVersion: 2 });
assert.equal(res.status, 422);
res = await call("/api/exams/exam1/sync", "u1:s1@example.com", { answers: { q1: 9 }, answersVersion: 2 });
assert.equal(res.status, 422);
// submit scores on server; duplicate submit returns same result once
res = await call("/api/exams/exam1/submit", "u1:s1@example.com", { answers: { q1: 1, q2: [0, 2], q3: "7", q4: 2.5 }, markedForReview: [] });
body = await res.json();
assert.equal(res.status, 200); assert.equal(body.score, 16);
res = await call("/api/exams/exam1/submit", "u1:s1@example.com", { answers: { q1: 0 } });
body = await res.json();
assert.equal(body.score, 16); assert.equal(body.duplicate, true);
assert.equal(store.board.get("exam1_u1").score, 16);
// submitted attempt cannot sync; result endpoint minimum fields
assert.equal((await call("/api/exams/exam1/sync", "u1:s1@example.com", { answers: {}, answersVersion: 9 })).status, 409);
res = await call("/api/exams/exam1/result", "u1:s1@example.com", undefined, "GET");
body = await res.json();
assert.equal(body.score, 16); assert.ok(!("answers" in body));
// another student has no result / cannot see u1's
assert.equal((await call("/api/exams/exam1/result", "u2:s2@example.com", undefined, "GET")).status, 404);
// deadline: start then jump past duration+grace
await call("/api/exams/exam1/start", "u3:s3@example.com", {});
nowMs += (180 + 11) * 60_000;
assert.equal((await call("/api/exams/exam1/submit", "u3:s3@example.com", { answers: {} })).status, 410);
nowMs -= (180 + 11) * 60_000;

// --- 200 concurrent students: start+sync+submit, duplicates mixed in ---
const students = Array.from({ length: 200 }, (_, i) => `stu${i}:stu${i}@example.com`);
const results = await Promise.all(students.map(async (tok) => {
  const s = await call("/api/exams/exam1/start", tok, {});
  assert.equal(s.status, 200);
  const sy = await call("/api/exams/exam1/sync", tok, { answers: { q1: 1 }, answersVersion: 1 });
  assert.equal(sy.status, 200);
  const [a, b] = await Promise.all([
    call("/api/exams/exam1/submit", tok, { answers: { q1: 1, q2: [0, 2], q3: "7" } }),
    call("/api/exams/exam1/submit", tok, { answers: { q1: 1, q2: [0, 2], q3: "7" } }),
  ]);
  const [ja, jb] = [await a.json(), await b.json()];
  assert.equal(ja.score, 12); assert.equal(jb.score, 12);
  return ja.score;
}));
assert.equal(results.length, 200);
assert.equal([...store.board.keys()].filter((k) => k.startsWith("exam1_stu")).length, 200);

console.log("All worker tests passed (auth, scoring, idempotency, deadline, 200 concurrent fake students).");
