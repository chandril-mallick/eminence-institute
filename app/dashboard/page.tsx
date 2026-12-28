"use client";
import { useEffect, useState } from "react";
import { collection, doc, getDocs, limit, onSnapshot, query, setDoc, where } from "firebase/firestore";
import { getFirebase } from "@/lib/firebase";
import type { Attempt, TestMeta } from "@/lib/mocktest";
import AuthProvider, { useAuth } from "@/components/AuthProvider";
import Portal, { NeedLogin, AccountRemoved, AdminAccountNotice, BrandStrip } from "@/components/Portal";
import { CLASS_OPTIONS, TARGET_OPTIONS } from "@/components/LoginForm";

function DashboardInner() {
  const { user, profile, active, removed, loading } = useAuth();
  const [tests, setTests] = useState<TestMeta[]>([]);
  const [attempts, setAttempts] = useState<Record<string, Attempt>>({});
  const [classLevel, setClassLevel] = useState("");
  const [targetExam, setTargetExam] = useState("");
  const [phone, setPhone] = useState("");
  const [savedProfile, setSavedProfile] = useState(false);

  useEffect(() => {
    const fb = getFirebase();
    if (!fb || !user || !active || profile?.role !== "student") return;
    // Realtime list from the LIGHTWEIGHT testIndex (metadata only).
    // Listening to mockTests here would stream every full question paper
    // to every student's dashboard (200 students x all papers, and the
    // questions would be readable before the exam even starts). The paper
    // itself is read exactly once, at exam start, in /mock.
    // Fallback: tests published before testIndex existed have no index doc
    // until the admin opens the Admin Dashboard once (it backfills). Only
    // if the index is completely empty do we do the old one-time read.
    let fellBack = false;
    const unsubTests = onSnapshot(
      query(collection(fb.db, "testIndex"), where("status", "==", "published"), limit(50)),
      (snap) => {
        if (snap.empty && !fellBack) {
          fellBack = true;
          getDocs(query(collection(fb.db, "mockTests"), where("status", "==", "published"), limit(50)))
            .then((old) => setTests(old.docs.map((d) => {
              const t = d.data();
              return { id: d.id, title: t.title, description: t.description, status: t.status,
                durationMin: t.durationMin, marksCorrect: t.marksCorrect, marksWrong: t.marksWrong,
                questionCount: Array.isArray(t.questions) ? t.questions.length : 0,
                createdAt: t.createdAt, publishedAt: t.publishedAt } as TestMeta;
            }).sort((a, b) => (b.publishedAt ?? b.createdAt) - (a.publishedAt ?? a.createdAt))))
            .catch(() => setTests([]));
          return;
        }
        setTests(
          snap.docs.map((d) => ({ id: d.id, ...d.data() }) as TestMeta)
            .sort((a, b) => (b.publishedAt ?? b.createdAt) - (a.publishedAt ?? a.createdAt))
        );
      },
      () => setTests([])
    );
    const unsubAttempts = onSnapshot(
      query(collection(fb.db, "attempts"), where("uid", "==", user.uid)),
      (snap) => {
        const map: Record<string, Attempt> = {};
        snap.docs.forEach((d) => { const a = { id: d.id, ...d.data() } as Attempt; map[a.testId] = a; });
        setAttempts(map);
      }
    );
    return () => { unsubTests(); unsubAttempts(); };
  }, [user, active, profile]);

  async function completeProfile(e: React.FormEvent) {
    e.preventDefault();
    const fb = getFirebase();
    if (!fb || !user || !classLevel) return;
    await setDoc(doc(fb.db, "users", user.uid), {
      classLevel, targetExam, phone: phone.replace(/\s+/g, ""),
    }, { merge: true }).catch(() => null);
    setSavedProfile(true);
  }

  if (loading) return <Portal title="JEE Main Mock Tests"><p className="text-muted">Loading…</p></Portal>;
  if (!user) return <Portal title="JEE Main Mock Tests"><NeedLogin /></Portal>;
  if (profile?.role === "admin") return <Portal title="JEE Main Mock Tests"><AdminAccountNotice /></Portal>;
  if (removed || !active) return <Portal title="JEE Main Mock Tests"><AccountRemoved email={user.email} /></Portal>;

  const submitted = Object.values(attempts).filter((a) => a.status === "submitted");
  const best = submitted.reduce<number | null>(
    (m, a) => (typeof a.score === "number" ? Math.max(m ?? a.score, a.score) : m), null
  );
  const input = "mt-1 w-full min-h-[48px] text-base rounded-xl border border-border bg-white px-4 py-3 outline-none focus:border-cobalt focus:ring-2 focus:ring-cobalt/20";

  return (
    <Portal title="JEE Main Mock Tests">
      {/* Branded welcome band */}
      <section className="overflow-hidden rounded-3xl bg-navy text-white shadow-sm">
        <div className="flex flex-wrap items-end gap-4 p-6 sm:p-8">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-amberx">The Eminence Institute · Mock Test Dashboard</p>
            <h1 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">
              Namaste{profile?.name ? `, ${profile.name.split(" ")[0]}` : ""}
            </h1>
            <p className="mt-1 text-sm text-white/75">
              JEE Main pattern · 75 questions · 300 marks · +4 / −1 · Physics, Chemistry, Mathematics
            </p>
            <div className="mt-3 flex flex-wrap gap-2 text-xs font-extrabold">
              {profile?.classLevel && <span className="rounded-full bg-cobalt px-3 py-1">{profile.classLevel}</span>}
              {profile?.targetExam && <span className="rounded-full bg-tealx px-3 py-1">Target: {profile.targetExam}</span>}
              {profile?.board && <span className="rounded-full bg-white/15 px-3 py-1">{profile.board}</span>}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              [String(tests.length), "Tests live"],
              [String(submitted.length), "Attempted"],
              [best === null ? "—" : String(best), "Best score"],
            ].map(([value, label]) => (
              <div key={label} className="rounded-2xl bg-white/10 px-4 py-3">
                <p className="font-display text-xl font-extrabold text-amberx">{value}</p>
                <p className="text-[11px] font-bold uppercase tracking-wide text-white/70">{label}</p>
              </div>
            ))}
          </div>
        </div>
        <BrandStrip />
      </section>

      {/* Students who registered before the full form existed complete it here. */}
      {!profile?.classLevel && !savedProfile && (
        <form onSubmit={completeProfile} className="mt-6 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-border">
          <h2 className="font-display text-lg font-extrabold">Complete your student profile</h2>
          <p className="mt-1 text-sm text-muted">Tell us your class and target exam so your teacher knows which student you are.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <label className="block text-sm font-bold">Your class *
              <select className={input} value={classLevel} onChange={(e) => setClassLevel(e.target.value)} required>
                <option value="">Select class</option>
                {CLASS_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <label className="block text-sm font-bold">Target exam
              <select className={input} value={targetExam} onChange={(e) => setTargetExam(e.target.value)}>
                <option value="">Select target</option>
                {TARGET_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </label>
            <label className="block text-sm font-bold">Mobile / WhatsApp
              <input className={input} type="tel" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="10-digit number" />
            </label>
          </div>
          <button className="mt-4 min-h-[48px] rounded-full bg-cobalt px-7 font-display font-extrabold text-white hover:brightness-110">
            Save Profile
          </button>
        </form>
      )}

      {tests.length === 0 ? (
        <div className="mt-8 rounded-3xl bg-white p-8 text-center ring-1 ring-border">
          <p className="font-display text-lg font-extrabold">No mock test is live right now</p>
          <p className="mt-1 text-sm text-muted">When your teacher publishes a test, it will appear here automatically.</p>
        </div>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {tests.map((t) => {
            const a = attempts[t.id];
            return (
              <article key={t.id} className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-border">
                <BrandStrip />
                <div className="p-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${a?.status === "submitted" ? "bg-tealx/10 text-tealx" : a?.status === "in-progress" ? "bg-chalk text-graphite ring-1 ring-border" : "bg-cobalt/10 text-cobalt"}`}>
                      {a?.status === "submitted" ? "SUBMITTED" : a?.status === "in-progress" ? "IN PROGRESS" : "LIVE TEST"}
                    </span>
                    <span className="text-xs font-bold text-muted">{t.durationMin} minutes</span>
                  </div>
                  <h2 className="mt-3 font-display text-lg font-extrabold">{t.title}</h2>
                  {t.description && <p className="mt-1 text-sm text-muted">{t.description}</p>}
                  <p className="mt-3 text-sm font-semibold text-graphite">
                    {t.questionCount} questions · {t.questionCount * t.marksCorrect} marks · +{t.marksCorrect} / −{t.marksWrong}
                  </p>
                  <div className="mt-3 flex gap-1.5 text-[11px] font-extrabold">
                    <span className="rounded-full bg-cobalt/10 px-2.5 py-1 text-cobalt">Physics</span>
                    <span className="rounded-full bg-navy px-2.5 py-1 text-white">Chemistry</span>
                    <span className="rounded-full bg-amberx/20 px-2.5 py-1 text-amber-800">Mathematics</span>
                  </div>
                  {a?.status === "submitted" ? (
                    <div className="mt-5 flex flex-wrap items-center gap-3">
                      <span className="rounded-full bg-tealx/10 px-4 py-2 font-display font-extrabold text-tealx">
                        Score: {a.score} / {a.maxScore}
                      </span>
                      <a href={`/score?attempt=${a.id}`} className="font-bold text-cobalt hover:underline">View scorecard →</a>
                    </div>
                  ) : (
                    <a
                      href={`/mock?id=${t.id}`}
                      className="mt-5 inline-flex min-h-[48px] items-center rounded-full bg-cobalt px-7 font-display font-semibold text-white hover:brightness-110"
                    >
                      {a?.status === "in-progress" ? "Resume Test" : "Start Test"}
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </Portal>
  );
}

export default function DashboardPage() {
  return <AuthProvider><DashboardInner /></AuthProvider>;
}
