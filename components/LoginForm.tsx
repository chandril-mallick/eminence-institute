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
import Portal, { AccountRemoved, BrandLogo } from "@/components/Portal";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Selector } from "@astryxdesign/core/Selector";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CLASS_OPTIONS, TARGET_OPTIONS, BOARD_OPTIONS } from "@/lib/profile-options";
export { CLASS_OPTIONS, TARGET_OPTIONS, BOARD_OPTIONS };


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
  const router = useRouter();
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
  const [shake, setShake] = useState(0);
  useEffect(() => { if (error) setShake((n) => n + 1); }, [error]);

  // Already signed in with the matching role -> go straight to that portal's
  // home. Signed in with the OTHER role -> send them to their own portal;
  // this page never grants the other role's access.
  useEffect(() => { router.prefetch(isAdminPortal ? "/admin" : "/dashboard"); }, [router, isAdminPortal]);
  useEffect(() => {
    if (loading || !user || !profile) return;
    router.replace(profile.role === "admin" ? "/admin" : "/dashboard");
  }, [loading, user, profile, router]);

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
    if (password.length < 6) { setError("Password is too weak — use at least 6 characters."); return; }
    setBusy(true); setError(""); setNotice("");
    try {
      if (!isAdminPortal && mode === "register") {
        const cred = await createUserWithEmailAndPassword(fb.auth, email.trim(), password);
        const profileWrite = name.trim() ? updateProfile(cred.user, { displayName: name.trim() }).catch(() => null) : Promise.resolve(null);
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
        await profileWrite;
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

  const registering = !isAdminPortal && mode === "register";

  return (
    <Portal title={title} loginHref={isAdminPortal ? "/admin/login" : "/login"}>
      <div className="mx-auto grid max-w-4xl overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-border lg:grid-cols-[1fr_1.15fr]">
        {/* Brand panel — institute identity, logo + colours, everywhere. */}
        <aside className="relative bg-navy text-white">
          <div className="p-6 sm:p-8">
            <BrandLogo onDark className="h-12 w-auto max-w-full sm:h-14" />
<div className="mt-6"><Badge label={isAdminPortal ? "Admin Portal" : "JEE Main Mock Tests"} variant="neutral" /></div>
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
                ["bg-white", "Physics · Chemistry · Mathematics"],
                ["bg-[#A1A1A6]", "3 hours · realtime scorecard & rank"],
              ].map(([dot, text]) => (
                <li key={text} className="flex items-center gap-2.5">
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${dot}`} />
                  {text}
                </li>
              ))}
            </ul>
          </div>
          <p className="px-6 pb-6 text-sm font-semibold text-[#A1A1A6] sm:px-8">Physics, understood differently.</p>
        </aside>

        {/* Form panel — short shake on invalid submit (<220ms) */}
        <div key={shake} className={`p-6 sm:p-8 ${shake ? "login-shake" : ""}`}>
          {!isAdminPortal && (
            <div className="mb-6">
              <SegmentedControl label="Login or register" value={mode} layout="fill" size="lg"
                onChange={(v) => { setMode(v as "login" | "register"); setError(""); setNotice(""); }}>
                <SegmentedControlItem value="login" label="Login" />
                <SegmentedControlItem value="register" label="Register" />
              </SegmentedControl>
            </div>
          )}

          <h1 className="font-display text-2xl font-extrabold">
            {isAdminPortal ? "Admin Login" : registering ? "Student Registration" : "Student Login"}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {isAdminPortal ? (
              <>Only the <b>institute admin account</b> can login here. Students use the{" "}
              <Link href="/login" className="font-bold text-cobalt hover:underline">Student Login</Link>.</>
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
                <TextInput label="Full name" isRequired value={name} onChange={(v) => setName(v)} autoComplete="name" placeholder="e.g. Rahul Sharma" size="lg" />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Selector label="Your class" isRequired value={classLevel || undefined} onChange={(v) => setClassLevel(v)} placeholder="Select class" size="lg" options={CLASS_OPTIONS} />
                  <Selector label="Target exam" isRequired value={targetExam || undefined} onChange={(v) => setTargetExam(v)} placeholder="Select target" size="lg" options={TARGET_OPTIONS} />
                  <Selector label="Board" value={board || undefined} onChange={(v) => setBoard(v)} placeholder="Select board" size="lg" options={BOARD_OPTIONS} />
                  <TextInput label="Mobile / WhatsApp number" isRequired type="tel" value={phone} onChange={(v) => setPhone(v)} autoComplete="tel" placeholder="10-digit number" size="lg" />
                </div>
                <TextInput label="School / College name" isOptional value={school} onChange={(v) => setSchool(v)} autoComplete="organization" placeholder="e.g. Auxilium Convent School" size="lg" />
              </>
            )}
            <TextInput label={isAdminPortal ? "Admin email" : "Email address"} isRequired type="email" value={email} onChange={(v) => setEmail(v)} autoComplete="email" placeholder="you@example.com" size="lg" />
            <div className={registering ? "grid gap-4 sm:grid-cols-2" : ""}>
              <TextInput label="Password" isRequired type="password" value={password} onChange={(v) => setPassword(v)} autoComplete={registering ? "new-password" : "current-password"} placeholder="Minimum 6 characters" size="lg" />
              {registering && (
                <TextInput label="Confirm password" isRequired type="password" value={confirmPassword} onChange={(v) => setConfirmPassword(v)} autoComplete="new-password" placeholder="Type password again" size="lg" />
              )}
            </div>
            {error && <Banner status="error" title={error} />}
            {notice && <Banner status="success" title={notice} />}
            <Button label={isAdminPortal ? "Login to Admin Dashboard" : registering ? "Register & Open My Dashboard" : "Login"}
              type="submit" variant="primary" size="lg" isLoading={busy} isDisabled={busy}
              className="min-h-[52px] w-full rounded-full text-base" />
          </form>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
            {isAdminPortal ? (
              <Link href="/login" className="text-cobalt hover:underline">Student? Go to Student Login</Link>
            ) : (
              <>
                <button className="text-cobalt hover:underline" onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}>
                  {mode === "login" ? "New student? Register here" : "Already registered? Login"}
                </button>
                <Link href="/admin/login" className="text-muted hover:underline">Admin Login</Link>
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
