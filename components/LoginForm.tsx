"use client";
import { useEffect, useState } from "react";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
} from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { getFirebase, adminEmails } from "@/lib/firebase";
import { useAuth } from "@/components/AuthProvider";
import Portal, { AccountRemoved, BrandLogo, BrandStrip } from "@/components/Portal";

export const CLASS_OPTIONS = ["Class 9", "Class 10", "Class 11", "Class 12", "Dropper / Repeater"];
export const TARGET_OPTIONS = ["JEE Main", "JEE Advanced", "NEET", "Board Exams", "Foundation / Olympiad"];
export const BOARD_OPTIONS = ["CBSE", "ICSE / ISC", "West Bengal Board", "Other"];

/**
 * SEPARATE PORTALS (admin and students never share a login page):
 *  - variant "student" -> /login        : OPEN registration. Any student
 *    registers with the full form (name, class, target exam, board, phone,
 *    school, email, password) and enters the dashboard immediately — there
 *    is NO admin-approval step. The admin cross-checks registrations
 *    (e.g. against the institute Google Form list) and REMOVES anyone who
 *    is not an institute student from Admin Dashboard -> Students; removal
 *    blocks access instantly (blockedEmails + firestore.rules).
 *    The admin email is rejected here BEFORE any sign-in attempt.
 *  - variant "admin"   -> /admin/login  : ONLY the allow-listed admin
 *    Firebase email/password credential (NEXT_PUBLIC_ADMIN_EMAILS, same
 *    list firestore.rules enforces server-side). Login only — no
 *    registration; the admin user is created in Firebase Console ->
 *    Authentication. Student emails are rejected before sign-in.
 * Role is always derived from the credential in AuthProvider, never from a
 * stored profile, so neither portal can be used to escalate access.
 */
export default function LoginForm({ variant }: { variant: "student" | "admin" }) {
  const isAdminPortal = variant === "admin";
  const { user, profile, removed, loading } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [classLevel, setClassLevel] = useState("");
  const [targetExam, setTargetExam] = useState("");
  const [board, setBoard] = useState("");
  const [phone, setPhone] = useState("");
  const [school, setSchool] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  // Already signed in with the matching role -> go straight to that portal's
  // home. Signed in with the OTHER role -> send them to their own portal;
  // this page never grants the other role's access.
  useEffect(() => {
    if (loading || !user || !profile) return;
    location.href = profile.role === "admin" ? "/admin" : "/dashboard";
  }, [loading, user, profile]);

  /** Returns an error message if this email may not use this portal. */
  function portalBlock(rawEmail: string): string {
    const e = rawEmail.trim().toLowerCase();
    if (isAdminPortal) {
      if (adminEmails.length === 0)
        return "Admin login is not configured yet (NEXT_PUBLIC_ADMIN_EMAILS is empty).";
      if (!adminEmails.includes(e))
        return "This is the Admin Portal — only the institute admin account can login here. Students must use the Student Login page.";
    } else if (adminEmails.includes(e)) {
      return "This is the Student Login — the admin account cannot login here. Please use the Admin Portal login.";
    }
    return "";
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const block = portalBlock(email);
    if (block) { setError(block); setNotice(""); return; }
    const fb = getFirebase();
    if (!fb) return;
    if (!isAdminPortal && mode === "register") {
      if (!classLevel) { setError("Please select your class (Class 11, Class 12, Dropper…)."); return; }
      if (!targetExam) { setError("Please select your target exam."); return; }
      if (!/^[6-9]\d{9}$/.test(phone.replace(/\s+/g, "").replace(/^\+91/, ""))) {
        setError("Please enter a valid 10-digit mobile / WhatsApp number.");
        return;
      }
      if (password !== confirmPassword) { setError("Password and confirm password do not match."); return; }
    }
    setBusy(true); setError(""); setNotice("");
    try {
      if (!isAdminPortal && mode === "register") {
        const cred = await createUserWithEmailAndPassword(fb.auth, email.trim(), password);
        if (name.trim()) await updateProfile(cred.user, { displayName: name.trim() }).catch(() => null);
        // Full registration record — the admin sees exactly who registered
        // (name, class, target, phone, school) and can remove outsiders.
        await setDoc(doc(fb.db, "users", cred.user.uid), {
          uid: cred.user.uid,
          email: email.trim().toLowerCase(),
          name: name.trim(),
          role: "student",
          classLevel,
          targetExam,
          board,
          phone: phone.replace(/\s+/g, ""),
          school: school.trim(),
          registeredAt: serverTimestamp(),
        }, { merge: true });
        // AuthProvider picks up the session; effect above -> /dashboard.
      } else {
        await signInWithEmailAndPassword(fb.auth, email.trim(), password);
      }
      // AuthProvider verifies role; the effect above redirects
      // admin -> /admin and student -> /dashboard.
    } catch (err) {
      setError(friendly(err));
    } finally {
      setBusy(false);
    }
  }

  async function reset() {
    if (!email.trim()) { setError("Enter your email first, then tap Forgot password."); return; }
    const block = portalBlock(email);
    if (block) { setError(block); return; }
    const fb = getFirebase();
    if (!fb) return;
    try {
      await sendPasswordResetEmail(fb.auth, email.trim());
      setNotice("Password reset email sent. Check your inbox.");
    } catch (err) { setError(friendly(err)); }
  }

  const title = isAdminPortal ? "Admin Login" : "Student Login";

  if (!loading && user && removed && !isAdminPortal) {
    return (
      <Portal title={title} loginHref="/login">
        <AccountRemoved email={user.email} />
      </Portal>
    );
  }

  const input = "mt-1 w-full min-h-[48px] rounded-xl border border-border bg-white px-4 py-3 outline-none focus:border-cobalt focus:ring-2 focus:ring-cobalt/20";
  const label = "block text-sm font-bold text-ink";
  const registering = !isAdminPortal && mode === "register";

  return (
    <Portal title={title} loginHref={isAdminPortal ? "/admin/login" : "/login"}>
      <div className="mx-auto grid max-w-4xl overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-border lg:grid-cols-[1fr_1.15fr]">
        {/* Brand panel — institute identity, logo + colours, everywhere. */}
        <aside className="relative bg-navy text-white">
          <div className="p-6 sm:p-8">
            <BrandLogo className="h-12 w-auto max-w-full sm:h-14" />
            <p className="mt-6 inline-flex rounded-full bg-amberx px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-navy">
              {isAdminPortal ? "Admin Portal" : "JEE Main Mock Tests"}
            </p>
            <h2 className="mt-3 font-display text-2xl font-extrabold leading-tight sm:text-3xl">
              {isAdminPortal
                ? "Upload tests. Manage students. See results live."
                : "Register once. Attempt every mock test."}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-white/75">
              {isAdminPortal
                ? "This portal is only for the institute admin. Students register and login separately on the Student Login page."
                : "Full JEE Main pattern mock tests with realtime scorecard, rank and leaderboard — made for Eminence Institute students."}
            </p>
            <ul className="mt-5 space-y-2 text-sm font-semibold">
              {[
                ["bg-cobalt", "75 questions · 300 marks · +4 / −1"],
                ["bg-amberx", "Physics · Chemistry · Mathematics"],
                ["bg-tealx", "3 hours · realtime scorecard & rank"],
              ].map(([dot, text]) => (
                <li key={text} className="flex items-center gap-2.5">
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${dot}`} />
                  {text}
                </li>
              ))}
            </ul>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/eminence-classroom.jpg"
            alt="Students learning at The Eminence Institute"
            className="hidden h-44 w-full object-cover lg:block"
            loading="lazy"
          />
          <BrandStrip />
        </aside>

        {/* Form panel */}
        <div className="p-6 sm:p-8">
          {!isAdminPortal && (
            <div className="mb-6 grid grid-cols-2 rounded-full bg-chalk p-1 ring-1 ring-border" role="tablist" aria-label="Login or register">
              {(["login", "register"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={mode === m}
                  onClick={() => { setMode(m); setError(""); setNotice(""); }}
                  className={`min-h-[44px] rounded-full font-display font-extrabold transition ${mode === m ? "bg-navy text-amberx" : "text-graphite hover:text-navy"}`}
                >
                  {m === "login" ? "Login" : "New Student? Register"}
                </button>
              ))}
            </div>
          )}

          <h1 className="font-display text-2xl font-extrabold">
            {isAdminPortal ? "Admin Login" : registering ? "Student Registration" : "Student Login"}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {isAdminPortal ? (
              <>Only the <b>institute admin account</b> can login here. Students use the{" "}
              <a href="/login" className="font-bold text-cobalt hover:underline">Student Login</a>.</>
            ) : registering ? (
              <>Fill your details and create your account — <b>no approval waiting</b>, your mock-test
              dashboard opens immediately. Keep your email and password safe (screenshot or write them
              down): during the mock test, no one can help you login.</>
            ) : (
              <>Login with your registered email and password to attempt mock tests and see your scorecard.</>
            )}
          </p>

          <form onSubmit={submit} className="mt-6 space-y-4">
            {registering && (
              <>
                <label className={label}>Full name *
                  <input className={input} value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" placeholder="e.g. Rahul Sharma" />
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className={label}>Your class *
                    <select className={input} value={classLevel} onChange={(e) => setClassLevel(e.target.value)} required>
                      <option value="">Select class</option>
                      {CLASS_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </label>
                  <label className={label}>Target exam *
                    <select className={input} value={targetExam} onChange={(e) => setTargetExam(e.target.value)} required>
                      <option value="">Select target</option>
                      {TARGET_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </label>
                  <label className={label}>Board
                    <select className={input} value={board} onChange={(e) => setBoard(e.target.value)}>
                      <option value="">Select board</option>
                      {BOARD_OPTIONS.map((b) => <option key={b} value={b}>{b}</option>)}
                    </select>
                  </label>
                  <label className={label}>Mobile / WhatsApp number *
                    <input className={input} type="tel" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value)} required autoComplete="tel" placeholder="10-digit number" />
                  </label>
                </div>
                <label className={label}>School / College name
                  <input className={input} value={school} onChange={(e) => setSchool(e.target.value)} autoComplete="organization" placeholder="e.g. Auxilium Convent School" />
                </label>
              </>
            )}
            <label className={label}>{isAdminPortal ? "Admin email" : "Email address *"}
              <input className={input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" placeholder="you@example.com" />
            </label>
            <div className={registering ? "grid gap-4 sm:grid-cols-2" : ""}>
              <label className={label}>Password *
                <input className={input} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} autoComplete={registering ? "new-password" : "current-password"} placeholder="Minimum 6 characters" />
              </label>
              {registering && (
                <label className={label}>Confirm password *
                  <input className={input} type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required minLength={6} autoComplete="new-password" placeholder="Type password again" />
                </label>
              )}
            </div>
            {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</p>}
            {notice && <p className="rounded-xl bg-tealx/10 px-4 py-3 text-sm font-semibold text-tealx">{notice}</p>}
            <button disabled={busy} className="min-h-[52px] w-full rounded-full bg-cobalt font-display text-base font-extrabold text-white hover:brightness-110 disabled:opacity-60">
              {busy ? "Please wait…" : isAdminPortal ? "Login to Admin Dashboard" : registering ? "Register & Open My Dashboard" : "Login"}
            </button>
          </form>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
            {isAdminPortal ? (
              <a href="/login" className="text-cobalt hover:underline">Student? Go to Student Login</a>
            ) : (
              <>
                <button className="text-cobalt hover:underline" onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}>
                  {mode === "login" ? "New student? Register here" : "Already registered? Login"}
                </button>
                <a href="/admin/login" className="text-muted hover:underline">Admin Login</a>
              </>
            )}
            {mode === "login" && <button className="text-muted hover:underline" onClick={reset}>Forgot password?</button>}
          </div>
        </div>
      </div>
    </Portal>
  );
}

function friendly(err: unknown): string {
  const code = (err as { code?: string })?.code ?? "";
  if (code.includes("invalid-credential") || code.includes("wrong-password") || code.includes("user-not-found"))
    return "Email or password is incorrect.";
  if (code.includes("email-already-in-use")) return "This email is already registered. Please login.";
  if (code.includes("weak-password")) return "Password is too weak — use at least 6 characters.";
  if (code.includes("invalid-email")) return "Please enter a valid email address.";
  if (code.includes("too-many-requests")) return "Too many attempts. Wait a few minutes and try again.";
  return "Something went wrong. Please try again.";
}
