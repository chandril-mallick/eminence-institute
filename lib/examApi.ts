// Phase 2 exam API client (Cloudflare Worker + Hono).
// Active ONLY when NEXT_PUBLIC_EXAM_API_URL is set at build time; until the
// Worker is deployed + verified, the app keeps the legacy Firestore path
// and nothing changes for students. Once set, start/sync/submit go through
// the Worker and scoring is server-side only.
import type { User } from "firebase/auth";
import type { MockTest, StudentAnswer } from "@/lib/mocktest";

export const examApiUrl = (process.env.NEXT_PUBLIC_EXAM_API_URL || "").replace(/\/$/, "");
export const examApiEnabled = examApiUrl.length > 0;

export interface StartResponse {
  attemptId: string;
  status: "in-progress" | "submitted";
  startedAt: string;
  deadlineAt: string;
  answers: Record<string, StudentAnswer>;
  markedForReview: string[];
  answersVersion: number;
  test: MockTest;
}

async function call<T>(user: User, path: string, body?: unknown, method = "POST"): Promise<T> {
  const attempt = async (forceRefresh: boolean) => {
    const token = await user.getIdToken(forceRefresh);
    return fetch(`${examApiUrl}${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  };
  let res = await attempt(false);
  // Expired ID token mid-exam: refresh once and retry the same request.
  // Sync/submit are idempotent server-side, so retrying is safe.
  if (res.status === 401) res = await attempt(true);
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    const err = new Error(data.error || `exam API error (${res.status})`) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return data;
}

export const examApi = {
  start: (user: User, examId: string) =>
    call<StartResponse>(user, `/api/exams/${encodeURIComponent(examId)}/start`, {}),
  sync: (user: User, examId: string, answers: Record<string, StudentAnswer>,
         markedForReview: string[], answersVersion: number) =>
    call<{ saved: boolean; answersVersion: number }>(
      user, `/api/exams/${encodeURIComponent(examId)}/sync`,
      { answers, markedForReview, answersVersion }),
  submit: (user: User, examId: string, answers: Record<string, StudentAnswer>,
           markedForReview: string[]) =>
    call<{ score: number; maxScore: number }>(
      user, `/api/exams/${encodeURIComponent(examId)}/submit`,
      { answers, markedForReview }),
  result: (user: User, examId: string) =>
    call<{ score: number; maxScore: number }>(
      user, `/api/exams/${encodeURIComponent(examId)}/result`, undefined, "GET"),
};
