// Server-side scoring. Mirrors lib/mocktest.ts scoreAttempt exactly
// (parity is asserted in worker/tests/worker.test.mjs against known cases);
// the Worker is the authoritative scorer, the client copy is legacy-only.
export type Subject = "Physics" | "Chemistry" | "Mathematics";
export const SUBJECTS: Subject[] = ["Physics", "Chemistry", "Mathematics"];
export type QuestionType = "single" | "multiple" | "numerical" | "integer";

export interface Question {
  id: string;
  subject: Subject;
  section: "A" | "B";
  type?: QuestionType;
  text: string;
  options?: string[];
  imageUrl?: string;
  [k: string]: unknown;
}
export type AnswerKey = Record<string, number | number[]>;
export type StudentAnswer = number | string | number[];

export function questionType(q: Question): QuestionType {
  return q.type ?? (q.section === "B" ? "numerical" : "single");
}
export function isAnswered(v: StudentAnswer | undefined): boolean {
  if (v === undefined || v === null || v === "") return false;
  if (Array.isArray(v)) return v.length > 0;
  return true;
}

export interface SubjectScore {
  subject: Subject; score: number; max: number;
  correct: number; wrong: number; unattempted: number;
}

export function scoreAttempt(
  test: { questions: Question[]; marksCorrect: number; marksWrong: number },
  key: AnswerKey,
  answers: Record<string, StudentAnswer>,
) {
  const bySubject = new Map<Subject, SubjectScore>();
  for (const s of SUBJECTS)
    bySubject.set(s, { subject: s, score: 0, max: 0, correct: 0, wrong: 0, unattempted: 0 });
  let score = 0, correct = 0, wrong = 0, unattempted = 0;
  for (const q of test.questions) {
    const ss = bySubject.get(q.subject)!;
    ss.max += test.marksCorrect;
    const given = answers[q.id];
    if (!isAnswered(given)) { unattempted++; ss.unattempted++; continue; }
    const expected = key[q.id];
    const type = questionType(q);
    let isCorrect: boolean;
    if (type === "multiple") {
      const got = (Array.isArray(given) ? given : [Number(given)]).map(Number).sort((a, b) => a - b);
      const want = (Array.isArray(expected) ? expected : [Number(expected)]).map(Number).sort((a, b) => a - b);
      isCorrect = got.length === want.length && got.every((v, i) => v === want[i]);
    } else if (type === "single") {
      isCorrect = Number(given) === Number(expected);
    } else {
      isCorrect = Number.isFinite(Number(given)) && Math.abs(Number(given) - Number(expected)) < 1e-9;
    }
    if (isCorrect) { score += test.marksCorrect; ss.score += test.marksCorrect; correct++; ss.correct++; }
    else { score -= test.marksWrong; ss.score -= test.marksWrong; wrong++; ss.wrong++; }
  }
  return {
    score,
    maxScore: test.questions.length * test.marksCorrect,
    correct, wrong, unattempted,
    subjectScores: [...bySubject.values()].filter((s) => s.max > 0),
  };
}
