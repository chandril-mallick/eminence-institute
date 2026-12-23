import { questionType, type Question, type StudentAnswer } from "./scoring.ts";

export const MAX_BODY_BYTES = 256 * 1024;

/** Validate a student answer map against the paper. Unknown question ids,
 *  out-of-range options and non-numeric values are rejected — never stored.
 *  Returns a cleaned copy (multiple answers deduped+sorted, "" dropped). */
export function validateAnswers(
  questions: Question[],
  raw: unknown,
): { answers: Record<string, StudentAnswer> } | { error: string } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw))
    return { error: "answers must be an object" };
  const byId = new Map(questions.map((q) => [q.id, q]));
  const entries = Object.entries(raw as Record<string, unknown>);
  if (entries.length > questions.length) return { error: "too many answers" };
  const answers: Record<string, StudentAnswer> = {};
  for (const [id, v] of entries) {
    const q = byId.get(id);
    if (!q) return { error: `unknown question id: ${id}` };
    if (v === "" || v === null || v === undefined) continue;
    const type = questionType(q);
    if (type === "single") {
      if (!Number.isInteger(v) || (v as number) < 0 || (v as number) > 3)
        return { error: `answer for ${id} must be an option index 0-3` };
      answers[id] = v as number;
    } else if (type === "multiple") {
      if (!Array.isArray(v) || v.length > 4 ||
          v.some((x) => !Number.isInteger(x) || x < 0 || x > 3))
        return { error: `answer for ${id} must be a list of option indexes 0-3` };
      const clean = [...new Set(v as number[])].sort((a, b) => a - b);
      if (clean.length) answers[id] = clean;
    } else {
      const s = typeof v === "number" ? String(v) : v;
      if (typeof s !== "string" || s.length > 32 || !Number.isFinite(Number(s)))
        return { error: `answer for ${id} must be a number` };
      if (type === "integer" && !Number.isInteger(Number(s)))
        return { error: `answer for ${id} must be a whole number` };
      answers[id] = s;
    }
  }
  return { answers };
}

export function validateMarked(
  questions: Question[],
  raw: unknown,
): { marked: string[] } | { error: string } {
  if (raw === undefined) return { marked: [] };
  if (!Array.isArray(raw) || raw.length > questions.length ||
      raw.some((x) => typeof x !== "string"))
    return { error: "markedForReview must be a list of question ids" };
  const ids = new Set(questions.map((q) => q.id));
  const marked = [...new Set(raw as string[])];
  if (marked.some((id) => !ids.has(id))) return { error: "markedForReview has unknown question id" };
  return { marked };
}

/** Strip anything answer-like from a question before it leaves the server. */
export function publicQuestion(q: Question): Question {
  const { id, subject, section, type, text, options, imageUrl } = q;
  return {
    id, subject, section, text,
    ...(type ? { type } : {}),
    ...(options ? { options } : {}),
    ...(imageUrl ? { imageUrl } : {}),
  };
}
