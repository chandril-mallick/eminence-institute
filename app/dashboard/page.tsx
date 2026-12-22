"use client";
import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { getFirebase } from "@/lib/firebase";
import type { Attempt, MockTest } from "@/lib/mocktest";
import AuthProvider, { useAuth } from "@/components/AuthProvider";
import Portal, { NeedLogin, NeedApproval, AdminAccountNotice } from "@/components/Portal";

function DashboardInner() {
  const { user, profile, approved, loading } = useAuth();
  const [tests, setTests] = useState<MockTest[]>([]);
  const [attempts, setAttempts] = useState<Record<string, Attempt>>({});

  useEffect(() => {
    const fb = getFirebase();
    if (!fb || !user || !approved || profile?.role !== "student") return;
    // Realtime: a test appears the moment admin publishes it.
    const unsubTests = onSnapshot(
      query(collection(fb.db, "mockTests"), where("status", "==", "published")),
      (snap) => setTests(
        snap.docs.map((d) => ({ id: d.id, ...d.data() }) as MockTest)
          .sort((a, b) => (b.publishedAt ?? b.createdAt) - (a.publishedAt ?? a.createdAt))
      )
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
  }, [user, approved, profile]);

  return (
    <Portal title="JEE Main Mock Tests">
      {loading ? <p className="text-muted">Loading…</p> : !user ? <NeedLogin /> : profile?.role === "admin" ? <AdminAccountNotice /> : !approved ? <NeedApproval email={user.email} /> : (
        <>
          <h1 className="font-display text-2xl font-extrabold sm:text-3xl">
            Namaste{profile?.name ? `, ${profile.name.split(" ")[0]}` : ""} 👋
          </h1>
          <p className="mt-1 text-muted">JEE Main pattern · 75 questions · 300 marks · +4 / −1 · Physics, Chemistry, Mathematics</p>

          {tests.length === 0 ? (
            <div className="mt-8 rounded-2xl bg-white p-6 text-center ring-1 ring-border">
              <p className="font-display text-lg font-extrabold">No mock test is live right now</p>
              <p className="mt-1 text-sm text-muted">When your teacher publishes a test, it will appear here automatically.</p>
            </div>
          ) : (
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {tests.map((t) => {
                const a = attempts[t.id];
                return (
                  <article key={t.id} className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-border">
                    <h2 className="font-display text-lg font-extrabold">{t.title}</h2>
                    {t.description && <p className="mt-1 text-sm text-muted">{t.description}</p>}
                    <p className="mt-3 text-sm font-semibold text-graphite">
                      {t.questions.length} questions · {t.questions.length * t.marksCorrect} marks · {t.durationMin} minutes
                    </p>
                    {a?.status === "submitted" ? (
                      <div className="mt-4 flex flex-wrap items-center gap-3">
                        <span className="rounded-full bg-tealx/10 px-4 py-2 font-display font-extrabold text-tealx">
                          Score: {a.score} / {a.maxScore}
                        </span>
                        <a href={`/score?attempt=${a.id}`} className="font-bold text-cobalt hover:underline">View scorecard →</a>
                      </div>
                    ) : (
                      <a
                        href={`/mock?id=${t.id}`}
                        className="mt-4 inline-flex min-h-[44px] items-center rounded-full bg-amberx px-6 font-display font-extrabold text-navy hover:brightness-110"
                      >
                        {a?.status === "in-progress" ? "Resume Test" : "Start Test"}
                      </a>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </Portal>
  );
}

export default function DashboardPage() {
  return <AuthProvider><DashboardInner /></AuthProvider>;
}
