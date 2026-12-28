"use client";
import type { ReactNode } from "react";
import { signOut } from "firebase/auth";
import { getFirebase } from "@/lib/firebase";
import { useAuth } from "@/components/AuthProvider";

/** Premium hairline accent — same design system as the home page. */
export function BrandStrip() {
  return (
    <div className="flex h-[3px]" aria-hidden="true">
      <span className="w-24 bg-cobalt" />
      <span className="flex-1 bg-border" />
    </div>
  );
}

/** Institute logo (white wordmark — always on the navy surface). */
export function BrandLogo({ className = "h-10 w-auto" }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/eminence-logo-horizontal.png?v=20261215-4"
      alt="The Eminence Institute"
      width={640}
      height={153}
      loading="lazy"
      decoding="async"
      className={`brand-logo ${className}`}
    />
  );
}

/** Shared shell for login / dashboard / admin / exam / score pages.
 *  Eminence identity everywhere: navy header with the institute logo,
 *  cobalt/amber/teal brand strip, clean chalk background, branded footer. */
export default function Portal({ title, children, wide, loginHref = "/login" }: { title: string; children: ReactNode; wide?: boolean; loginHref?: string }) {
  const { profile, configured } = useAuth();
  const wrap = wide ? "max-w-7xl" : "max-w-5xl";
  return (
    <div className="flex min-h-screen flex-col bg-chalk font-sans text-base text-ink antialiased">
      <header className="sticky top-0 z-50 border-b border-border bg-white">
        <div className={`mx-auto flex ${wrap} flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6`}>
          <a href="/" aria-label="The Eminence Institute — home" className="inline-flex min-h-[44px] shrink-0 items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/eminence-logo.png" alt="The Eminence Institute" width={176} height={160} decoding="async" className="h-11 w-11 object-contain" />
            <span className="ml-3 hidden leading-tight sm:block">
              <span className="block text-[17px] font-bold tracking-tight text-ink">Eminence Institute</span>
              <span className="block text-[13px] text-muted">Physics · Kumarpara</span>
            </span>
          </a>
          <span className="rounded-full bg-chalk px-3 py-1 text-xs font-semibold uppercase tracking-wide text-muted ring-1 ring-border">{title}</span>
          <nav className="ml-auto flex flex-wrap items-center gap-2 text-sm font-semibold">
            {profile?.role === "student" && (
              <a className="inline-flex min-h-[44px] items-center rounded-full px-3.5 text-[15px] font-medium text-ink hover:bg-chalk" href="/dashboard">Mock Tests</a>
            )}
            {profile?.role === "admin" && (
              <a className="inline-flex min-h-[44px] items-center rounded-full px-3.5 text-[15px] font-medium text-ink hover:bg-chalk" href="/admin">Admin Dashboard</a>
            )}
            {profile ? (
              <>
                <span className="hidden max-w-[200px] truncate text-[15px] text-muted sm:inline">
                  {profile.name || profile.email}
                  {profile.role === "student" && profile.classLevel ? ` · ${profile.classLevel}` : ""}
                </span>
                <button
                  className="inline-flex min-h-[44px] items-center rounded-full bg-cobalt px-5 text-[15px] font-semibold text-white hover:bg-[#0060C9]"
                  onClick={async () => { const fb = getFirebase(); if (fb) await signOut(fb.auth); location.href = profile.role === "admin" ? "/admin/login" : "/login"; }}
                >
                  Logout
                </button>
              </>
            ) : (
              <a className="inline-flex min-h-[44px] items-center rounded-full bg-cobalt px-5 text-[15px] font-semibold text-white hover:bg-[#0060C9]" href={loginHref}>Login</a>
            )}
          </nav>
        </div>
      </header>
      <main className={`mx-auto w-full flex-1 ${wrap} px-4 py-6 sm:px-6 sm:py-10`}>
        {!configured ? (
          <div className="rounded-2xl border border-border bg-white p-6">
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
      <footer className="bg-navy text-white">
        <BrandStrip />
        <div className={`mx-auto flex ${wrap} flex-wrap items-center gap-x-4 gap-y-2 px-4 py-4 sm:px-6`}>
          <BrandLogo className="h-8 w-auto" />
          <p className="text-sm text-[#A1A1A6]">
            JEE Main Mock Tests · Physics · Chemistry · Mathematics
          </p>
          <a href="/" className="ml-auto inline-flex min-h-[44px] items-center text-sm font-semibold text-white hover:underline">Institute Website</a>
        </div>
      </footer>
    </div>
  );
}

export function NeedLogin({ href = "/login", label = "Go to Student Login" }: { href?: string; label?: string } = {}) {
  return (
    <div className="mx-auto max-w-md overflow-hidden rounded-3xl bg-white text-center shadow-sm ring-1 ring-border">
      <div className="bg-navy px-6 py-5">
        <BrandLogo className="mx-auto h-10 w-auto" />
      </div>
      <BrandStrip />
      <div className="p-6">
        <p className="font-display text-lg font-extrabold">Please login to continue</p>
        <p className="mt-1 text-sm text-muted">New student? Register free on the login page — no approval waiting.</p>
        <a href={href} className="mt-4 inline-flex min-h-[44px] items-center rounded-full bg-cobalt px-6 font-extrabold text-white hover:brightness-110">
          {label}
        </a>
      </div>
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
        upload tests, manage students and see results.
      </p>
      <a href="/admin" className="mt-4 inline-flex min-h-[44px] items-center rounded-full bg-cobalt px-6 font-extrabold text-white hover:brightness-110">
        Go to Admin Dashboard
      </a>
    </div>
  );
}

/** Shown to a student the admin has removed (Admin Dashboard -> Students).
 *  Registration is open, so this is the only blocked state. */
export function AccountRemoved({ email }: { email?: string | null }) {
  return (
    <div className="mx-auto max-w-md overflow-hidden rounded-3xl bg-white text-center shadow-sm ring-1 ring-border">
      <div className="bg-navy px-6 py-5">
        <BrandLogo className="mx-auto h-10 w-auto" />
      </div>
      <BrandStrip />
      <div className="p-6">
        <p className="font-display text-lg font-extrabold">Account removed</p>
        <p className="mt-2 text-sm text-muted">
          {email ? <><b>{email}</b> has been removed by the institute admin, so mock-test access is closed. </> : null}
          If you are an Eminence Institute student and this is a mistake, please contact your teacher.
        </p>
        <button
          className="mt-4 inline-flex min-h-[44px] items-center rounded-full bg-navy px-6 font-extrabold text-white"
          onClick={async () => { const fb = getFirebase(); if (fb) await signOut(fb.auth); location.href = "/login"; }}
        >
          Logout
        </button>
      </div>
    </div>
  );
}
