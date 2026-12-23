"use client";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { collection, doc, getDoc, getDocs, limit, query, setDoc, updateDoc, where } from "firebase/firestore";
import { getFirebase } from "@/lib/firebase";
import { scoreAttempt, SUBJECTS, type AnswerKey, type Attempt, type MockTest, type Subject } from "@/lib/mocktest";
import AuthProvider, { useAuth } from "@/components/AuthProvider";
import Portal, { NeedLogin, AccountRemoved, AdminAccountNotice, BrandStrip } from "@/components/Portal";

function ExamInner() {
  const params = useSearchParams();
  const testId = params.get("id") ?? "";
  const { user, profile, active, removed, loading } = useAuth();
  const [test, setTest] = useState<MockTest | null>(null);
  const [error, setError] = useState("");
  const [answers, setAnswers] = useState<Record<string, number | string>>({});
  const [marked, setMarked] = useState<string[]>([]);
  const [subject, setSubject] = useState<Subject>("Physics");
  const [index, setIndex] = useState(0); // index inside current subject
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const startedAtRef = useRef<number>(Date.now());
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSaveRef = useRef<{ answers: Record<string, number | string>; marked: string[] } | null>(null);
  const hasServerSavedRef = useRef(false);
  const submittedRef = useRef(false);
  // Submit is staged so a retry after a partial failure (e.g. marked
  // submitted but score write dropped) resumes instead of re-sending a
  // write firestore.rules would reject. 0=not submitted, 1=marked
  // submitted, 2=score written, 3=leaderboard written.
  const submitStageRef = useRef(0);
  const scoreResultRef = useRef<ReturnType<typeof scoreAttempt> | null>(null);

  const attemptId = user && testId ? `${testId}_${user.uid}` : "";
  const loadedForRef = useRef("");

  // Load test (ONE document read) + any in-progress attempt to resume.
  useEffect(() => {
    const fb = getFirebase();
    if (!fb || !user || !testId || !active || profile?.role !== "student") return;
    if (loadedForRef.current === attemptId) return;
    loadedForRef.current = attemptId;
    (async () => {
      try {
        // NOTE: do NOT getDoc(attempts/{attemptId}) here. On a student's
        // FIRST start that document does not exist yet, and the rules'
        // `resource.data.uid == request.auth.uid` check then errors on the
        // null resource -> permission-denied -> "Could not load the test"
        // for every first attempt (the sample-test bug). A list query
        // constrained to the student's own uid returns empty instead.
        // (firestore.rules also now allows get of a not-yet-created own
        // attempt, but this query works even before rules are redeployed.
        // Two equality filters need no composite index.)
        const [testSnap, attemptQuery] = await Promise.all([
          getDoc(doc(fb.db, "mockTests", testId)),
          getDocs(query(
            collection(fb.db, "attempts"),
            where("uid", "==", user.uid),
            where("testId", "==", testId),
            limit(1)
          )),
        ]);
        const attemptSnap = attemptQuery.docs[0];
        if (!testSnap.exists()) { setError("This mock test was not found."); return; }
        const t = { id: testSnap.id, ...testSnap.data() } as MockTest;
        if (t.status !== "published") {
          setError("This mock test is not live yet."); return;
        }
        if (!t.questions?.length) {
          setError("This mock test has no questions yet. Please tell your teacher."); return;
        }
        if (attemptSnap) {
          const a = attemptSnap.data() as Attempt & { updatedAt?: number };
          if (a.status === "submitted") { location.href = `/score?attempt=${attemptId}`; return; }
          // On-device backup wins if it is newer than the last server
          // autosave (covers refresh/crash/internet drop mid-exam).
          let restoredAnswers = a.answers ?? {};
          let restoredMarked = a.markedForReview ?? [];
          try {
            const local = JSON.parse(localStorage.getItem(`mock-backup-${attemptId}`) || "null");
            if (local && typeof local.savedAt === "number" && local.savedAt > (a.updatedAt ?? 0)) {
              restoredAnswers = local.answers ?? restoredAnswers;
              restoredMarked = local.markedForReview ?? restoredMarked;
            }
          } catch { /* backup is best-effort only */ }
          setAnswers(restoredAnswers);
          setMarked(restoredMarked);
          startedAtRef.current = a.startedAt;
        } else {
          startedAtRef.current = Date.now();
          await setDoc(doc(fb.db, "attempts", attemptId), {
            testId, testTitle: t.title, uid: user.uid,
            studentName: profile?.name || user.displayName || "",
            studentEmail: user.email ?? "",
            status: "in-progress", answers: {}, markedForReview: [],
            startedAt: startedAtRef.current,
          });
        }
        // Open on the first subject that actually has questions (a
        // chapter/sample test may not start with Physics; otherwise the
        // page would sit on "Loading test paper…" forever).
        const firstSubject = SUBJECTS.find((s) => t.questions.some((q) => q.subject === s));
        if (firstSubject) { setSubject(firstSubject); setIndex(0); }
        setTest(t);
        const elapsed = Math.floor((Date.now() - startedAtRef.current) / 1000);
        setSecondsLeft(Math.max(0, t.durationMin * 60 - elapsed));
      } catch (e) {
        // Allow a retry on refresh/remount and surface the real code so a
        // rules/index problem is not mistaken for an internet problem.
        loadedForRef.current = "";
        const code = (e as { code?: string })?.code;
        console.error("Mock test load failed:", e);
        setError(
          code === "permission-denied"
            ? "Could not load the test (permission-denied). Your account may have been removed — please tell your teacher."
            : `Could not load the test${code ? ` (${code})` : ""}. Check your internet and refresh.`
        );
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, testId, active, profile?.role]);

  const submit = useCallback(async () => {
    const fb = getFirebase();
    if (!fb || !test || submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    try {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      // 1) Mark submitted first — firestore.rules only then unlock the answer key.
      if (submitStageRef.current < 1) {
        await updateDoc(doc(fb.db, "attempts", attemptId), {
          status: "submitted", answers, markedForReview: marked, submittedAt: Date.now(),
        });
        submitStageRef.current = 1;
      }
      // 2) Read answer key and score (realtime scorecard reads this doc).
      if (submitStageRef.current < 2) {
        if (!scoreResultRef.current) {
          const keySnap = await getDoc(doc(fb.db, "mockTests", test.id, "private", "answers"));
          const key = (keySnap.data()?.answers ?? {}) as AnswerKey;
          scoreResultRef.current = scoreAttempt(test, key, answers);
        }
        await updateDoc(doc(fb.db, "attempts", attemptId), { ...scoreResultRef.current });
        submitStageRef.current = 2;
      }
      const result = scoreResultRef.current!;
      // Leaderboard entry (name + score only — no email/answers exposed).
      if (submitStageRef.current < 3) {
        await setDoc(doc(fb.db, "leaderboard", attemptId), {
          testId: test.id, uid: user!.uid,
          studentName: profile?.name || user!.displayName || "Student",
          score: result.score, maxScore: result.maxScore, submittedAt: Date.now(),
        });
        submitStageRef.current = 3;
      }
      try { localStorage.removeItem(`mock-backup-${attemptId}`); } catch { /* ignore */ }
      location.href = `/score?attempt=${attemptId}`;
    } catch {
      submittedRef.current = false;
      setSubmitting(false);
      setError("Submit failed — check internet and tap Submit again. Your answers are saved.");
    }
  }, [test, answers, marked, attemptId, user, profile]);

  // Countdown; auto-submit at zero.
  useEffect(() => {
    if (secondsLeft === null) return;
    if (secondsLeft <= 0) { submit(); return; }
    const t = setTimeout(() => setSecondsLeft((s) => (s === null ? s : s - 1)), 1000);
    return () => clearTimeout(t);
  }, [secondsLeft, submit]);

  // Autosave, tuned for 200 students starting/submitting together on the
  // free Spark quota (20,000 writes/day):
  //  - every change is backed up instantly on-device (localStorage), so a
  //    refresh/crash never loses answers even between server saves;
  //  - server writes are THROTTLED to one per ~3 minutes (+ up to 30s random
  //    jitter so 200 students never write in one spike), batching every
  //    answer given in that window into a single write. A 3-hour exam then
  //    costs at most ~60 autosave writes per student (~12,000 for 200),
  //    leaving headroom for starts/submits inside the daily quota. Saving
  //    on every answer instead would cost up to 75 writes per student
  //    (15,000) before submits — too close to the limit;
  //  - submit always writes the final answers immediately, so the throttle
  //    never delays the result;
  //  - each student writes ONLY their own attempt doc — no hot document,
  //    no contention.
  const scheduleSave = useCallback((nextAnswers: typeof answers, nextMarked: string[]) => {
    const fb = getFirebase();
    if (!fb || !attemptId) return;
    try {
      localStorage.setItem(`mock-backup-${attemptId}`, JSON.stringify({
        answers: nextAnswers, markedForReview: nextMarked, savedAt: Date.now(),
      }));
    } catch { /* storage full/blocked: server autosave still runs */ }
    pendingSaveRef.current = { answers: nextAnswers, marked: nextMarked };
    if (saveTimer.current) return; // a batched save is already scheduled
    // First server save comes quickly (~20s) so the attempt is safe early;
    // after that, one batched write per ~3 minutes.
    const delay = hasServerSavedRef.current ? 180000 + Math.random() * 30000 : 20000 + Math.random() * 10000;
    saveTimer.current = setTimeout(() => {
      saveTimer.current = null;
      hasServerSavedRef.current = true;
      const pending = pendingSaveRef.current;
      pendingSaveRef.current = null;
      if (!pending || submittedRef.current) return;
      updateDoc(doc(fb.db, "attempts", attemptId), {
        answers: pending.answers, markedForReview: pending.marked, updatedAt: Date.now(),
      }).catch(() => { /* next change retries; on-device backup holds answers */ });
    }, delay);
  }, [attemptId]);

  const subjectQuestions = useMemo(
    () => (test ? test.questions.filter((q) => q.subject === subject) : []),
    [test, subject]
  );
  const question = subjectQuestions[index];
  const answeredCount = Object.values(answers).filter((v) => v !== "" && v !== undefined).length;

  function setAnswer(value: number | string) {
    if (!question) return;
    const next = { ...answers, [question.id]: value };
    setAnswers(next);
    scheduleSave(next, marked);
  }
  function toggleMarked() {
    if (!question) return;
    const next = marked.includes(question.id)
      ? marked.filter((m) => m !== question.id)
      : [...marked, question.id];
    setMarked(next);
    scheduleSave(answers, next);
  }
  function move(dir: 1 | -1) {
    if (index + dir >= 0 && index + dir < subjectQuestions.length) { setIndex(index + dir); return; }
    const si = SUBJECTS.indexOf(subject) + dir;
    if (si >= 0 && si < SUBJECTS.length && test) {
      const nextSubject = SUBJECTS[si];
      const count = test.questions.filter((q) => q.subject === nextSubject).length;
      if (count > 0) { setSubject(nextSubject); setIndex(dir === 1 ? 0 : count - 1); }
    }
  }

  if (loading) return <Portal title="Mock Test"><p className="text-muted">Loading…</p></Portal>;
  if (!user) return <Portal title="Mock Test"><NeedLogin /></Portal>;
  if (profile?.role === "admin") return <Portal title="Mock Test"><AdminAccountNotice /></Portal>;
  if (removed || !active) return <Portal title="Mock Test"><AccountRemoved email={user.email} /></Portal>;
  if (error && !test) return <Portal title="Mock Test"><p className="rounded-2xl bg-red-50 p-6 font-semibold text-red-700">{error}</p></Portal>;
  if (!test || !question) return <Portal title="Mock Test"><p className="text-muted">Loading test paper…</p></Portal>;

  const mm = String(Math.floor((secondsLeft ?? 0) / 60)).padStart(2, "0");
  const ss = String((secondsLeft ?? 0) % 60).padStart(2, "0");
  const lowTime = (secondsLeft ?? 0) < 300;

  return (
    <Portal title={test.title} wide>
      <div className="flex flex-wrap items-center gap-3">
        <div className={`rounded-full px-4 py-2 font-mono text-lg font-extrabold ${lowTime ? "bg-red-600 text-white" : "bg-navy text-amberx"}`}>
          ⏱ {mm}:{ss}
        </div>
        <span className="text-sm font-bold text-graphite">
          Answered {answeredCount} / {test.questions.length} · +{test.marksCorrect} / −{test.marksWrong}
        </span>
        <button
          disabled={submitting}
          onClick={() => { if (confirm(`Submit test? You answered ${answeredCount} of ${test.questions.length}. This cannot be changed.`)) submit(); }}
          className="ml-auto min-h-[44px] rounded-full bg-tealx px-6 font-display font-extrabold text-white hover:brightness-110 disabled:opacity-60"
        >
          {submitting ? "Submitting…" : "Submit Test"}
        </button>
      </div>
      <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-white ring-1 ring-border" aria-label="Questions answered">
        <div className="h-full rounded-full bg-tealx transition-all" style={{ width: `${test.questions.length ? Math.round((answeredCount / test.questions.length) * 100) : 0}%` }} />
      </div>
      {error && <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</p>}

      <div className="mt-4 flex flex-wrap gap-2">
        {SUBJECTS.map((s) => {
          const qs = test.questions.filter((q) => q.subject === s);
          if (!qs.length) return null;
          const done = qs.filter((q) => answers[q.id] !== undefined && answers[q.id] !== "").length;
          return (
            <button key={s} onClick={() => { setSubject(s); setIndex(0); }}
              className={`min-h-[44px] rounded-full px-5 font-display font-extrabold ${s === subject ? (s === "Physics" ? "bg-cobalt text-white" : s === "Chemistry" ? "bg-tealx text-white" : "bg-amberx text-navy") : "bg-white text-navy ring-1 ring-border"}`}>
              {s} · {done}/{qs.length}
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_280px]">
        <section className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-border">
          <BrandStrip />
          <div className="p-6">
          <p className="text-xs font-extrabold uppercase tracking-wider text-muted">
            {subject} · Section {question.section} · Question {index + 1} of {subjectQuestions.length}
            {question.section === "B" ? " · Numerical value" : " · Single correct"}
          </p>
          <h2 className="mt-3 whitespace-pre-wrap text-lg font-semibold leading-relaxed">{question.text}</h2>
          {question.imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={question.imageUrl} alt="Question figure" className="mt-4 max-h-80 w-auto rounded-xl ring-1 ring-border" />
          )}

          {question.section === "A" ? (
            <div className="mt-5 space-y-3">
              {question.options!.map((opt, i) => {
                const selected = answers[question.id] === i;
                return (
                  <button key={i} onClick={() => setAnswer(i)}
                    className={`flex min-h-[52px] w-full items-center gap-3 rounded-2xl px-4 py-3 text-left font-semibold ring-1 transition ${selected ? "bg-cobalt text-white ring-cobalt" : "bg-chalk ring-border hover:ring-cobalt"}`}>
                    <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full font-extrabold ${selected ? "bg-white text-cobalt" : "bg-white text-navy ring-1 ring-border"}`}>
                      {"ABCD"[i]}
                    </span>
                    {opt}
                  </button>
                );
              })}
            </div>
          ) : (
            <label className="mt-5 block max-w-xs text-sm font-bold">
              Your answer (number)
              <input
                type="number" step="any" inputMode="decimal"
                value={answers[question.id] ?? ""}
                onChange={(e) => setAnswer(e.target.value)}
                className="mt-1 w-full rounded-xl border border-border px-4 py-3 text-lg outline-none focus:border-cobalt"
                placeholder="e.g. 7 or 2.5"
              />
            </label>
          )}

          <div className="mt-6 flex flex-wrap gap-2">
            <button onClick={() => move(-1)} className="min-h-[44px] rounded-full bg-white px-5 font-bold ring-1 ring-border">← Previous</button>
            <button onClick={toggleMarked}
              className={`min-h-[44px] rounded-full px-5 font-bold ring-1 ${marked.includes(question.id) ? "bg-amberx text-navy ring-amberx" : "bg-white ring-border"}`}>
              {marked.includes(question.id) ? "★ Marked for review" : "☆ Mark for review"}
            </button>
            {answers[question.id] !== undefined && answers[question.id] !== "" && (
              <button onClick={() => setAnswer("")} className="min-h-[44px] rounded-full bg-white px-5 font-bold text-red-600 ring-1 ring-border">Clear</button>
            )}
            <button onClick={() => move(1)} className="ml-auto min-h-[44px] rounded-full bg-navy px-6 font-display font-extrabold text-white">Save & Next →</button>
          </div>
          </div>
        </section>

        <aside className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-border">
          <h3 className="font-display font-extrabold">{subject} palette</h3>
          <div className="mt-3 grid grid-cols-5 gap-2">
            {subjectQuestions.map((q, i) => {
              const answered = answers[q.id] !== undefined && answers[q.id] !== "";
              const isMarked = marked.includes(q.id);
              return (
                <button key={q.id} onClick={() => setIndex(i)}
                  className={`grid h-11 place-items-center rounded-xl text-sm font-extrabold ring-1 ${
                    i === index ? "bg-navy text-amberx ring-navy"
                    : isMarked ? "bg-amberx text-navy ring-amberx"
                    : answered ? "bg-tealx text-white ring-tealx"
                    : "bg-chalk text-graphite ring-border"}`}>
                  {i + 1}
                </button>
              );
            })}
          </div>
          <ul className="mt-4 space-y-1 text-xs font-semibold text-muted">
            <li><span className="mr-2 inline-block h-3 w-3 rounded bg-tealx" />Answered</li>
            <li><span className="mr-2 inline-block h-3 w-3 rounded bg-amberx" />Marked for review</li>
            <li><span className="mr-2 inline-block h-3 w-3 rounded bg-chalk ring-1 ring-border" />Not answered</li>
          </ul>
          <p className="mt-4 text-xs text-muted">Answers save automatically on this device and to the server every few minutes. If internet drops, refresh and resume — timer keeps running from your start time.</p>
        </aside>
      </div>
    </Portal>
  );
}

export default function MockPage() {
  return (
    <AuthProvider>
      <Suspense fallback={<p className="p-6 text-muted">Loading…</p>}>
        <ExamInner />
      </Suspense>
    </AuthProvider>
  );
}
