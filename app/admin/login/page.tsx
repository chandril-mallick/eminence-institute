"use client";
import AuthProvider from "@/components/AuthProvider";
import LoginForm from "@/components/LoginForm";

// Admin portal ONLY: allow-listed admin Firebase email/password credential,
// login only (no registration). Students are rejected here and must use
// /login (see components/LoginForm.tsx).
export default function AdminLoginPage() {
  return <AuthProvider><LoginForm variant="admin" /></AuthProvider>;
}
