// Eminence exam API — Cloudflare Worker + Hono (Phase 2).
// Only four student endpoints; everything else (login, dashboard, admin,
// leaderboard reads) stays on the existing Pages + Firestore path.
// The Worker is the ONLY scorer once deployed: answer keys are read here
// via the service account and never returned to students.
import { Hono } from "hono";
import { verifyFirebaseIdToken, AuthError, type StudentIdentity } from "./auth.ts";
import { FirestoreStore, type ExamStore, type AttemptDoc } from "./firestore.ts";
import { scoreAttempt } from "./scoring.ts";
import { validateAnswers, validateMarked, publicQuestion, MAX_BODY_BYTES } from "./validate.ts";

export interface Env {
  FIREBASE_PROJECT_ID: string;
  FIREBASE_SERVICE_ACCOUNT_JSON: string;
  ADMIN_EMAILS?: string;
  ALLOWED_ORIGINS?: string;
}

export interface Deps {
  store: (env: Env) => ExamStore;
  verify: (token: string, projectId: string) => Promise<StudentIdentity>;
  now: () => number;
}

const defaultDeps: Deps = {
  store: (env) => new FirestoreStore(env.FIREBASE_PROJECT_ID, env.FIREBASE_SERVICE_ACCOUNT_JSON),
  verify: (token, projectId) => verifyFirebaseIdToken(token, projectId),
  now: () => Date.now(),
};

const SUBMIT_GRACE_MS = 10 * 60 * 1000; // matches legacy rules grace
const TEST_ID_RE = /^[A-Za-z0-9_-]{1,128}$/;

// Best-effort per-isolate rate limit (a hard global limit needs a paid /
// extra binding; Firebase quotas remain the backstop at 200 students).
const buckets = new Map<string, { count: number; windowStart: number }>();
function rateLimited(key: string, limitPerMin: number, now: number): boolean {
  const b = buckets.get(key);
  if (!b || now - b.windowStart >= 60_000) {
    buckets.set(key, { count: 1, windowStart: now });
    return false;
  }
  b.count += 1;
  return b.count > limitPerMin;
}

function resultView(a: AttemptDoc) {
  return {
    attemptId: `${a.testId}_${a.uid}`,
    testId: a.testId,
    status: a.status,
    score: a.score, maxScore: a.maxScore,
    correct: a.correct, wrong: a.wrong, unattempted: a.unattempted,
    subjectScores: a.subjectScores ?? [],
    submittedAt: a.submittedAt ?? null,
  };
}

export function createApp(deps: Deps = defaultDeps) {
  const app = new Hono<{ Bindings: Env; Variables: { student: StudentIdentity; store: ExamStore } }>();

  app.use("*", async (c, next) => {
    const origins = (c.env.ALLOWED_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    const origin = c.req.header("Origin") ?? "";
    if (origin && origins.includes(origin)) {
      c.header("Access-Control-Allow-Origin", origin);
      c.header("Vary", "Origin");
      c.header("Access-Control-Allow-Headers", "Authorization, Content-Type");
      c.header("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    }
    if (c.req.method === "OPTIONS") return c.body(null, 204);
    await next();
  });

  app.get("/health", (c) => c.json({ ok: true, service: "eminence-exam-api" }));

  app.use("/api/*", async (c, next) => {
    const auth = c.req.header("Authorization") ?? "";
    if (!auth.startsWith("Bearer ")) return c.json({ error: "missing bearer token" }, 401);
    let student: StudentIdentity;
    try {
      student = await deps.verify(auth.slice(7), c.env.FIREBASE_PROJECT_ID);
    } catch (e) {
      if (e instanceof AuthError) return c.json({ error: e.message }, 401);
      return c.json({ error: "token verification failed" }, 401);
    }
    const admins = (c.env.ADMIN_EMAILS ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
    if (admins.includes(student.email))
      return c.json({ error: "admin account cannot take mock tests" }, 403);
    const store = deps.store(c.env);
    if (await store.isBlocked(student.email))
      return c.json({ error: "account removed" }, 403);
    c.set("student", student);
    c.set("store", store);
    await next();
  });

  async function readBody(c: { req: { text(): Promise<string> } }) {
    const text = await c.req.text();
    if (text.length > MAX_BODY_BYTES) return { error: "request too large" as const };
    if (!text) return { body: {} as Record<string, unknown> };
    try { return { body: JSON.parse(text) as Record<string, unknown> }; }
    catch { return { error: "invalid JSON" as const }; }
  }

  function deadlineMs(attempt: AttemptDoc, durationMin: number): number {
    return Date.parse(attempt.startedAt) + durationMin * 60_000;
  }

  app.post("/api/exams/:examId/start", async (c) => {
    const examId = c.req.param("examId");
    if (!TEST_ID_RE.test(examId)) return c.json({ error: "invalid exam id" }, 400);
    const student = c.get("student"), store = c.get("store");
    if (rateLimited(`${student.uid}:start`, 30, deps.now()))
      return c.json({ error: "too many requests" }, 429);
    const test = await store.getTest(examId);
    if (!test) return c.json({ error: "exam not found" }, 404);
    if (test.status !== "published") return c.json({ error: "exam is not live yet" }, 403);
    if (!test.questions?.length) return c.json({ error: "exam has no questions" }, 422);
    const attemptId = `${examId}_${student.uid}`;
    let stored = await store.getAttempt(attemptId);
    if (!stored) {
      const name = (await store.getProfileName(student.uid)) || student.name || "Student";
      stored = await store.createAttempt(attemptId, {
        testId: examId, testTitle: test.title, uid: student.uid,
        studentName: name, studentEmail: student.email,
        status: "in-progress", answers: {}, markedForReview: [],
        startedAt: new Date(deps.now()).toISOString(), answersVersion: 0,
      });
    }
    if (stored.data.uid !== student.uid) return c.json({ error: "attempt belongs to another student" }, 403);
    const a = stored.data;
    return c.json({
      attemptId,
      status: a.status,
      startedAt: a.startedAt,
      deadlineAt: new Date(deadlineMs(a, test.durationMin)).toISOString(),
      serverNow: new Date(deps.now()).toISOString(),
      answers: a.answers ?? {},
      markedForReview: a.markedForReview ?? [],
      answersVersion: a.answersVersion ?? 0,
      test: {
        id: examId, title: test.title, durationMin: test.durationMin,
        marksCorrect: test.marksCorrect, marksWrong: test.marksWrong,
        questions: test.questions.map(publicQuestion),
      },
    });
  });

  app.post("/api/exams/:examId/sync", async (c) => {
    const examId = c.req.param("examId");
    if (!TEST_ID_RE.test(examId)) return c.json({ error: "invalid exam id" }, 400);
    const student = c.get("student"), store = c.get("store");
    if (rateLimited(`${student.uid}:sync`, 120, deps.now()))
      return c.json({ error: "too many requests" }, 429);
    const { body, error } = await readBody(c);
    if (error || !body) return c.json({ error: error ?? "invalid body" }, 400);
    const version = body.answersVersion;
    if (!Number.isInteger(version) || (version as number) < 0)
      return c.json({ error: "answersVersion must be a non-negative integer" }, 400);
    const [test, stored] = await Promise.all([
      store.getTest(examId), store.getAttempt(`${examId}_${student.uid}`),
    ]);
    if (!test) return c.json({ error: "exam not found" }, 404);
    if (!stored) return c.json({ error: "attempt not started" }, 409);
    const a = stored.data;
    if (a.uid !== student.uid) return c.json({ error: "attempt belongs to another student" }, 403);
    if (a.status === "submitted") return c.json({ error: "already submitted" }, 409);
    if (deps.now() > deadlineMs(a, test.durationMin) + SUBMIT_GRACE_MS)
      return c.json({ error: "exam deadline passed" }, 410);
    // Idempotent sync: a replayed/older version is acknowledged, not stored.
    if ((version as number) <= (a.answersVersion ?? 0))
      return c.json({ saved: true, answersVersion: a.answersVersion ?? 0, duplicate: true });
    const va = validateAnswers(test.questions, body.answers ?? {});
    if ("error" in va) return c.json({ error: va.error }, 422);
    const vm = validateMarked(test.questions, body.markedForReview);
    if ("error" in vm) return c.json({ error: vm.error }, 422);
    const ok = await store.updateAttempt(`${examId}_${student.uid}`, {
      answers: va.answers, markedForReview: vm.marked,
      answersVersion: version, updatedAt: new Date(deps.now()).toISOString(),
    }, stored.updateTime);
    if (!ok) {
      const fresh = await store.getAttempt(`${examId}_${student.uid}`);
      if (fresh?.data.status === "submitted") return c.json({ error: "already submitted" }, 409);
      if (fresh && (fresh.data.answersVersion ?? 0) >= (version as number))
        return c.json({ saved: true, answersVersion: fresh.data.answersVersion, duplicate: true });
      return c.json({ error: "sync conflict, retry" }, 409);
    }
    return c.json({ saved: true, answersVersion: version });
  });

  app.post("/api/exams/:examId/submit", async (c) => {
    const examId = c.req.param("examId");
    if (!TEST_ID_RE.test(examId)) return c.json({ error: "invalid exam id" }, 400);
    const student = c.get("student"), store = c.get("store");
    if (rateLimited(`${student.uid}:submit`, 30, deps.now()))
      return c.json({ error: "too many requests" }, 429);
    const { body, error } = await readBody(c);
    if (error || !body) return c.json({ error: error ?? "invalid body" }, 400);
    const attemptId = `${examId}_${student.uid}`;
    const [test, stored] = await Promise.all([store.getTest(examId), store.getAttempt(attemptId)]);
    if (!test) return c.json({ error: "exam not found" }, 404);
    if (!stored) return c.json({ error: "attempt not started" }, 409);
    const a = stored.data;
    if (a.uid !== student.uid) return c.json({ error: "attempt belongs to another student" }, 403);
    // Idempotent submit: a repeat returns the already-persisted result.
    if (a.status === "submitted" && typeof a.score === "number")
      return c.json({ ...resultView(a), duplicate: true });
    if (deps.now() > deadlineMs(a, test.durationMin) + SUBMIT_GRACE_MS)
      return c.json({ error: "exam deadline passed" }, 410);
    // Final answers may ride with submit; otherwise score the last sync.
    let answers = a.answers ?? {};
    let marked = a.markedForReview ?? [];
    if (body.answers !== undefined) {
      const va = validateAnswers(test.questions, body.answers);
      if ("error" in va) return c.json({ error: va.error }, 422);
      answers = va.answers;
    }
    if (body.markedForReview !== undefined) {
      const vm = validateMarked(test.questions, body.markedForReview);
      if ("error" in vm) return c.json({ error: vm.error }, 422);
      marked = vm.marked;
    }
    const key = await store.getAnswers(examId);
    if (!key) return c.json({ error: "answer key not configured for this exam" }, 422);
    const result = scoreAttempt(test, key, answers);
    const submittedAt = new Date(deps.now()).toISOString();
    const attemptFields = {
      status: "submitted", answers, markedForReview: marked, submittedAt,
      score: result.score, maxScore: result.maxScore,
      correct: result.correct, wrong: result.wrong, unattempted: result.unattempted,
      subjectScores: result.subjectScores,
    };
    const ok = await store.commitSubmit(attemptId, stored.updateTime, attemptFields, {
      testId: examId, uid: student.uid, studentName: a.studentName,
      score: result.score, maxScore: result.maxScore, submittedAt,
    });
    if (!ok) {
      // Lost a concurrent-submit race: return the winner's persisted result.
      const fresh = await store.getAttempt(attemptId);
      if (fresh?.data.status === "submitted" && typeof fresh.data.score === "number")
        return c.json({ ...resultView(fresh.data), duplicate: true });
      return c.json({ error: "submit conflict, retry" }, 409);
    }
    return c.json(resultView({ ...a, ...attemptFields } as AttemptDoc));
  });

  app.get("/api/exams/:examId/result", async (c) => {
    const examId = c.req.param("examId");
    if (!TEST_ID_RE.test(examId)) return c.json({ error: "invalid exam id" }, 400);
    const student = c.get("student"), store = c.get("store");
    if (rateLimited(`${student.uid}:result`, 120, deps.now()))
      return c.json({ error: "too many requests" }, 429);
    const stored = await store.getAttempt(`${examId}_${student.uid}`);
    if (!stored) return c.json({ error: "attempt not found" }, 404);
    if (stored.data.uid !== student.uid)
      return c.json({ error: "attempt belongs to another student" }, 403);
    if (stored.data.status !== "submitted")
      return c.json({ error: "not submitted yet", status: stored.data.status }, 409);
    return c.json(resultView(stored.data));
  });

  app.onError((err, c) => {
    console.error("exam api error", err);
    return c.json({ error: "internal error" }, 500);
  });
  return app;
}

export default createApp();
