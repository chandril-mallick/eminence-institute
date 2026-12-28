"use client";
import { useEffect, useMemo, useState } from "react";
import {
  addDoc, collection, deleteDoc, doc, getDocs, onSnapshot, query, setDoc, updateDoc, where,
} from "firebase/firestore";
import { getFirebase } from "@/lib/firebase";
import {
  JEE_MAIN_PATTERN, SAMPLE_UPLOAD_JSON, parseQuestionsCsv, parseQuestionsJson,
  patternWarnings, toMillis, type Attempt, type MockTest, type ParsedUpload,
} from "@/lib/mocktest";
import AuthProvider, { useAuth } from "@/components/AuthProvider";
import Portal, { NeedLogin, BrandStrip } from "@/components/Portal";

interface StudentRow {
  uid: string; email: string; name?: string; classLevel?: string;
  targetExam?: string; board?: string; phone?: string; school?: string;
  status?: string; registeredAt?: { seconds?: number }; createdAt?: { seconds?: number };
}

function AdminInner() {
  const { user, profile, loading } = useAuth();
  const [tests, setTests] = useState<MockTest[]>([]);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [liveSubmitted, setLiveSubmitted] = useState<Attempt[]>([]);
  const [selectedTest, setSelectedTest] = useState<string>("");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [durationMin, setDurationMin] = useState(JEE_MAIN_PATTERN.durationMin);
  const [marksCorrect, setMarksCorrect] = useState(JEE_MAIN_PATTERN.marksCorrect);
  const [marksWrong, setMarksWrong] = useState(JEE_MAIN_PATTERN.marksWrong);
  const [uploadText, setUploadText] = useState("");
  const [parsed, setParsed] = useState<ParsedUpload | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [studentSearch, setStudentSearch] = useState("");
  const [classFilter, setClassFilter] = useState("");

  const isAdmin = profile?.role === "admin";

  useEffect(() => {
    const fb = getFirebase();
    if (!fb || !isAdmin) return;
    const unsubTests = onSnapshot(collection(fb.db, "mockTests"), (snap) =>
      setTests(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as MockTest)
        .sort((a, b) => b.createdAt - a.createdAt)));
    return unsubTests;
  }, [isAdmin]);

  // Backfill testIndex metadata for tests created before it existed, so
  // student dashboards stop streaming full question papers. Runs once per
  // admin session; writes only missing index docs.
  useEffect(() => {
    const fb = getFirebase();
    if (!fb || !isAdmin || !tests.length) return;
    let cancelled = false;
    (async () => {
      const idx = await getDocs(collection(fb.db, "testIndex")).catch(() => null);
      if (!idx || cancelled) return;
      const have = new Set(idx.docs.map((d) => d.id));
      for (const t of tests) {
        if (have.has(t.id)) continue;
        await setDoc(doc(fb.db, "testIndex", t.id), {
          title: t.title, description: t.description ?? "", status: t.status,
          durationMin: t.durationMin, marksCorrect: t.marksCorrect, marksWrong: t.marksWrong,
          questionCount: t.questions?.length ?? 0, createdAt: t.createdAt,
          ...(t.publishedAt ? { publishedAt: t.publishedAt } : {}),
        }).catch(() => null);
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, tests.length]);

  // Registered students (open registration — no approval step). The admin
  // cross-checks this list against the institute Google Form responses
  // (name + email) and REMOVES anyone who is not an institute student.
  // Removal writes blockedEmails/{email} + status "removed" on the profile;
  // firestore.rules then blocks that account instantly. Restore undoes both.
  useEffect(() => {
    const fb = getFirebase();
    if (!fb || !isAdmin) return;
    return onSnapshot(
      query(collection(fb.db, "users"), where("role", "==", "student")),
      (snap) => setStudents(
        snap.docs.map((d) => ({ uid: d.id, ...d.data() }) as StudentRow)
          .sort((a, b) => (a.name || a.email).localeCompare(b.name || b.email))
      )
    );
  }, [isAdmin]);

  async function removeStudent(st: StudentRow) {
    const fb = getFirebase();
    if (!fb || !confirm(`Remove ${st.name || st.email} (${st.email})? They will lose mock-test access immediately. You can restore them later.`)) return;
    await setDoc(doc(fb.db, "blockedEmails", st.email.toLowerCase()), {
      email: st.email.toLowerCase(), name: st.name || "", uid: st.uid,
      removedAt: Date.now(), removedBy: user?.email ?? "",
    });
    await updateDoc(doc(fb.db, "users", st.uid), { status: "removed" }).catch(() => null);
    setNotice(`${st.name || st.email} removed — mock-test access is now blocked for ${st.email}.`);
  }

  async function restoreStudent(st: StudentRow) {
    const fb = getFirebase();
    if (!fb) return;
    await deleteDoc(doc(fb.db, "blockedEmails", st.email.toLowerCase())).catch(() => null);
    await updateDoc(doc(fb.db, "users", st.uid), { status: "active" }).catch(() => null);
    setNotice(`${st.name || st.email} restored — they can login and attempt mock tests again.`);
  }

  // Live results WITHOUT burning the free-tier read quota mid-exam:
  // listening to the whole attempts collection would stream every autosave
  // from all 100 students to this page (100 students x 1 save/20s x 3 hours
  // = tens of thousands of reads — enough to exhaust the Spark daily quota
  // and break student autosave/submit). Instead:
  //  - submitted students stream live from the leaderboard collection, which
  //    is written ONCE per student at submit time only;
  //  - the full attempts table (in-progress, subject scores, emails) is
  //    fetched on demand: on selecting the test, on Refresh, and on Export.
  async function fetchAttempts(testId: string): Promise<Attempt[]> {
    const fb = getFirebase();
    if (!fb || !testId) return [];
    const snap = await getDocs(query(collection(fb.db, "attempts"), where("testId", "==", testId)));
    const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Attempt)
      .sort((a, b) => (b.score ?? -999) - (a.score ?? -999));
    setAttempts(rows);
    return rows;
  }

  useEffect(() => {
    const fb = getFirebase();
    if (!fb || !isAdmin || !selectedTest) { setAttempts([]); setLiveSubmitted([]); return; }
    fetchAttempts(selectedTest).catch(() => {});
    return onSnapshot(
      query(collection(fb.db, "leaderboard"), where("testId", "==", selectedTest)),
      (snap) => setLiveSubmitted(
        snap.docs.map((d) => ({ id: d.id, status: "submitted", ...d.data() }) as Attempt)
      )
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, selectedTest]);

  // Merge on-demand attempts with live submissions (a student who submits
  // after the last fetch still appears instantly, with score).
  const displayAttempts = useMemo(() => {
    const byId = new Map(attempts.map((a) => [a.id, a]));
    for (const live of liveSubmitted) {
      const existing = byId.get(live.id);
      byId.set(live.id, existing
        ? { ...existing, status: "submitted", score: live.score, maxScore: live.maxScore }
        : { ...live, testTitle: "", studentEmail: "", answers: {}, markedForReview: [], startedAt: 0 });
    }
    return [...byId.values()].sort((a, b) => (b.score ?? -999) - (a.score ?? -999));
  }, [attempts, liveSubmitted]);

  const warnings = useMemo(
    () => (parsed?.questions.length ? patternWarnings(parsed.questions) : []),
    [parsed]
  );

  function parse(text: string, filename = "") {
    setUploadText(text);
    if (!text.trim()) { setParsed(null); return; }
    const looksJson = filename.endsWith(".json") || text.trim().startsWith("[") || text.trim().startsWith("{");
    setParsed(looksJson ? parseQuestionsJson(text) : parseQuestionsCsv(text));
  }

  async function createTest(publish: boolean) {
    const fb = getFirebase();
    if (!fb || !user || !parsed?.questions.length) return;
    if (parsed.errors.length) {
      setError(`Fix the ${parsed.invalidRows} invalid row(s) first — invalid questions are never silently dropped or published.`);
      return;
    }
    if (!title.trim()) { setError("Give the test a title first."); return; }
    setBusy(true); setError(""); setNotice("");
    try {
      const now = Date.now();
      const ref = await addDoc(collection(fb.db, "mockTests"), {
        title: title.trim(),
        description: description.trim(),
        status: publish ? "published" : "draft",
        durationMin: Math.min(600, Math.max(5, Number(durationMin) || JEE_MAIN_PATTERN.durationMin)),
        marksCorrect: Number(marksCorrect) || JEE_MAIN_PATTERN.marksCorrect,
        marksWrong: Math.max(0, Number(marksWrong) || 0),
        questions: parsed.questions, // answers are NOT stored here
        createdBy: user.uid,
        createdAt: now,
        ...(publish ? { publishedAt: now } : {}),
      });
      // Answer key in a locked sub-document (rules: admin, or student after submit).
      await setDoc(doc(fb.db, "mockTests", ref.id, "private", "answers"), { answers: parsed.answers });
      // Lightweight metadata for student dashboards (no questions inside).
      await setDoc(doc(fb.db, "testIndex", ref.id), {
        title: title.trim(), description: description.trim(),
        status: publish ? "published" : "draft",
        durationMin: Math.min(600, Math.max(5, Number(durationMin) || JEE_MAIN_PATTERN.durationMin)),
        marksCorrect: Number(marksCorrect) || JEE_MAIN_PATTERN.marksCorrect,
        marksWrong: Math.max(0, Number(marksWrong) || 0),
        questionCount: parsed.questions.length, createdAt: now,
        ...(publish ? { publishedAt: now } : {}),
      }).catch(() => null); // pre-rules-deploy: backfill on next /admin open
      setNotice(`“${title.trim()}” ${publish ? "published — students can see it now" : "saved as draft"} (${parsed.questions.length} questions).`);
      setTitle(""); setDescription(""); setUploadText(""); setParsed(null);
      setSelectedTest(ref.id);
    } catch {
      setError("Could not save the test. Check Firestore rules are deployed (SETUP-MOCK-TESTS.md) and try again.");
    } finally { setBusy(false); }
  }

  async function togglePublish(t: MockTest) {
    const fb = getFirebase();
    if (!fb) return;
    const publish = t.status !== "published";
    const patch = {
      status: publish ? "published" : "draft",
      ...(publish ? { publishedAt: Date.now() } : {}),
    };
    await updateDoc(doc(fb.db, "mockTests", t.id), patch);
    await setDoc(doc(fb.db, "testIndex", t.id), {
      title: t.title, description: t.description ?? "", durationMin: t.durationMin,
      marksCorrect: t.marksCorrect, marksWrong: t.marksWrong,
      questionCount: t.questions?.length ?? 0, createdAt: t.createdAt, ...patch,
    }, { merge: true }).catch(() => null);
  }

  async function removeTest(t: MockTest) {
    const fb = getFirebase();
    if (!fb || !confirm(`Delete “${t.title}” and its answer key? Student attempts will remain.`)) return;
    await deleteDoc(doc(fb.db, "mockTests", t.id, "private", "answers")).catch(() => {});
    await deleteDoc(doc(fb.db, "testIndex", t.id)).catch(() => {});
    await deleteDoc(doc(fb.db, "mockTests", t.id));
    if (selectedTest === t.id) setSelectedTest("");
  }

  async function exportResults() {
    // Fetch fresh first so the CSV has subject scores/emails for everyone,
    // including students who submitted after the table was last refreshed.
    const fresh = await fetchAttempts(selectedTest).catch(() => attempts);
    const rows = [
      ["Rank", "Student", "Email", "Status", "Score", "Max", "Correct", "Wrong", "Unattempted", "Physics", "Chemistry", "Mathematics", "SubmittedAt"],
      ...fresh.map((a, i) => [
        i + 1, a.studentName, a.studentEmail, a.status, a.score ?? "", a.maxScore ?? "",
        a.correct ?? "", a.wrong ?? "", a.unattempted ?? "",
        ...["Physics", "Chemistry", "Mathematics"].map(
          (s) => a.subjectScores?.find((x) => x.subject === s)?.score ?? ""
        ),
        a.submittedAt ? new Date(toMillis(a.submittedAt)).toISOString() : "",
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url; a.download = "mock-test-results.csv"; a.click();
    URL.revokeObjectURL(url);
  }

  if (loading) return <Portal title="Admin Dashboard" loginHref="/admin/login"><p className="text-muted">Loading…</p></Portal>;
  if (!user) return <Portal title="Admin Dashboard" loginHref="/admin/login"><NeedLogin href="/admin/login" label="Go to Admin Login" /></Portal>;
  if (!isAdmin)
    return (
      <Portal title="Admin Dashboard" loginHref="/admin/login">
        <div className="rounded-2xl bg-white p-6 ring-1 ring-border">
          <h1 className="font-display text-xl font-extrabold">Admin access only</h1>
          <p className="mt-2 text-muted">
            {profile?.email} is a student account, so it cannot open the Admin Dashboard.
            Admin access belongs only to the institute admin account, which logs in
            separately at the Admin Portal. Students use the Student Login and mock-test dashboard.
          </p>
          <a href="/dashboard" className="mt-4 inline-flex min-h-[44px] items-center rounded-full bg-cobalt px-6 font-extrabold text-white">Go to Mock Tests</a>
        </div>
      </Portal>
    );

  const input = "mt-1 w-full min-h-[48px] text-base rounded-xl border border-border bg-white px-4 py-3 outline-none focus:border-cobalt";
  const submitted = displayAttempts.filter((a) => a.status === "submitted");

  return (
    <Portal title="Admin Dashboard" wide loginHref="/admin/login">
      <section className="overflow-hidden rounded-3xl bg-navy text-white shadow-sm">
        <div className="p-6 sm:p-8">
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-amberx">The Eminence Institute · Admin</p>
          <h1 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">Admin Dashboard</h1>
          <p className="mt-1 text-sm text-white/75">Upload JEE Main mock tests with answers, publish to students, manage registrations, watch results live.</p>
        </div>
        <BrandStrip />
      </section>
      {notice && <p className="mt-4 rounded-xl bg-tealx/10 px-4 py-3 font-semibold text-tealx">{notice}</p>}
      {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 font-semibold text-red-700">{error}</p>}


      <section className="mt-6 overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-border">
        <BrandStrip />
        <div className="p-6">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-display text-lg font-extrabold">Registered students</h2>
          <span className="rounded-full bg-tealx/10 px-3 py-1 text-xs font-extrabold text-tealx">
            {students.filter((st) => st.status !== "removed").length} active
          </span>
          {students.some((st) => st.status === "removed") && (
            <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-extrabold text-red-700">
              {students.filter((st) => st.status === "removed").length} removed
            </span>
          )}
        </div>
        <p className="mt-1 text-sm text-muted">
          Registration is <b>open</b> — students register themselves on <code className="font-mono text-sm">/login</code> with
          name, class, target exam, phone and email, and enter immediately. <b>No approval step.</b> Cross-check this list
          against your Google Form responses (name + email) and <b>Remove</b> anyone who is not an Eminence Institute
          student — removal blocks their mock-test access instantly. Restore brings them back.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <input
            value={studentSearch}
            onChange={(e) => setStudentSearch(e.target.value)}
            placeholder="Search name, email, phone, school…"
            className="min-h-[48px] w-full min-w-0 flex-1 text-base sm:w-auto sm:min-w-[220px] rounded-full border border-border px-4 outline-none focus:border-cobalt"
          />
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="min-h-[44px] rounded-full border border-border bg-white px-4 font-bold outline-none focus:border-cobalt"
          >
            <option value="">All classes</option>
            {["Class 9", "Class 10", "Class 11", "Class 12", "Dropper / Repeater"].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        {students.length === 0 ? (
          <p className="mt-4 text-sm text-muted">No student has registered yet. Share the Student Login link — registrations will appear here live.</p>
        ) : (
          <ul className="mt-2 divide-y divide-border">
            {students
              .filter((st) => !classFilter || st.classLevel === classFilter)
              .filter((st) => {
                const q = studentSearch.trim().toLowerCase();
                if (!q) return true;
                return [st.name, st.email, st.phone, st.school, st.classLevel, st.targetExam]
                  .some((v) => (v || "").toLowerCase().includes(q));
              })
              .map((st) => {
                const removedStudent = st.status === "removed";
                const when = st.registeredAt?.seconds || st.createdAt?.seconds;
                return (
                  <li key={st.uid} className="flex flex-wrap items-center gap-3 py-3">
                    <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full font-display font-extrabold text-white ${removedStudent ? "bg-graphite" : "bg-cobalt"}`}>
                      {(st.name || st.email || "?").trim().charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold">
                        {st.name || "Student"}
                        {st.classLevel && <span className="ml-2 rounded-full bg-cobalt/10 px-2.5 py-0.5 text-xs font-extrabold text-cobalt">{st.classLevel}</span>}
                        {st.targetExam && <span className="ml-1.5 rounded-full bg-tealx/10 px-2.5 py-0.5 text-xs font-extrabold text-tealx">{st.targetExam}</span>}
                      </p>
                      <p className="truncate text-xs text-muted">
                        {st.email}{st.phone ? ` · ${st.phone}` : ""}{st.board ? ` · ${st.board}` : ""}
                        {st.school ? ` · ${st.school}` : ""}
                        {when ? ` · registered ${new Date(when * 1000).toLocaleDateString()}` : ""}
                      </p>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${removedStudent ? "bg-red-50 text-red-700" : "bg-tealx/10 text-tealx"}`}>
                      {removedStudent ? "REMOVED" : "ACTIVE"}
                    </span>
                    {removedStudent ? (
                      <button onClick={() => restoreStudent(st)} className="min-h-[40px] rounded-full bg-tealx px-4 text-sm font-extrabold text-white">Restore</button>
                    ) : (
                      <button onClick={() => removeStudent(st)} className="min-h-[40px] rounded-full bg-white px-4 text-sm font-bold text-red-600 ring-1 ring-border">Remove</button>
                    )}
                  </li>
                );
              })}
          </ul>
        )}
        </div>
      </section>

      <section className="mt-6 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-border">
        <h2 className="font-display text-lg font-extrabold">1 · Create mock test (JEE Main pattern)</h2>
        <p className="mt-1 text-sm text-muted">
          Full pattern: 75 questions (Physics/Chemistry/Maths × 20 MCQ + 5 numerical), 300 marks, +4/−1, 180 minutes.
          Smaller chapter tests are also allowed.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_160px]">
          <label className="block text-sm font-bold">Test title
            <input className={input} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. JEE Main Mock Test 1 — Full Syllabus" />
          </label>
          <label className="block text-sm font-bold">Duration (minutes)
            <input className={input} type="number" min={5} max={600} value={durationMin} onChange={(e) => setDurationMin(Number(e.target.value))} />
          </label>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-bold">Marks per correct answer
            <input className={input} type="number" min={1} max={20} value={marksCorrect} onChange={(e) => setMarksCorrect(Number(e.target.value))} />
          </label>
          <label className="block text-sm font-bold">Negative marks per wrong answer
            <input className={input} type="number" min={0} max={20} value={marksWrong} onChange={(e) => setMarksWrong(Number(e.target.value))} />
          </label>
        </div>
        <p className="mt-1 text-xs text-muted">Marking is per-exam (JEE Main default +4 / −1). JEE Advanced tests can use their own scheme; multi-correct questions need the exact set of options.</p>
        <label className="mt-4 block text-sm font-bold">Description (optional)
          <input className={input} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. Sunday batch · Full syllabus · NCERT based" />
        </label>

        <h3 className="mt-6 font-display font-extrabold">2 · Upload questions with answers (JSON or CSV)</h3>
        <p className="mt-1 text-sm text-muted">
          JSON: array of {"{subject, section/type, question, options[4], answer}"} — type single/multiple/numerical/integer; answer “A”–“D” single, “A,C” multiple, a number numerical/integer.
          CSV columns: subject,section,question,optionA,optionB,optionC,optionD,answer.
          Answers are stored separately and stay hidden from students until they submit.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <label className="inline-flex min-h-[44px] cursor-pointer items-center rounded-full bg-navy px-5 font-display font-extrabold text-white">
            Choose .json / .csv file
            <input type="file" accept=".json,.csv,.txt" className="hidden"
              onChange={async (e) => { const f = e.target.files?.[0]; if (f) parse(await f.text(), f.name.toLowerCase()); }} />
          </label>
          <button onClick={() => parse(SAMPLE_UPLOAD_JSON, "sample.json")}
            className="min-h-[44px] rounded-full bg-white px-5 font-bold ring-1 ring-border">
            Load sample format
          </button>
        </div>
        <textarea
          value={uploadText}
          onChange={(e) => parse(e.target.value)}
          rows={8}
          placeholder="…or paste JSON / CSV questions here"
          className="mt-3 w-full rounded-xl border border-border bg-chalk px-4 py-3 font-mono text-xs outline-none focus:border-cobalt"
        />

        {parsed && (
          <div className="mt-3 rounded-2xl bg-chalk p-4 ring-1 ring-border">
            <p className="font-display font-extrabold">
              {parsed.totalRows} rows detected · {parsed.questions.length} valid · {parsed.invalidRows} invalid
              {parsed.questions.length > 0 && ` · ${parsed.questions.length * (Number(marksCorrect) || 4)} marks`}
            </p>
            {[...warnings, ...parsed.warnings].map((w) => <p key={w} className="mt-1 text-sm font-semibold text-amber-700">⚠ {w}</p>)}
            {parsed.errors.slice(0, 10).map((e) => <p key={e} className="mt-1 text-sm font-semibold text-red-700">✗ {e}</p>)}
            {parsed.errors.length > 10 && <p className="mt-1 text-sm text-red-700">…and {parsed.errors.length - 10} more errors.</p>}
          </div>
        )}

        <div className="mt-5 flex flex-wrap gap-2">
          <button disabled={busy || !parsed?.questions.length || parsed.errors.length > 0} onClick={() => createTest(true)}
            className="min-h-[48px] rounded-full bg-tealx px-7 font-display font-extrabold text-white hover:brightness-110 disabled:opacity-50">
            Publish Test
          </button>
          <button disabled={busy || !parsed?.questions.length || parsed.errors.length > 0} onClick={() => createTest(false)}
            className="min-h-[48px] rounded-full bg-white px-7 font-display font-extrabold text-navy ring-1 ring-border disabled:opacity-50">
            Save as Draft
          </button>
        </div>
      </section>

      <section className="mt-6 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-border">
        <h2 className="font-display text-lg font-extrabold">Your mock tests</h2>
        {tests.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No tests yet. Create your first one above.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border">
            {tests.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display font-extrabold">{t.title}</p>
                  <p className="text-sm text-muted">{t.questions.length} questions · {t.durationMin} min · {new Date(t.createdAt).toLocaleDateString()}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${t.status === "published" ? "bg-tealx/10 text-tealx" : "bg-chalk text-graphite ring-1 ring-border"}`}>
                  {t.status === "published" ? "LIVE" : "DRAFT"}
                </span>
                <button onClick={() => setSelectedTest(t.id)} className="min-h-[40px] rounded-full bg-cobalt px-4 text-sm font-extrabold text-white">Results</button>
                <button onClick={() => togglePublish(t)} className="min-h-[40px] rounded-full bg-white px-4 text-sm font-bold ring-1 ring-border">
                  {t.status === "published" ? "Unpublish" : "Publish"}
                </button>
                <button onClick={() => removeTest(t)} className="min-h-[40px] rounded-full bg-white px-4 text-sm font-bold text-red-600 ring-1 ring-border">Delete</button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {selectedTest && (
        <section className="mt-6 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-border">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-display text-lg font-extrabold">
              Live results — {tests.find((t) => t.id === selectedTest)?.title ?? ""}
            </h2>
            <span className="rounded-full bg-tealx/10 px-3 py-1 text-xs font-extrabold text-tealx">
              {submitted.length} submitted · {displayAttempts.length - submitted.length} in progress
            </span>
            <button onClick={() => fetchAttempts(selectedTest).catch(() => {})}
              className="ml-auto min-h-[40px] rounded-full bg-white px-5 text-sm font-extrabold ring-1 ring-border">
              Refresh
            </button>
            <button onClick={exportResults} disabled={!displayAttempts.length}
              className="min-h-[40px] rounded-full bg-navy px-5 text-sm font-extrabold text-white disabled:opacity-50">
              Export CSV
            </button>
          </div>
          <p className="mt-2 text-xs text-muted">
            Submitted students appear here live. In-progress counts and subject scores update on Refresh
            (streaming every autosave would waste the free daily quota during the exam).
          </p>
          {displayAttempts.length === 0 ? (
            <p className="mt-3 text-sm text-muted">No student has started this test yet. Results appear here in realtime.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
                    <th className="py-2 pr-3">Rank</th><th className="py-2 pr-3">Student</th>
                    <th className="py-2 pr-3">Score</th><th className="py-2 pr-3">✓ / ✗ / ○</th>
                    <th className="py-2 pr-3">Phy</th><th className="py-2 pr-3">Chem</th><th className="py-2">Maths</th>
                  </tr>
                </thead>
                <tbody>
                  {displayAttempts.map((a, i) => (
                    <tr key={a.id} className="border-b border-border/60">
                      <td className="py-2.5 pr-3 font-display font-extrabold">{a.status === "submitted" ? `#${i + 1}` : "—"}</td>
                      <td className="py-2.5 pr-3">
                        <span className="font-bold">{a.studentName || "Student"}</span>
                        <span className="block text-xs text-muted">{a.studentEmail} · {a.status}</span>
                      </td>
                      <td className="py-2.5 pr-3 font-display font-extrabold text-cobalt">
                        {a.status === "submitted" ? `${a.score} / ${a.maxScore}` : "…"}
                      </td>
                      <td className="py-2.5 pr-3">{a.status === "submitted" && a.correct !== undefined ? `${a.correct} / ${a.wrong} / ${a.unattempted}` : "…"}</td>
                      {["Physics", "Chemistry", "Mathematics"].map((s) => (
                        <td key={s} className="py-2.5 pr-3">
                          {a.subjectScores?.find((x) => x.subject === s)?.score ?? "…"}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </Portal>
  );
}

export default function AdminPage() {
  return <AuthProvider><AdminInner /></AuthProvider>;
}
