// Firestore access from the Worker via REST + a dedicated service account.
// The service-account JSON lives ONLY as a Cloudflare Worker secret
// (FIREBASE_SERVICE_ACCOUNT_JSON) — never in git, never in the frontend.
// Server access bypasses firestore.rules, so ALL authorisation is enforced
// in src/index.ts before any call here.
import type { Question, AnswerKey, StudentAnswer } from "./scoring.ts";

export interface TestDoc {
  title: string; status: string; durationMin: number;
  marksCorrect: number; marksWrong: number; questions: Question[];
}
export interface AttemptDoc {
  testId: string; testTitle: string; uid: string;
  studentName: string; studentEmail: string;
  status: "in-progress" | "submitted";
  answers: Record<string, StudentAnswer>;
  markedForReview: string[];
  startedAt: string; // ISO timestamp
  submittedAt?: string;
  answersVersion?: number;
  score?: number; maxScore?: number;
  correct?: number; wrong?: number; unattempted?: number;
  subjectScores?: unknown[];
  [k: string]: unknown;
}
export interface StoredAttempt { data: AttemptDoc; updateTime: string }

export interface ExamStore {
  getTest(testId: string): Promise<TestDoc | null>;
  getAnswers(testId: string): Promise<AnswerKey | null>;
  getAttempt(attemptId: string): Promise<StoredAttempt | null>;
  isBlocked(email: string): Promise<boolean>;
  getProfileName(uid: string): Promise<string>;
  /** Create only if absent. Returns the stored attempt either way. */
  createAttempt(attemptId: string, data: AttemptDoc): Promise<StoredAttempt>;
  /** Conditional update; returns false on updateTime precondition failure. */
  updateAttempt(attemptId: string, fields: Record<string, unknown>, expectedUpdateTime: string): Promise<boolean>;
  /** Atomically write scored attempt + leaderboard, guarded by the
   *  attempt's updateTime so duplicate/concurrent submits cannot both win.
   *  Returns false if the precondition failed (someone else submitted). */
  commitSubmit(attemptId: string, expectedUpdateTime: string,
    attemptFields: Record<string, unknown>, leaderboardFields: Record<string, unknown>): Promise<boolean>;
}

// ---- Firestore REST value codec (subset used by this app) ----
export function encodeValue(v: unknown): Record<string, unknown> {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === "boolean") return { booleanValue: v };
  if (typeof v === "number")
    return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === "string") return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(encodeValue) } };
  if (typeof v === "object")
    return { mapValue: { fields: encodeFields(v as Record<string, unknown>) } };
  throw new Error(`cannot encode ${typeof v}`);
}
const TIMESTAMP_FIELDS = new Set(["startedAt", "submittedAt", "updatedAt"]);
export function encodeFields(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined) continue;
    // Keep Firestore timestamp type for time fields (legacy client wrote
    // serverTimestamp()); ISO strings from the Worker become timestampValue.
    out[k] = TIMESTAMP_FIELDS.has(k) && typeof v === "string"
      ? { timestampValue: v } : encodeValue(v);
  }
  return out;
}
export function decodeValue(v: Record<string, unknown>): unknown {
  if ("nullValue" in v) return null;
  if ("booleanValue" in v) return v.booleanValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  if ("stringValue" in v) return v.stringValue;
  if ("timestampValue" in v) return v.timestampValue;
  if ("arrayValue" in v)
    return ((v.arrayValue as { values?: Record<string, unknown>[] }).values ?? []).map(decodeValue);
  if ("mapValue" in v)
    return decodeFields((v.mapValue as { fields?: Record<string, Record<string, unknown>> }).fields ?? {});
  return null;
}
export function decodeFields(fields: Record<string, Record<string, unknown>>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(fields)) out[k] = decodeValue(v);
  return out;
}

// ---- Service-account OAuth (JWT bearer -> access token, cached) ----
interface ServiceAccount { client_email: string; private_key: string; token_uri?: string }
let tokenCache: { token: string; expiresAt: number } | null = null;

function b64url(bytes: Uint8Array): string {
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function accessToken(sa: ServiceAccount): Promise<string> {
  if (tokenCache && tokenCache.expiresAt > Date.now() + 60_000) return tokenCache.token;
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(new TextEncoder().encode(JSON.stringify({ alg: "RS256", typ: "JWT" })));
  const claims = b64url(new TextEncoder().encode(JSON.stringify({
    iss: sa.client_email,
    scope: "https://www.googleapis.com/auth/datastore",
    aud: sa.token_uri ?? "https://oauth2.googleapis.com/token",
    iat: now, exp: now + 3600,
  })));
  const pem = sa.private_key.replace(/-----[^-]+-----/g, "").replace(/\s/g, "");
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey(
    "pkcs8", der as BufferSource,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"],
  );
  const sig = new Uint8Array(await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5", key,
    new TextEncoder().encode(`${header}.${claims}`) as BufferSource,
  ));
  const jwt = `${header}.${claims}.${b64url(sig)}`;
  const res = await fetch(sa.token_uri ?? "https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: jwt,
    }),
  });
  if (!res.ok) throw new Error(`service account token exchange failed (${res.status})`);
  const body = (await res.json()) as { access_token: string; expires_in: number };
  tokenCache = { token: body.access_token, expiresAt: Date.now() + body.expires_in * 1000 };
  return body.access_token;
}

export class FirestoreStore implements ExamStore {
  private base: string;
  private sa: ServiceAccount;
  constructor(projectId: string, serviceAccountJson: string) {
    this.base = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents`;
    this.sa = JSON.parse(serviceAccountJson) as ServiceAccount;
    if (!this.sa.client_email || !this.sa.private_key)
      throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON is missing client_email/private_key");
  }
  private async req(path: string, init: RequestInit = {}): Promise<Response> {
    const token = await accessToken(this.sa);
    return fetch(`${this.base}${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
    });
  }
  private async getDoc(path: string): Promise<{ data: Record<string, unknown>; updateTime: string } | null> {
    const res = await this.req(`/${path.split("/").map(encodeURIComponent).join("/")}`);
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`firestore get ${path} failed (${res.status})`);
    const body = (await res.json()) as { fields?: Record<string, Record<string, unknown>>; updateTime: string };
    return { data: decodeFields(body.fields ?? {}), updateTime: body.updateTime };
  }
  async getTest(testId: string) {
    const d = await this.getDoc(`mockTests/${testId}`);
    return d ? (d.data as unknown as TestDoc) : null;
  }
  async getAnswers(testId: string) {
    const d = await this.getDoc(`mockTests/${testId}/private/answers`);
    return d ? ((d.data.answers ?? {}) as AnswerKey) : null;
  }
  async getAttempt(attemptId: string): Promise<StoredAttempt | null> {
    const d = await this.getDoc(`attempts/${attemptId}`);
    return d ? { data: d.data as unknown as AttemptDoc, updateTime: d.updateTime } : null;
  }
  async isBlocked(email: string) {
    return (await this.getDoc(`blockedEmails/${email}`)) !== null;
  }
  async getProfileName(uid: string) {
    const d = await this.getDoc(`users/${uid}`);
    return typeof d?.data.name === "string" ? d.data.name : "";
  }
  async createAttempt(attemptId: string, data: AttemptDoc): Promise<StoredAttempt> {
    // One atomic commit: create-only precondition + startedAt = Firestore
    // server time (REQUEST_TIME transform), so no client clock is trusted
    // and a concurrent duplicate start cannot create a second attempt.
    const fields = { ...data, startedAt: undefined };
    const created = await this.commit([{
      update: {
        name: this.docName("attempts", attemptId),
        fields: encodeFields(fields as Record<string, unknown>),
      },
      updateTransforms: [{ fieldPath: "startedAt", setToServerValue: "REQUEST_TIME" }],
      currentDocument: { exists: false },
    }]);
    const stored = await this.getAttempt(attemptId);
    if (stored) return stored;
    throw new Error(created ? "attempt created but not readable" : "attempt create conflict");
  }
  private docName(collection: string, id: string): string {
    return `${this.base.split("/documents")[0]}/documents/${collection}/${id}`;
  }
  private async commit(writes: unknown[]): Promise<boolean> {
    const res = await this.req(`:commit`, {
      method: "POST", body: JSON.stringify({ writes }),
    });
    if (res.ok) return true;
    if (res.status === 409 || res.status === 412 || res.status === 400) {
      const text = await res.text().catch(() => "");
      if (/FAILED_PRECONDITION|already exists/i.test(text)) return false;
      throw new Error(`firestore commit failed (${res.status})`);
    }
    throw new Error(`firestore commit failed (${res.status})`);
  }
  async updateAttempt(attemptId: string, fields: Record<string, unknown>, expectedUpdateTime: string) {
    return this.commit([{
      update: { name: this.docName("attempts", attemptId), fields: encodeFields(fields) },
      updateMask: { fieldPaths: Object.keys(fields) },
      currentDocument: { updateTime: expectedUpdateTime },
    }]);
  }
  async commitSubmit(attemptId: string, expectedUpdateTime: string,
    attemptFields: Record<string, unknown>, leaderboardFields: Record<string, unknown>) {
    return this.commit([
      {
        update: { name: this.docName("attempts", attemptId), fields: encodeFields(attemptFields) },
        updateMask: { fieldPaths: Object.keys(attemptFields) },
        currentDocument: { updateTime: expectedUpdateTime },
      },
      {
        update: { name: this.docName("leaderboard", attemptId), fields: encodeFields(leaderboardFields) },
        updateMask: { fieldPaths: Object.keys(leaderboardFields) },
      },
    ]);
  }
}
