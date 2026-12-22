"use client";
import { useEffect, useState } from "react";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
} from "firebase/auth";
import { getFirebase, adminEmails } from "@/lib/firebase";
import { useAuth } from "@/components/AuthProvider";
import Portal, { NeedApproval } from "@/components/Portal";

/**
 * SEPARATE PORTALS (admin and students never share a login page):
 *  - variant "student" -> /login        : approved students only. The admin
 *    email is rejected here BEFORE any sign-in attempt; admin must use
 *    /admin/login. Approved students set their own password here first time.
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
  const { user, profile, approved, loading } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
    setBusy(true); setError(""); setNotice("");
    try {
      if (!isAdminPortal && mode === "register") {
        const cred = await createUserWithEmailAndPassword(fb.auth, email.trim(), password);
        if (name.trim()) await updateProfile(cred.user, { displayName: name.trim() });
      } else {
        await signInWithEmailAndPassword(fb.auth, email.trim(), password);
      }
      // AuthProvider verifies role/approval; the effect above redirects
      // admin -> /admin and approved student -> /dashboard.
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

  if (!loading && user && !approved && !isAdminPortal) {
    return (
      <Portal title={title} loginHref="/login">
        <NeedApproval email={user.email} />
      </Portal>
    );
  }

  const input = "mt-1 w-full rounded-xl border border-border bg-white px-4 py-3 outline-none focus:border-cobalt";
  return (
    <Portal title={title} loginHref={isAdminPortal ? "/admin/login" : "/login"}>
      <div className="mx-auto max-w-md rounded-3xl bg-white p-6 shadow-sm ring-1 ring-border sm:p-8">
        <h1 className="font-display text-2xl font-extrabold">
          {isAdminPortal
            ? "Admin Portal"
            : mode === "login" ? "Student Login" : "Approved student? Set your password"}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {isAdminPortal ? (
            <>This login is <b>only for the institute admin</b> — upload mock tests, approve students and see results.
            Students cannot login here; they use the <a href="/login" className="font-bold text-cobalt hover:underline">Student Login</a>.</>
          ) : (
            <>Mock tests are only for <b>approved Eminence Institute students</b>. First submit the institute Google Form
            (name + email only — never share your password in any form). After the admin approves your email, set your
            password here and login. No Google or anonymous login.</>
          )}
        </p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          {!isAdminPortal && mode === "register" && (
            <label className="block text-sm font-bold">Full name
              <input className={input} value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" placeholder="e.g. Rahul Sharma" />
            </label>
          )}
          <label className="block text-sm font-bold">{isAdminPortal ? "Admin email" : "Email"}
            <input className={input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" placeholder="you@example.com" />
          </label>
          <label className="block text-sm font-bold">Password
            <input className={input} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} autoComplete={!isAdminPortal && mode === "register" ? "new-password" : "current-password"} placeholder="Minimum 6 characters" />
          </label>
          {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</p>}
          {notice && <p className="rounded-xl bg-tealx/10 px-4 py-3 text-sm font-semibold text-tealx">{notice}</p>}
          <button disabled={busy} className="min-h-[48px] w-full rounded-full bg-cobalt font-display font-extrabold text-white hover:brightness-110 disabled:opacity-60">
            {busy ? "Please wait…" : isAdminPortal ? "Login to Admin Dashboard" : mode === "login" ? "Login" : "Set Password & Login"}
          </button>
        </form>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
          {isAdminPortal ? (
            <a href="/login" className="text-cobalt hover:underline">Student? Go to Student Login</a>
          ) : (
            <>
              <button className="text-cobalt hover:underline" onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}>
                {mode === "login" ? "Approved student, first time? Set password" : "Already set password? Login"}
              </button>
              <a href="/admin/login" className="text-muted hover:underline">Admin Login</a>
            </>
          )}
          {mode === "login" && <button className="text-muted hover:underline" onClick={reset}>Forgot password?</button>}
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
