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
}

interface AuthState {
  user: User | null;
  profile: Profile | null;
  /** true = admin or admin-approved student; false = signed in but NOT approved. */
  approved: boolean;
  loading: boolean;
  configured: boolean;
}

const Ctx = createContext<AuthState>({ user: null, profile: null, approved: false, loading: true, configured: firebaseConfigured });
export const useAuth = () => useContext(Ctx);

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null, profile: null, approved: false, loading: true, configured: firebaseConfigured,
  });

  useEffect(() => {
    const fb = getFirebase();
    if (!fb) { setState((s) => ({ ...s, loading: false })); return; }
    return onAuthStateChanged(fb.auth, async (user) => {
      if (!user) { setState({ user: null, profile: null, approved: false, loading: false, configured: true }); return; }
      try {
        // APPROVED STUDENTS ONLY. An email/password account alone gives NO
        // access: the admin must first add the student's email to the
        // approvedEmails collection (Admin Dashboard -> Approved Students,
        // after the student submits the institute Google Form with name +
        // email only). firestore.rules enforces the same check server-side,
        // and also rejects anonymous/Google sign-in providers.
        const email = (user.email ?? "").toLowerCase();
        // Admin authority comes ONLY from the allow-listed Firebase
        // email/password credential. A stored profile role never grants
        // admin, and Google/anonymous providers get no access at all.
        // firestore.rules enforces the identical rule server-side.
        const isPasswordUser = user.providerData.some((p) => p.providerId === "password");
        const isAdminEmail = isPasswordUser && adminEmails.includes(email);
        let approved = isAdminEmail;
        if (!approved && isPasswordUser && email) {
          const aSnap = await getDoc(doc(fb.db, "approvedEmails", email)).catch(() => null);
          approved = Boolean(aSnap?.exists() && aSnap.data().approved === true);
        }
        if (!approved) {
          setState({ user, profile: null, approved: false, loading: false, configured: true });
          return;
        }
        const ref = doc(fb.db, "users", user.uid);
        const snap = await getDoc(ref);
        let profile: Profile;
        if (snap.exists()) {
          const d = snap.data();
          // Role is derived from the credential, never trusted from the
          // stored profile: allow-listed admin email -> admin, everyone
          // else who is approved -> student.
          profile = { uid: user.uid, email: user.email ?? "", name: d.name || user.displayName || "", role: isAdminEmail ? "admin" : "student" };
          if (isAdminEmail && d.role !== "admin") {
            await setDoc(ref, { ...profile }, { merge: true }).catch(() => null);
          }
        } else {
          // First login: create profile. Admin only if email is allow-listed
          // (NEXT_PUBLIC_ADMIN_EMAILS); firestore.rules enforces the same list.
          const role = isAdminEmail ? "admin" : "student";
          profile = { uid: user.uid, email: user.email ?? "", name: user.displayName || "", role };
          await setDoc(ref, { ...profile, createdAt: serverTimestamp() });
        }
        setState({ user, profile, approved: true, loading: false, configured: true });
      } catch {
        setState({ user, profile: null, approved: false, loading: false, configured: true });
      }
    });
  }, []);

  return <Ctx.Provider value={state}>{children}</Ctx.Provider>;
}
