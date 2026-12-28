"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { getFirebase, firebaseConfigured, adminEmails } from "@/lib/firebase";

export interface Profile {
  uid: string;
  email: string;
  name: string;
  role: "student" | "admin";
  /** Student registration details (collected on /login register form). */
  classLevel?: string;
  targetExam?: string;
  board?: string;
  phone?: string;
  school?: string;
  status?: "active" | "removed";
}

interface AuthState {
  user: User | null;
  profile: Profile | null;
  /** true = admin, or a registered student who has NOT been removed.
   *  Registration is OPEN (no admin approval); the admin removes outsiders
   *  from the Admin Dashboard, which blocks them instantly. */
  active: boolean;
  /** true = signed-in student the admin has removed/blocked. */
  removed: boolean;
  loading: boolean;
  configured: boolean;
}

const Ctx = createContext<AuthState>({
  user: null, profile: null, active: false, removed: false,
  loading: true, configured: firebaseConfigured,
});
export const useAuth = () => useContext(Ctx);

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null, profile: null, active: false, removed: false,
    loading: true, configured: firebaseConfigured,
  });

  useEffect(() => {
    const fb = getFirebase();
    if (!fb) { setState((s) => ({ ...s, loading: false })); return; }
    return onAuthStateChanged(fb.auth, async (user) => {
      if (!user) {
        setState({ user: null, profile: null, active: false, removed: false, loading: false, configured: true });
        return;
      }
      try {
        const email = (user.email ?? "").toLowerCase();
        // Admin authority comes ONLY from the allow-listed Firebase
        // email/password credential. A stored profile role never grants
        // admin, and Google/anonymous providers get no access at all.
        // firestore.rules enforces the identical rule server-side.
        const isPasswordUser = user.providerData.some((p) => p.providerId === "password");
        const isAdminEmail = isPasswordUser && adminEmails.includes(email);
        if (!isPasswordUser || !email) {
          setState({ user, profile: null, active: false, removed: false, loading: false, configured: true });
          return;
        }
        // OPEN REGISTRATION: any student who registers with email/password
        // is active immediately — no admin approval step. The only block
        // is the admin-managed removed list (Admin Dashboard -> Students ->
        // Remove), checked here and enforced server-side in firestore.rules
        // via the blockedEmails collection.
        const ref = doc(fb.db, "users", user.uid);
        // Parallel reads: login no longer waits for blocked-check THEN profile.
        const [bSnap, snap] = await Promise.all([
          isAdminEmail ? Promise.resolve(null) : getDoc(doc(fb.db, "blockedEmails", email)).catch(() => null),
          getDoc(ref),
        ]);
        const removed = Boolean(bSnap?.exists()) || (snap.exists() && snap.data().status === "removed" && !isAdminEmail);
        if (removed) {
          setState({ user, profile: null, active: false, removed: true, loading: false, configured: true });
          return;
        }
        let profile: Profile;
        if (snap.exists()) {
          const d = snap.data();
          // Role is derived from the credential, never trusted from the
          // stored profile: allow-listed admin email -> admin, everyone
          // else who registered -> student.
          profile = {
            uid: user.uid,
            email: user.email ?? "",
            name: d.name || user.displayName || "",
            role: isAdminEmail ? "admin" : "student",
            classLevel: d.classLevel || undefined,
            targetExam: d.targetExam || undefined,
            board: d.board || undefined,
            phone: d.phone || undefined,
            school: d.school || undefined,
            status: d.status === "removed" ? "removed" : "active",
          };
          if (isAdminEmail && d.role !== "admin") {
            void setDoc(ref, { ...profile }, { merge: true }).catch(() => null);
          }
        } else {
          // First login/registration: create the profile. The register
          // form merges the full details (class, phone, target exam…)
          // into this same document right after account creation.
          const role = isAdminEmail ? "admin" : "student";
          profile = { uid: user.uid, email: user.email ?? "", name: user.displayName || "", role };
          void setDoc(ref, { ...profile, createdAt: serverTimestamp() }, { merge: true }).catch(() => null);
        }
        setState({ user, profile, active: true, removed: false, loading: false, configured: true });
      } catch {
        setState({ user, profile: null, active: false, removed: false, loading: false, configured: true });
      }
    });
  }, []);

  return <Ctx.Provider value={state}>{children}</Ctx.Provider>;
}
