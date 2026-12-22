"use client";
import type { ReactNode } from "react";
import { signOut } from "firebase/auth";
import { getFirebase } from "@/lib/firebase";
import { useAuth } from "@/components/AuthProvider";

/** Shared shell for login / dashboard / admin / exam / score pages.
 *  Uses the existing Eminence brand colours (navy, amberx, cobalt, tealx). */
export default function Portal({ title, children, wide, loginHref = "/login" }: { title: string; children: ReactNode; wide?: boolean; loginHref?: string }) {
  const { profile, configured } = useAuth();
  return (
    <div className="min-h-screen bg-chalk text-ink">
      <header className="bg-navy text-white">
        <div className={`mx-auto flex ${wide ? "max-w-7xl" : "max-w-5xl"} flex-wrap items-center gap-3 px-4 py-3 sm:px-6`}>
          <a href="/" className="font-display text-base font-extrabold sm:text-lg">
            The Eminence Institute
          </a>
          <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-amberx">{title}</span>
          <nav className="ml-auto flex flex-wrap items-center gap-2 text-sm font-semibold">
            {profile?.role === "student" && (
              <a className="rounded-full px-3 py-1.5 hover:bg-white/10" href="/dashboard">Mock Tests</a>
            )}
            {profile?.role === "admin" && (
              <a className="rounded-full px-3 py-1.5 hover:bg-white/10" href="/admin">Admin Dashboard</a>
            )}
            {profile ? (
              <>
                <span className="hidden max-w-[180px] truncate text-cyansoft sm:inline">{profile.name || profile.email}</span>
                <button
                  className="rounded-full bg-amberx px-4 py-1.5 font-extrabold text-navy hover:brightness-110"
                  onClick={async () => { const fb = getFirebase(); if (fb) await signOut(fb.auth); location.href = profile.role === "admin" ? "/admin/login" : "/login"; }}
                >
                  Logout
                </button>
              </>
            ) : (
              <a className="rounded-full bg-amberx px-4 py-1.5 font-extrabold text-navy hover:brightness-110" href={loginHref}>Login</a>
            )}
          </nav>
        </div>
      </header>
      <main className={`mx-auto ${wide ? "max-w-7xl" : "max-w-5xl"} px-4 py-6 sm:px-6 sm:py-10`}>
        {!configured ? (
          <div className="rounded-2xl border border-amberx bg-white p-6">
            <h1 className="font-display text-xl font-extrabold">Firebase is not configured yet</h1>
            <p className="mt-2 text-muted">
              Add the <code className="font-mono text-sm">NEXT_PUBLIC_FIREBASE_*</code> environment variables
              (see <code className="font-mono text-sm">.env.example</code> and{" "}
              <code className="font-mono text-sm">SETUP-MOCK-TESTS.md</code> in the project), then rebuild/redeploy.
              Login, mock tests and scorecards activate automatically once the config is present.
            </p>
          </div>
        ) : (
          children
        )}
      </main>
    </div>
  );
}

export function NeedLogin({ href = "/login", label = "Go to Student Login" }: { href?: string; label?: string } = {}) {
  return (
    <div className="rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-border">
      <p className="font-display text-lg font-extrabold">Please login to continue</p>
      <a href={href} className="mt-4 inline-flex min-h-[44px] items-center rounded-full bg-cobalt px-6 font-extrabold text-white hover:brightness-110">
        {label}
      </a>
    </div>
  );
}

/** Shown when the ADMIN account opens a student-only page (dashboard / exam /
 *  scorecard). The admin credential is for administration only — it cannot
 *  attempt tests or appear on leaderboards (firestore.rules agrees). */
export function AdminAccountNotice() {
  return (
    <div className="mx-auto max-w-md rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-border">
      <p className="font-display text-lg font-extrabold">Admin account</p>
      <p className="mt-2 text-sm text-muted">
        You are logged in with the admin account. This page is only for students —
        the admin account cannot attempt mock tests. Use the Admin Dashboard to
        upload tests, approve students and see results.
      </p>
      <a href="/admin" className="mt-4 inline-flex min-h-[44px] items-center rounded-full bg-cobalt px-6 font-extrabold text-white hover:brightness-110">
        Go to Admin Dashboard
      </a>
    </div>
  );
}

export function NeedApproval({ email }: { email?: string | null }) {
  return (
    <div className="mx-auto max-w-md rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-border">
      <p className="font-display text-lg font-extrabold">Approval pending</p>
      <p className="mt-2 text-sm text-muted">
        {email ? <><b>{email}</b> is not on the approved student list yet. </> : null}
        Mock tests are only for approved Eminence Institute students. Submit the
        institute Google Form (name + email only — never your password), and
        once the admin approves your email, login again to open your dashboard.
      </p>
      <button
        className="mt-4 inline-flex min-h-[44px] items-center rounded-full bg-navy px-6 font-extrabold text-white"
        onClick={async () => { const fb = getFirebase(); if (fb) await signOut(fb.auth); location.href = "/login"; }}
      >
        Logout
      </button>
    </div>
  );
}
