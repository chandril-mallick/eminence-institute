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
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { Selector } from "@astryxdesign/core/Selector";
import { Spinner } from "@astryxdesign/core/Spinner";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";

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

  if (loading) return <Portal title="Admin Dashboard" loginHref="/admin/login"><div className="flex items-center gap-3 text-muted"><Spinner size="md" label="Loading" />Loading…</div></Portal>;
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
          <Button label="Go to Mock Tests" href="/dashboard" variant="primary" size="lg" className="mt-4 min-h-[44px] rounded-full px-6" />
        </div>
      </Portal>
    );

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
      {notice && <div className="mt-4"><Banner status="success" title={notice} /></div>}
      {error && <div className="mt-4"><Banner status="error" title={error} /></div>}


      <section className="mt-6 overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-border">
        <BrandStrip />
        <div className="p-6">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-display text-lg font-extrabold">Registered students</h2>
<Badge variant="success" label={`${students.filter((st) => st.status !== "removed").length} active`} />
          {students.some((st) => st.status === "removed") && (
<Badge variant="error" label={`${students.filter((st) => st.status === "removed").length} removed`} />
          )}
        </div>
        <p className="mt-1 text-sm text-muted">
          Registration is <b>open</b> — students register themselves on <code className="font-mono text-sm">/login</code> with
          name, class, target exam, phone and email, and enter immediately. <b>No approval step.</b> Cross-check this list
          against your Google Form responses (name + email) and <b>Remove</b> anyone who is not an Eminence Institute
          student — removal blocks their mock-test access instantly. Restore brings them back.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_220px]">
          <TextInput label="Search students" isLabelHidden type="search" value={studentSearch}
            onChange={(v) => setStudentSearch(v)} placeholder="Search name, email, phone, school…" size="lg" hasClear />
          <Selector label="Filter by class" isLabelHidden value={classFilter || undefined}
            onChange={(v) => setClassFilter(v)} placeholder="All classes" size="lg"
            options={["Class 9", "Class 10", "Class 11", "Class 12", "Dropper / Repeater"]} />
        </div>
        {students.length === 0 ? (
          <div className="mt-4"><EmptyState isCompact title="No student has registered yet" description="Share the Student Login link — registrations will appear here live." /></div>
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
                        {st.classLevel && <span className="ml-2"><Badge label={st.classLevel} variant="blue" /></span>}
                        {st.targetExam && <span className="ml-1.5"><Badge label={st.targetExam} variant="teal" /></span>}
                      </p>
                      <p className="truncate text-xs text-muted">
                        {st.email}{st.phone ? ` · ${st.phone}` : ""}{st.board ? ` · ${st.board}` : ""}
                        {st.school ? ` · ${st.school}` : ""}
                        {when ? ` · registered ${new Date(when * 1000).toLocaleDateString()}` : ""}
                      </p>
                    </div>
<Badge variant={removedStudent ? "error" : "success"} label={removedStudent ? "REMOVED" : "ACTIVE"} />
                    {removedStudent ? (
                      <Button label="Restore" variant="primary" size="lg" className="min-h-[44px] rounded-full px-4" onClick={() => restoreStudent(st)} />
                    ) : (
                      <Button label="Remove" variant="destructive" size="lg" className="min-h-[44px] rounded-full px-4" onClick={() => removeStudent(st)} />
                    )}
                  </li>
                );
              })}
          </ul>
        )}
        </div>
      </section>

      <Card className="mt-6 rounded-3xl p-6"><section>
        <h2 className="font-display text-lg font-extrabold">1 · Create mock test (JEE Main pattern)</h2>
        <p className="mt-1 text-sm text-muted">
          Full pattern: 75 questions (Physics/Chemistry/Maths × 20 MCQ + 5 numerical), 300 marks, +4/−1, 180 minutes.
          Smaller chapter tests are also allowed.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_160px]">
          <TextInput label="Test title" value={title} onChange={(v) => setTitle(v)} placeholder="e.g. JEE Main Mock Test 1 — Full Syllabus" size="lg" />
          <NumberInput label="Duration (minutes)" min={5} max={600} value={durationMin} onChange={(v) => setDurationMin(v)} size="lg" />
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <NumberInput label="Marks per correct answer" min={1} max={20} value={marksCorrect} onChange={(v) => setMarksCorrect(v)} size="lg" />
          <NumberInput label="Negative marks per wrong answer" min={0} max={20} value={marksWrong} onChange={(v) => setMarksWrong(v)} size="lg" />
        </div>
        <p className="mt-1 text-xs text-muted">Marking is per-exam (JEE Main default +4 / −1). JEE Advanced tests can use their own scheme; multi-correct questions need the exact set of options.</p>
        <div className="mt-4"><TextInput label="Description" isOptional value={description} onChange={(v) => setDescription(v)} placeholder="e.g. Sunday batch · Full syllabus · NCERT based" size="lg" /></div>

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
<Button label="Load sample format" variant="secondary" size="lg" className="min-h-[44px] rounded-full px-5" onClick={() => parse(SAMPLE_UPLOAD_JSON, "sample.json")} />
        </div>
        <div className="mt-3 font-mono">
          <TextArea label="Paste questions JSON or CSV" isLabelHidden value={uploadText}
            onChange={(v) => parse(v)} rows={8} placeholder="…or paste JSON / CSV questions here" size="lg" />
        </div>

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
          <Button label="Publish Test" variant="primary" size="lg" isLoading={busy}
            isDisabled={busy || !parsed?.questions.length || parsed.errors.length > 0}
            className="min-h-[48px] rounded-full px-7" onClick={() => createTest(true)} />
          <Button label="Save as Draft" variant="secondary" size="lg"
            isDisabled={busy || !parsed?.questions.length || parsed.errors.length > 0}
            className="min-h-[48px] rounded-full px-7" onClick={() => createTest(false)} />
        </div>
      </section></Card>

      <Card className="mt-6 rounded-3xl p-6"><section>
        <h2 className="font-display text-lg font-extrabold">Your mock tests</h2>
        {tests.length === 0 ? (
          <div className="mt-2"><EmptyState isCompact title="No tests yet" description="Create your first one above." /></div>
        ) : (
          <ul className="mt-3 divide-y divide-border">
            {tests.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display font-extrabold">{t.title}</p>
                  <p className="text-sm text-muted">{t.questions.length} questions · {t.durationMin} min · {new Date(t.createdAt).toLocaleDateString()}</p>
                </div>
<Badge variant={t.status === "published" ? "success" : "neutral"} label={t.status === "published" ? "LIVE" : "DRAFT"} />
                <Button label="Results" variant="primary" size="lg" className="min-h-[44px] rounded-full px-4" onClick={() => setSelectedTest(t.id)} />
<Button label={t.status === "published" ? "Unpublish" : "Publish"} variant="secondary" size="lg" className="min-h-[44px] rounded-full px-4" onClick={() => togglePublish(t)} />
                <Button label="Delete" variant="destructive" size="lg" className="min-h-[44px] rounded-full px-4" onClick={() => removeTest(t)} />
              </li>
            ))}
          </ul>
        )}
      </section></Card>

      {selectedTest && (
        <Card className="mt-6 rounded-3xl p-6"><section>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-display text-lg font-extrabold">
              Live results — {tests.find((t) => t.id === selectedTest)?.title ?? ""}
            </h2>
<Badge variant="success" label={`${submitted.length} submitted · ${displayAttempts.length - submitted.length} in progress`} />
            <Button label="Refresh" variant="secondary" size="lg" className="ml-auto min-h-[44px] rounded-full px-5" onClick={() => fetchAttempts(selectedTest).catch(() => {})} />
            <Button label="Export CSV" variant="primary" size="lg" isDisabled={!displayAttempts.length} className="min-h-[44px] rounded-full px-5" onClick={exportResults} />
          </div>
          <p className="mt-2 text-xs text-muted">
            Submitted students appear here live. In-progress counts and subject scores update on Refresh
            (streaming every autosave would waste the free daily quota during the exam).
          </p>
          {displayAttempts.length === 0 ? (
            <div className="mt-3"><EmptyState isCompact title="No student has started this test yet" description="Results appear here in realtime." /></div>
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
        </section></Card>
      )}
    </Portal>
  );
}

export default function AdminPage() {
  return <AuthProvider><AdminInner /></AuthProvider>;
}
