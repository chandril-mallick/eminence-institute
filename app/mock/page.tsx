"use client";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { collection, doc, getDoc, getDocs, limit, query, serverTimestamp, setDoc, updateDoc, where } from "firebase/firestore";
import { getFirebase } from "@/lib/firebase";
import { isAnswered, questionType, scoreAttempt, SUBJECTS, toMillis, type AnswerKey, type Attempt, type MockTest, type StudentAnswer, type Subject } from "@/lib/mocktest";
import AuthProvider, { useAuth } from "@/components/AuthProvider";
import { examApi, examApiEnabled } from "@/lib/examApi";
import Portal, { NeedLogin, AccountRemoved, AdminAccountNotice, BrandStrip } from "@/components/Portal";

/** Isolated countdown: ticking every second re-renders ONLY this pill,
 *  not the question card + 75-button palette. Deadline is derived from the
 *  server-recorded start time, so refresh/clock display cannot extend it. */
function ExamTimer({ deadlineMs, onExpire }: { deadlineMs: number; onExpire: () => void }) {
  const [left, setLeft] = useState(() => Math.max(0, Math.floor((deadlineMs - Date.now()) / 1000)));
  const firedRef = useRef(false);
  useEffect(() => {
    const tick = () => {
      const l = Math.max(0, Math.floor((deadlineMs - Date.now()) / 1000));
      setLeft(l);
      if (l <= 0 && !firedRef.current) { firedRef.current = true; onExpire(); }
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [deadlineMs, onExpire]);
  const hh = Math.floor(left / 3600);
  const mm = String(Math.floor((left % 3600) / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  return (
    <div className={`rounded-full px-4 py-2 font-mono text-lg font-extrabold ${left < 300 ? "bg-red-600 text-white" : "bg-navy text-white"}`}>
      ⏱ {hh > 0 ? `${hh}:` : ""}{mm}:{ss}
    </div>
  );
}

function ExamInner() {
  const params = useSearchParams();
  const testId = params.get("id") ?? "";
  const { user, profile, active, removed, loading } = useAuth();
  const [test, setTest] = useState<MockTest | null>(null);
  const [error, setError] = useState("");
  const [answers, setAnswers] = useState<Record<string, StudentAnswer>>({});
  const [marked, setMarked] = useState<string[]>([]);
  const [subject, setSubject] = useState<Subject>("Physics");
  const [index, setIndex] = useState(0); // index inside current subject
  const [deadlineMs, setDeadlineMs] = useState<number | null>(null);
  const [saveState, setSaveState] = useState<"saved" | "saving" | "offline" | "failed">("saved");
  const [submitting, setSubmitting] = useState(false);
  const startedAtRef = useRef<number>(Date.now());
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSaveRef = useRef<{ answers: Record<string, StudentAnswer>; marked: string[] } | null>(null);
  const saveRetryRef = useRef(0);
  const hasServerSavedRef = useRef(false);
  const submittedRef = useRef(false);
  // Submit is staged so a retry after a partial failure (e.g. marked
  // submitted but score write dropped) resumes instead of re-sending a
  // write firestore.rules would reject. 0=not submitted, 1=marked
  // submitted, 2=score written, 3=leaderboard written.
  const submitStageRef = useRef(0);
  const scoreResultRef = useRef<ReturnType<typeof scoreAttempt> | null>(null);
  const answersVersionRef = useRef(0); // Worker sync version (Phase 2)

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
        if (examApiEnabled) {
          // Phase 2: Worker creates/retrieves the attempt (server start
          // time) and returns the paper without answers.
          const started = await examApi.start(user, testId);
          if (started.status === "submitted") { location.href = `/score?attempt=${attemptId}`; return; }
          const t = started.test;
          if (!t.questions?.length) { setError("This mock test has no questions yet. Please tell your teacher."); return; }
          let restoredAnswers = started.answers ?? {};
          let restoredMarked = started.markedForReview ?? [];
          try {
            const local = JSON.parse(localStorage.getItem(`mock-backup-${attemptId}`) || "null");
            if (local && typeof local.answersVersion === "number" && local.answersVersion > (started.answersVersion ?? 0)) {
              restoredAnswers = local.answers ?? restoredAnswers;
              restoredMarked = local.markedForReview ?? restoredMarked;
              answersVersionRef.current = local.answersVersion;
            } else answersVersionRef.current = started.answersVersion ?? 0;
          } catch { answersVersionRef.current = started.answersVersion ?? 0; }
          startedAtRef.current = Date.parse(started.startedAt) || Date.now();
          setAnswers(restoredAnswers); setMarked(restoredMarked);
          const firstSubject = SUBJECTS.find((x) => t.questions.some((q) => q.subject === x));
          if (firstSubject) { setSubject(firstSubject); setIndex(0); }
          setTest(t);
          setDeadlineMs(Date.parse(started.deadlineAt) || startedAtRef.current + t.durationMin * 60 * 1000);
          t.questions.forEach((q) => { if (q.imageUrl) { const img = new Image(); img.src = q.imageUrl; } });
          return;
        }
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
            if (local && typeof local.savedAt === "number" && local.savedAt > toMillis((a as { updatedAt?: unknown }).updatedAt)) {
              restoredAnswers = local.answers ?? restoredAnswers;
              restoredMarked = local.markedForReview ?? restoredMarked;
            }
          } catch { /* backup is best-effort only */ }
          setAnswers(restoredAnswers);
          setMarked(restoredMarked);
          startedAtRef.current = toMillis(a.startedAt) || Date.now();
        } else {
          startedAtRef.current = Date.now();
          await setDoc(doc(fb.db, "attempts", attemptId), {
            testId, testTitle: t.title, uid: user.uid,
            studentName: profile?.name || user.displayName || "",
            studentEmail: user.email ?? "",
            status: "in-progress", answers: {}, markedForReview: [],
            // Server-authoritative start: rules require startedAt ==
            // request.time, so the client clock cannot extend the exam.
            startedAt: serverTimestamp(),
          });
        }
        // Open on the first subject that actually has questions (a
        // chapter/sample test may not start with Physics; otherwise the
        // page would sit on "Loading test paper…" forever).
        const firstSubject = SUBJECTS.find((s) => t.questions.some((q) => q.subject === s));
        if (firstSubject) { setSubject(firstSubject); setIndex(0); }
        setTest(t);
        setDeadlineMs(startedAtRef.current + t.durationMin * 60 * 1000);
        // Preload question figures so navigation never waits on an image.
        t.questions.forEach((q) => { if (q.imageUrl) { const img = new Image(); img.src = q.imageUrl; } });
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
      if (examApiEnabled) {
        // Server scores + persists attempt & leaderboard atomically;
        // only then do we leave the exam screen. Duplicate submits are
        // idempotent on the Worker, so retry after a network drop is safe.
        if (saveTimer.current) clearTimeout(saveTimer.current);
        await examApi.submit(user!, test.id, answers, marked);
        submitStageRef.current = 3;
        try { localStorage.removeItem(`mock-backup-${attemptId}`); } catch { /* ignore */ }
        location.href = `/score?attempt=${attemptId}`;
        return;
      }
      if (saveTimer.current) clearTimeout(saveTimer.current);
      // 1) Mark submitted first — firestore.rules only then unlock the answer key.
      if (submitStageRef.current < 1) {
        await updateDoc(doc(fb.db, "attempts", attemptId), {
          status: "submitted", answers, markedForReview: marked, submittedAt: serverTimestamp(),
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
          score: result.score, maxScore: result.maxScore, submittedAt: serverTimestamp(),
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

  const handleExpire = useCallback(() => { submit(); }, [submit]);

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
  // One server write of the pending batch. "Saved" is shown ONLY after
  // Firestore acknowledges; failure keeps the batch pending and retries
  // with exponential backoff (5s -> 10s -> 20s -> 40s cap) and on
  // reconnect. The on-device backup is written instantly on every change,
  // so no acknowledged-or-not answer is lost on refresh/crash.
  const flushSave = useCallback(async () => {
    const fb = getFirebase();
    const pending = pendingSaveRef.current;
    if (!fb || !attemptId || !pending || submittedRef.current) return;
    if (typeof navigator !== "undefined" && !navigator.onLine) { setSaveState("offline"); return; }
    setSaveState("saving");
    try {
      if (examApiEnabled) {
        answersVersionRef.current += 1;
        const version = answersVersionRef.current;
        await examApi.sync(user!, testId, pending.answers, pending.marked, version);
        if (pendingSaveRef.current === pending) pendingSaveRef.current = null;
        saveRetryRef.current = 0; hasServerSavedRef.current = true;
        setSaveState(pendingSaveRef.current ? "saving" : "saved");
        return;
      }
      await updateDoc(doc(fb.db, "attempts", attemptId), {
        answers: pending.answers, markedForReview: pending.marked, updatedAt: serverTimestamp(),
      });
      // Only clear if no newer change arrived while saving.
      if (pendingSaveRef.current === pending) pendingSaveRef.current = null;
      saveRetryRef.current = 0;
      hasServerSavedRef.current = true;
      setSaveState(pendingSaveRef.current ? "saving" : "saved");
    } catch {
      setSaveState(typeof navigator !== "undefined" && !navigator.onLine ? "offline" : "failed");
      const backoff = Math.min(40000, 5000 * 2 ** saveRetryRef.current);
      saveRetryRef.current += 1;
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => { saveTimer.current = null; flushSave(); }, backoff);
    }
  }, [attemptId, testId, user]);

  const scheduleSave = useCallback((nextAnswers: typeof answers, nextMarked: string[]) => {
    if (!attemptId) return;
    try {
      localStorage.setItem(`mock-backup-${attemptId}`, JSON.stringify({
        answers: nextAnswers, markedForReview: nextMarked, savedAt: Date.now(), answersVersion: answersVersionRef.current + 1,
      }));
    } catch { /* storage full/blocked: server autosave still runs */ }
    pendingSaveRef.current = { answers: nextAnswers, marked: nextMarked };
    setSaveState(typeof navigator !== "undefined" && !navigator.onLine ? "offline" : "saving");
    if (saveTimer.current) return; // a batched save is already scheduled
    // First server save comes quickly (~20s) so the attempt is safe early;
    // after that, one batched write per ~3 minutes (quota maths above).
    const delay = hasServerSavedRef.current ? 180000 + Math.random() * 30000 : 20000 + Math.random() * 10000;
    saveTimer.current = setTimeout(() => { saveTimer.current = null; flushSave(); }, delay);
  }, [attemptId, flushSave]);

  // Flush pending answers when connectivity returns or the student leaves
  // the tab (visibilitychange is reliable where unload events are not).
  useEffect(() => {
    const onOnline = () => flushSave();
    const onOffline = () => { if (pendingSaveRef.current) setSaveState("offline"); };
    const onVis = () => { if (document.visibilityState === "hidden") flushSave(); };
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [flushSave]);

  const bySubject = useMemo(() => {
    const map = new Map<Subject, MockTest["questions"]>();
    for (const sub of SUBJECTS) map.set(sub, test ? test.questions.filter((q) => q.subject === sub) : []);
    return map;
  }, [test]);
  const subjectQuestions = bySubject.get(subject) ?? [];
  const question = subjectQuestions[index];
  const answeredCount = Object.values(answers).filter(isAnswered).length;

  function setAnswer(value: StudentAnswer) {
    // Once the submit transition has reached the server, answers are
    // locked even if a later submit stage needs a retry.
    if (!question || submitStageRef.current >= 1) return;
    const next = { ...answers, [question.id]: value };
    setAnswers(next);
    scheduleSave(next, marked);
  }
  function toggleMarked() {
    if (!question || submitStageRef.current >= 1) return;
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
      const count = bySubject.get(nextSubject)?.length ?? 0;
      if (count > 0) { setSubject(nextSubject); setIndex(dir === 1 ? 0 : count - 1); }
    }
  }

  if (loading) return <Portal title="Mock Test"><p className="text-muted">Loading…</p></Portal>;
  if (!user) return <Portal title="Mock Test"><NeedLogin /></Portal>;
  if (profile?.role === "admin") return <Portal title="Mock Test"><AdminAccountNotice /></Portal>;
  if (removed || !active) return <Portal title="Mock Test"><AccountRemoved email={user.email} /></Portal>;
  if (error && !test) return <Portal title="Mock Test"><p className="rounded-2xl bg-red-50 p-6 font-semibold text-red-700">{error}</p></Portal>;
  if (!test || !question) return <Portal title="Mock Test"><p className="text-muted">Loading test paper…</p></Portal>;


  return (
    <Portal title={test.title} wide>
      <div className="flex flex-wrap items-center gap-3">
        {deadlineMs !== null && <ExamTimer deadlineMs={deadlineMs} onExpire={handleExpire} />}
        <span className={`rounded-full px-3 py-1.5 text-xs font-extrabold ${
          saveState === "saved" ? "bg-tealx/10 text-tealx"
          : saveState === "saving" ? "bg-cobalt/10 text-cobalt"
          : "bg-red-50 text-red-700"}`} role="status">
          {saveState === "saved" ? "✓ Saved" : saveState === "saving" ? "Saving…"
            : saveState === "offline" ? "Offline — answers safe on this device" : "Sync failed — retrying"}
        </span>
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
          const qs = bySubject.get(s) ?? [];
          if (!qs.length) return null;
          const done = qs.filter((q) => isAnswered(answers[q.id])).length;
          return (
            <button key={s} onClick={() => { setSubject(s); setIndex(0); }}
              className={`min-h-[44px] rounded-full px-5 font-display font-extrabold ${s === subject ? (s === "Physics" ? "bg-cobalt text-white" : s === "Chemistry" ? "bg-navy text-white" : "bg-chalk text-navy ring-1 ring-border") : "bg-white text-navy ring-1 ring-border"}`}>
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
            {questionType(question) === "multiple" ? " · Multiple correct — select all that apply"
              : questionType(question) === "integer" ? " · Integer type"
              : questionType(question) === "numerical" ? " · Numerical value" : " · Single correct"}
          </p>
          <h2 className="mt-3 whitespace-pre-wrap text-lg font-semibold leading-relaxed">{question.text}</h2>
          {question.imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={question.imageUrl} alt="Question figure" loading="lazy" decoding="async" className="mt-4 max-h-80 w-auto rounded-xl ring-1 ring-border" />
          )}

          {questionType(question) === "single" || questionType(question) === "multiple" ? (
            <div className="mt-5 space-y-3">
              {question.options!.map((opt, i) => {
                const cur = answers[question.id];
                const selected = Array.isArray(cur) ? cur.includes(i) : cur === i;
                return (
                  <button key={i} onClick={() => {
                    if (questionType(question) === "multiple") {
                      const set = new Set(Array.isArray(cur) ? cur : []);
                      if (set.has(i)) set.delete(i); else set.add(i);
                      setAnswer([...set].sort((a, b) => a - b));
                    } else setAnswer(i);
                  }}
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
                type="number" step={questionType(question) === "integer" ? "1" : "any"} inputMode={questionType(question) === "integer" ? "numeric" : "decimal"}
                value={typeof answers[question.id] === "number" || typeof answers[question.id] === "string" ? answers[question.id] as string : ""}
                onChange={(e) => setAnswer(e.target.value)}
                className="mt-1 w-full rounded-xl border border-border px-4 py-3 text-lg outline-none focus:border-cobalt"
                placeholder={questionType(question) === "integer" ? "e.g. 7" : "e.g. 7 or 2.5"}
              />
            </label>
          )}

          <div className="mt-6 flex flex-wrap gap-2">
            <button onClick={() => move(-1)} className="min-h-[44px] rounded-full bg-white px-5 font-bold ring-1 ring-border">← Previous</button>
            <button onClick={toggleMarked}
              className={`min-h-[44px] rounded-full px-5 font-bold ring-1 ${marked.includes(question.id) ? "bg-white text-cobalt ring-2 ring-cobalt" : "bg-white ring-border"}`}>
              {marked.includes(question.id) ? "★ Marked for review" : "☆ Mark for review"}
            </button>
            {isAnswered(answers[question.id]) && (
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
              const answered = isAnswered(answers[q.id]);
              const isMarked = marked.includes(q.id);
              return (
                <button key={q.id} onClick={() => setIndex(i)}
                  className={`grid h-11 place-items-center rounded-xl text-sm font-extrabold ring-1 ${
                    i === index ? "bg-navy text-white ring-navy"
                    : isMarked ? "bg-white text-cobalt ring-2 ring-cobalt"
                    : answered ? "bg-tealx text-white ring-tealx"
                    : "bg-chalk text-graphite ring-border"}`}>
                  {i + 1}
                </button>
              );
            })}
          </div>
          <ul className="mt-4 space-y-1 text-xs font-semibold text-muted">
            <li><span className="mr-2 inline-block h-3 w-3 rounded bg-tealx" />Answered</li>
            <li><span className="mr-2 inline-block h-3 w-3 rounded bg-white ring-2 ring-cobalt" />Marked for review</li>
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
