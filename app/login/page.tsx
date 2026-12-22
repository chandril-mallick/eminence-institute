"use client";
import { useEffect, useState } from "react";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
} from "firebase/auth";
import { getFirebase } from "@/lib/firebase";
import AuthProvider, { useAuth } from "@/components/AuthProvider";
import Portal, { NeedApproval } from "@/components/Portal";

function LoginInner() {
  const { user, profile, approved, loading } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && user && profile) {
      location.href = profile.role === "admin" ? "/admin" : "/dashboard";
    }
  }, [loading, user, profile]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const fb = getFirebase();
    if (!fb) return;
    setBusy(true); setError(""); setNotice("");
    try {
      if (mode === "register") {
        const cred = await createUserWithEmailAndPassword(fb.auth, email.trim(), password);
        if (name.trim()) await updateProfile(cred.user, { displayName: name.trim() });
      } else {
        await signInWithEmailAndPassword(fb.auth, email.trim(), password);
      }
      // AuthProvider creates/loads the profile and the effect above redirects.
    } catch (err) {
      setError(friendly(err));
    } finally {
      setBusy(false);
    }
  }

  async function reset() {
    const fb = getFirebase();
    if (!fb || !email.trim()) { setError("Enter your email first, then tap Forgot password."); return; }
    try {
      await sendPasswordResetEmail(fb.auth, email.trim());
      setNotice("Password reset email sent. Check your inbox.");
    } catch (err) { setError(friendly(err)); }
  }

  if (!loading && user && !approved) {
    return (
      <Portal title="Student / Admin Login">
        <NeedApproval email={user.email} />
      </Portal>
    );
  }

  const input = "mt-1 w-full rounded-xl border border-border bg-white px-4 py-3 outline-none focus:border-cobalt";
  return (
    <Portal title="Student / Admin Login">
      <div className="mx-auto max-w-md rounded-3xl bg-white p-6 shadow-sm ring-1 ring-border sm:p-8">
        <h1 className="font-display text-2xl font-extrabold">{mode === "login" ? "Welcome back" : "Approved student? Set your password"}</h1>
        <p className="mt-1 text-sm text-muted">Mock tests are only for <b>approved Eminence Institute students</b>. First submit the institute Google Form (name + email only — never share your password in any form). After the admin approves your email, set your password here and login. No Google or anonymous login.</p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          {mode === "register" && (
            <label className="block text-sm font-bold">Full name
              <input className={input} value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" placeholder="e.g. Rahul Sharma" />
            </label>
          )}
          <label className="block text-sm font-bold">Email
            <input className={input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" placeholder="you@example.com" />
          </label>
          <label className="block text-sm font-bold">Password
            <input className={input} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} autoComplete={mode === "login" ? "current-password" : "new-password"} placeholder="Minimum 6 characters" />
          </label>
          {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</p>}
          {notice && <p className="rounded-xl bg-tealx/10 px-4 py-3 text-sm font-semibold text-tealx">{notice}</p>}
          <button disabled={busy} className="min-h-[48px] w-full rounded-full bg-cobalt font-display font-extrabold text-white hover:brightness-110 disabled:opacity-60">
            {busy ? "Please wait…" : mode === "login" ? "Login" : "Set Password & Login"}
          </button>
        </form>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
          <button className="text-cobalt hover:underline" onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}>
            {mode === "login" ? "Approved student, first time? Set password" : "Already set password? Login"}
          </button>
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

export default function LoginPage() {
  return <AuthProvider><LoginInner /></AuthProvider>;
}
