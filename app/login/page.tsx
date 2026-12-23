"use client";
import AuthProvider from "@/components/AuthProvider";
import LoginForm from "@/components/LoginForm";

// Student portal ONLY: open registration (full form) + login, dashboard
// opens immediately, no admin approval. The admin account is rejected
// here and must use /admin/login (see components/LoginForm.tsx).
export default function LoginPage() {
  return <AuthProvider><LoginForm variant="student" /></AuthProvider>;
}
