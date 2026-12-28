"use client";
import { useEffect, useState } from "react";
import { collection, doc, getDocs, limit, onSnapshot, query, setDoc, where } from "firebase/firestore";
import { getFirebase } from "@/lib/firebase";
import type { Attempt, TestMeta } from "@/lib/mocktest";
import AuthProvider, { useAuth } from "@/components/AuthProvider";
import dynamic from "next/dynamic";
import Link from "next/link";
const PracticeSection = dynamic(() => import("@/components/physics/PracticeSection"), { loading: () => <div className="mt-8 rounded-3xl bg-white p-6 text-muted ring-1 ring-border">Loading practice…</div> });
import Portal, { NeedLogin, AccountRemoved, AdminAccountNotice, BrandStrip } from "@/components/Portal";
import { CLASS_OPTIONS, TARGET_OPTIONS } from "@/lib/profile-options";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { Card } from "@astryxdesign/core/Card";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Selector } from "@astryxdesign/core/Selector";
import { Spinner } from "@astryxdesign/core/Spinner";
import { TextInput } from "@astryxdesign/core/TextInput";

function DashboardInner() {
  const { user, profile, active, removed, loading } = useAuth();
  const [tests, setTests] = useState<TestMeta[]>([]);
  const [attempts, setAttempts] = useState<Record<string, Attempt>>({});
  const [classLevel, setClassLevel] = useState("");
  const [targetExam, setTargetExam] = useState("");
  const [phone, setPhone] = useState("");
  const [savedProfile, setSavedProfile] = useState(false);
  const [testsLoading, setTestsLoading] = useState(true);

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
            .then((old) => { setTests(old.docs.map((d) => {
              const t = d.data();
              return { id: d.id, title: t.title, description: t.description, status: t.status,
                durationMin: t.durationMin, marksCorrect: t.marksCorrect, marksWrong: t.marksWrong,
                questionCount: Array.isArray(t.questions) ? t.questions.length : 0,
                createdAt: t.createdAt, publishedAt: t.publishedAt } as TestMeta;
            }).sort((a, b) => (b.publishedAt ?? b.createdAt) - (a.publishedAt ?? a.createdAt))); setTestsLoading(false); })
            .catch(() => { setTests([]); setTestsLoading(false); });
          return;
        }
        setTestsLoading(false);
        setTests(
          snap.docs.map((d) => ({ id: d.id, ...d.data() }) as TestMeta)
            .sort((a, b) => (b.publishedAt ?? b.createdAt) - (a.publishedAt ?? a.createdAt))
        );
      },
      () => { setTests([]); setTestsLoading(false); }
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

  if (loading) return <Portal title="JEE Main Mock Tests"><div className="flex items-center gap-3 text-muted"><Spinner size="md" label="Loading" />Loading…</div></Portal>;
  if (!user) return <Portal title="JEE Main Mock Tests"><NeedLogin /></Portal>;
  if (profile?.role === "admin") return <Portal title="JEE Main Mock Tests"><AdminAccountNotice /></Portal>;
  if (removed || !active) return <Portal title="JEE Main Mock Tests"><AccountRemoved email={user.email} /></Portal>;

  const submitted = Object.values(attempts).filter((a) => a.status === "submitted");
  const best = submitted.reduce<number | null>(
    (m, a) => (typeof a.score === "number" ? Math.max(m ?? a.score, a.score) : m), null
  );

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
              {profile?.classLevel && <Badge label={profile.classLevel} variant="blue" />}
              {profile?.targetExam && <Badge label={`Target: ${profile.targetExam}`} variant="teal" />}
              {profile?.board && <Badge label={profile.board} variant="neutral" />}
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
            <Selector label="Your class" isRequired value={classLevel || undefined} onChange={(v) => setClassLevel(v)} placeholder="Select class" size="lg" options={CLASS_OPTIONS} />
            <Selector label="Target exam" value={targetExam || undefined} onChange={(v) => setTargetExam(v)} placeholder="Select target" size="lg" options={TARGET_OPTIONS} />
            <TextInput label="Mobile / WhatsApp" type="tel" value={phone} onChange={(v) => setPhone(v)} placeholder="10-digit number" size="lg" />
          </div>
          <Button label="Save Profile" type="submit" variant="primary" size="lg" className="mt-4 min-h-[48px] rounded-full px-7" />
        </form>
      )}

      {testsLoading ? (
        <Card className="mt-8 rounded-3xl p-8"><div className="flex items-center gap-3 text-muted"><Spinner size="md" label="Loading tests" />Loading your tests…</div></Card>
      ) : tests.length === 0 ? (
        <Card className="mt-8 rounded-3xl p-8">
          <EmptyState title="No mock test is live right now" description="When your teacher publishes a test, it will appear here automatically." />
        </Card>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {tests.map((t) => {
            const a = attempts[t.id];
            return (
              <Card key={t.id} className="overflow-hidden rounded-3xl p-0"><article>
                <BrandStrip />
                <div className="p-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={a?.status === "submitted" ? "success" : a?.status === "in-progress" ? "warning" : "blue"}
                      label={a?.status === "submitted" ? "SUBMITTED" : a?.status === "in-progress" ? "IN PROGRESS" : "LIVE TEST"} />
                    <span className="text-xs font-bold text-muted">{t.durationMin} minutes</span>
                  </div>
                  <h2 className="mt-3 font-display text-lg font-extrabold">{t.title}</h2>
                  {t.description && <p className="mt-1 text-sm text-muted">{t.description}</p>}
                  <p className="mt-3 text-sm font-semibold text-graphite">
                    {t.questionCount} questions · {t.questionCount * t.marksCorrect} marks · +{t.marksCorrect} / −{t.marksWrong}
                  </p>
                  <div className="mt-3 flex gap-1.5 text-[11px] font-extrabold">
                    <Badge label="Physics" variant="blue" />
                    <Badge label="Chemistry" variant="neutral" />
                    <Badge label="Mathematics" variant="orange" />
                  </div>
                  {a?.status === "submitted" ? (
                    <div className="mt-5 flex flex-wrap items-center gap-3">
<Badge variant="success" label={`Score: ${a.score} / ${a.maxScore}`} />
                      <Link href={`/score?attempt=${a.id}`} className="inline-flex min-h-[44px] items-center font-bold text-cobalt hover:underline">View scorecard →</Link>
                    </div>
                  ) : (
                    <Button label={a?.status === "in-progress" ? "Resume Test" : "Start Test"} href={`/mock?id=${t.id}`}
                      variant="primary" size="lg" className="mt-5 min-h-[48px] rounded-full px-7" />
                  )}
                </div>
              </article></Card>
            );
          })}
        </div>
      )}
      <PracticeSection attempted={submitted.length} live={tests.length} />
    </Portal>
  );
}

export default function DashboardPage() {
  return <AuthProvider><DashboardInner /></AuthProvider>;
}
