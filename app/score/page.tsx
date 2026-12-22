"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { collection, doc, onSnapshot, query, where } from "firebase/firestore";
import { getFirebase } from "@/lib/firebase";
import type { Attempt } from "@/lib/mocktest";
import AuthProvider, { useAuth } from "@/components/AuthProvider";
import Portal, { NeedLogin, NeedApproval } from "@/components/Portal";

function ScoreInner() {
  const attemptId = useSearchParams().get("attempt") ?? "";
  const { user, approved, loading } = useAuth();
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [peers, setPeers] = useState<Attempt[]>([]);

  // Realtime scorecard: updates live as the score is written and as
  // classmates submit (rank / percentile / leaderboard move in realtime).
  useEffect(() => {
    const fb = getFirebase();
    if (!fb || !user || !attemptId) return;
    return onSnapshot(doc(fb.db, "attempts", attemptId), (snap) => {
      if (snap.exists()) setAttempt({ id: snap.id, ...snap.data() } as Attempt);
    });
  }, [user, attemptId]);

  useEffect(() => {
    const fb = getFirebase();
    if (!fb || !attempt?.testId) return;
    return onSnapshot(
      query(collection(fb.db, "leaderboard"), where("testId", "==", attempt.testId)),
      (snap) => setPeers(
        snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Attempt)
          .filter((a) => typeof a.score === "number")
          .sort((a, b) => (b.score ?? 0) - (a.score ?? 0) || (a.submittedAt ?? 0) - (b.submittedAt ?? 0))
      )
    );
  }, [attempt?.testId]);

  if (loading) return <Portal title="Scorecard"><p className="text-muted">Loading…</p></Portal>;
  if (!user) return <Portal title="Scorecard"><NeedLogin /></Portal>;
  if (!approved) return <Portal title="Scorecard"><NeedApproval email={user.email} /></Portal>;
  if (!attempt) return <Portal title="Scorecard"><p className="text-muted">Loading scorecard…</p></Portal>;

  const rank = peers.findIndex((p) => p.id === attempt.id) + 1;
  const percentile = peers.length > 1 && rank > 0
    ? Math.round(((peers.length - rank) / (peers.length - 1)) * 100)
    : 100;
  const pct = attempt.maxScore ? Math.max(0, Math.round(((attempt.score ?? 0) / attempt.maxScore) * 100)) : 0;

  return (
    <Portal title="Realtime Scorecard">
      <div className="rounded-3xl bg-navy p-6 text-white sm:p-8">
        <p className="text-sm font-bold uppercase tracking-wider text-cyansoft">{attempt.testTitle}</p>
        <h1 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">
          {attempt.score ?? "…"} <span className="text-lg text-cyansoft">/ {attempt.maxScore ?? "…"} marks</span>
        </h1>
        <div className="mt-4 h-3 overflow-hidden rounded-full bg-white/15">
          <div className="h-full rounded-full bg-amberx transition-all" style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 text-center sm:grid-cols-4">
          {[
            ["Correct", attempt.correct ?? "…"],
            ["Wrong", attempt.wrong ?? "…"],
            ["Unattempted", attempt.unattempted ?? "…"],
            ["Rank (live)", rank > 0 ? `#${rank} of ${peers.length}` : "…"],
          ].map(([label, value]) => (
            <div key={label as string} className="rounded-2xl bg-white/10 px-3 py-4">
              <p className="font-display text-xl font-extrabold text-amberx">{value}</p>
              <p className="text-xs font-bold uppercase tracking-wide text-cyansoft">{label}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-sm text-cyansoft">
          Percentile among submitted students: <b className="text-white">{percentile}</b> · updates in realtime as classmates submit.
        </p>
      </div>

      {attempt.subjectScores && (
        <section className="mt-6 grid gap-4 sm:grid-cols-3">
          {attempt.subjectScores.map((s) => (
            <article key={s.subject} className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-border">
              <h2 className="font-display font-extrabold">{s.subject}</h2>
              <p className="mt-2 font-display text-3xl font-extrabold text-cobalt">
                {s.score}<span className="text-base text-muted"> / {s.max}</span>
              </p>
              <p className="mt-2 text-sm font-semibold text-graphite">
                ✓ {s.correct} correct · ✗ {s.wrong} wrong · ○ {s.unattempted} skipped
              </p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-chalk ring-1 ring-border">
                <div className="h-full bg-tealx" style={{ width: `${s.max ? Math.max(0, (s.score / s.max) * 100) : 0}%` }} />
              </div>
            </article>
          ))}
        </section>
      )}

      <section className="mt-6 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-border">
        <h2 className="font-display text-lg font-extrabold">Live leaderboard</h2>
        {peers.length === 0 ? (
          <p className="mt-2 text-sm text-muted">Scores will appear here as students submit.</p>
        ) : (
          <ol className="mt-3 divide-y divide-border">
            {peers.slice(0, 20).map((p, i) => (
              <li key={p.id} className={`flex items-center gap-3 py-2.5 ${p.id === attempt.id ? "font-extrabold text-cobalt" : ""}`}>
                <span className="w-8 font-display font-extrabold">#{i + 1}</span>
                <span className="min-w-0 flex-1 truncate">{p.studentName || p.studentEmail}{p.id === attempt.id ? " (you)" : ""}</span>
                <span className="font-display font-extrabold">{p.score} / {p.maxScore}</span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <a href="/dashboard" className="mt-6 inline-flex min-h-[44px] items-center rounded-full bg-navy px-6 font-display font-extrabold text-white">
        ← All Mock Tests
      </a>
    </Portal>
  );
}

export default function ScorePage() {
  return (
    <AuthProvider>
      <Suspense fallback={<p className="p-6 text-muted">Loading…</p>}>
        <ScoreInner />
      </Suspense>
    </AuthProvider>
  );
}
