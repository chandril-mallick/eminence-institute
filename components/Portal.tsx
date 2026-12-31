"use client";
import type { ReactNode } from "react";
import Link from "next/link";
import Copyright from "@/components/Copyright";
import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { getFirebase } from "@/lib/firebase";
import { useAuth } from "@/components/AuthProvider";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Card } from "@astryxdesign/core/Card";

/** Premium hairline accent — same design system as the home page. */
export function BrandStrip() {
  return (
    <div className="flex h-[3px]" aria-hidden="true">
      <span className="w-24 bg-cobalt" />
      <span className="flex-1 bg-border" />
    </div>
  );
}

/** Institute logo — uploaded horizontal logo with the name in black.
 *  On dark surfaces it sits on a white pill so the black name stays readable. */
export function BrandLogo({ className = "h-10 w-auto", onDark = false, eager = false }: { className?: string; onDark?: boolean; eager?: boolean }) {
  const img = (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/eminence-logo-black-v2.svg"
      alt="The Eminence Institute"
      width={640}
      height={153}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : undefined}
      decoding="async"
      className={`brand-logo max-w-full object-contain ${className}`}
    />
  );
  return onDark ? <span className="inline-flex max-w-full rounded-2xl bg-white px-3 py-2">{img}</span> : img;
}

/** Shared shell for login / dashboard / admin / exam / score pages.
 *  Eminence identity everywhere: navy header with the institute logo,
 *  cobalt/amber/teal brand strip, clean chalk background, branded footer. */
export default function Portal({ title, children, wide, loginHref = "/login" }: { title: string; children: ReactNode; wide?: boolean; loginHref?: string }) {
  const router = useRouter();
  const { profile, configured } = useAuth();
  const wrap = wide ? "max-w-7xl" : "max-w-5xl";
  return (
    <div className="flex min-h-screen flex-col bg-chalk font-sans text-base text-ink antialiased">
      <header className="sticky top-0 z-50 border-b border-border bg-white">
        <div className={`mx-auto flex ${wrap} flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6`}>
          <Link href="/" aria-label="The Eminence Institute — home" className="inline-flex min-h-[44px] shrink-0 items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <BrandLogo eager className="h-11 w-auto max-w-[72vw] sm:h-12" />
          </Link>
          <Badge label={title} variant="neutral" />
          <nav className="ml-auto flex flex-wrap items-center gap-2 text-sm font-semibold">
            {profile?.role === "student" && (
              <Link className="inline-flex min-h-[44px] items-center rounded-full px-3.5 text-[15px] font-medium text-ink hover:bg-chalk" href="/dashboard">Mock Tests</Link>
            )}
            {profile?.role === "admin" && (
              <Link className="inline-flex min-h-[44px] items-center rounded-full px-3.5 text-[15px] font-medium text-ink hover:bg-chalk" href="/admin">Admin Dashboard</Link>
            )}
            {profile ? (
              <>
                <span className="hidden max-w-[200px] truncate text-[15px] text-muted sm:inline">
                  {profile.name || profile.email}
                  {profile.role === "student" && profile.classLevel ? ` · ${profile.classLevel}` : ""}
                </span>
                <Button label="Logout" variant="primary" size="lg" className="min-h-[44px] rounded-full px-5"
                  onClick={async () => { const fb = getFirebase(); if (fb) await signOut(fb.auth); router.replace(profile.role === "admin" ? "/admin/login" : "/login"); }} />
              </>
            ) : (
              <Button label="Login" href={loginHref} variant="primary" size="lg" className="min-h-[44px] rounded-full px-5" />
            )}
          </nav>
        </div>
      </header>
      <main className={`mx-auto w-full flex-1 ${wrap} px-4 py-6 sm:px-6 sm:py-10`}>
        {!configured ? (
          <Banner status="warning" title="Firebase is not configured yet" description={<span>
              Add the <code className="font-mono text-sm">NEXT_PUBLIC_FIREBASE_*</code> environment variables
              (see <code className="font-mono text-sm">.env.example</code> and{" "}
              <code className="font-mono text-sm">SETUP-MOCK-TESTS.md</code> in the project), then rebuild/redeploy.
              Login, mock tests and scorecards activate automatically once the config is present.
            </span>} />
        ) : (
          children
        )}
      </main>
      <footer className="bg-navy text-white">
        <BrandStrip />
        <div className={`mx-auto flex ${wrap} flex-wrap items-center gap-x-4 gap-y-2 px-4 py-4 sm:px-6`}>
          <BrandLogo onDark className="h-8 w-auto" />
          <p className="text-sm text-[#A1A1A6]">
            JEE Main Mock Tests · Physics · Chemistry · Mathematics
          </p>
          <Link href="/" className="ml-auto inline-flex min-h-[44px] items-center text-sm font-semibold text-white hover:underline">Institute Website</Link>
          <Copyright className="w-full text-sm text-[#A1A1A6]" />
        </div>
      </footer>
    </div>
  );
}

export function NeedLogin({ href = "/login", label = "Go to Student Login" }: { href?: string; label?: string } = {}) {
  return (
    <div className="mx-auto max-w-md overflow-hidden rounded-3xl bg-white text-center shadow-sm ring-1 ring-border">
      <div className="bg-navy px-6 py-5">
        <span className="flex justify-center"><BrandLogo onDark className="h-10 w-auto" /></span>
      </div>
      <BrandStrip />
      <div className="p-6">
        <p className="font-display text-lg font-extrabold">Please login to continue</p>
        <p className="mt-1 text-sm text-muted">New student? Register free on the login page — no approval waiting.</p>
        <Button label={label} href={href} variant="primary" size="lg" className="mt-4 min-h-[44px] rounded-full px-6" />
      </div>
    </div>
  );
}

/** Shown when the ADMIN account opens a student-only page (dashboard / exam /
 *  scorecard). The admin credential is for administration only — it cannot
 *  attempt tests or appear on leaderboards (firestore.rules agrees). */
export function AdminAccountNotice() {
  return (
    <Card className="mx-auto max-w-md rounded-2xl p-6 text-center">
      <p className="font-display text-lg font-extrabold">Admin account</p>
      <p className="mt-2 text-sm text-muted">
        You are logged in with the admin account. This page is only for students —
        the admin account cannot attempt mock tests. Use the Admin Dashboard to
        upload tests, manage students and see results.
      </p>
<Button label="Go to Admin Dashboard" href="/admin" variant="primary" size="lg" className="mt-4 min-h-[44px] rounded-full px-6" />
    </Card>
  );
}

/** Shown to a student the admin has removed (Admin Dashboard -> Students).
 *  Registration is open, so this is the only blocked state. */
export function AccountRemoved({ email }: { email?: string | null }) {
  const router = useRouter();
  return (
    <div className="mx-auto max-w-md overflow-hidden rounded-3xl bg-white text-center shadow-sm ring-1 ring-border">
      <div className="bg-navy px-6 py-5">
        <span className="flex justify-center"><BrandLogo onDark className="h-10 w-auto" /></span>
      </div>
      <BrandStrip />
      <div className="p-6">
        <p className="font-display text-lg font-extrabold">Account removed</p>
        <p className="mt-2 text-sm text-muted">
          {email ? <><b>{email}</b> has been removed by the institute admin, so mock-test access is closed. </> : null}
          If you are an Eminence Institute student and this is a mistake, please contact your teacher.
        </p>
        <Button label="Logout" variant="primary" size="lg" className="mt-4 min-h-[44px] rounded-full px-6"
          onClick={async () => { const fb = getFirebase(); if (fb) await signOut(fb.auth); router.replace("/login"); }} />
      </div>
    </div>
  );
}
