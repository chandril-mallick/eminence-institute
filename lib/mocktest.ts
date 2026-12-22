// JEE Main mock-test domain logic: types, pattern, scoring, upload parsing.
//
// Firestore layout (see firestore.rules):
//   users/{uid}                          profile + role (student|admin)
//   mockTests/{testId}                   test meta + questions WITHOUT answers
//   mockTests/{testId}/private/answers   answer key (admin, or student after submit)
//   attempts/{testId}_{uid}              one attempt per student per test
//
// Concurrency design for 100+ simultaneous students:
//   - The whole site is a static export served from Cloudflare's CDN, so page
//     loads never hit an origin server.
//   - A test paper is ONE Firestore document read per student (questions are an
//     array inside the test doc), not 75 separate reads.
//   - Answers autosave to the student's own attempt doc, debounced with
//     jitter + max-wait and backed up on-device (see app/mock/page.tsx), so
//     100 students produce small, spread-out writes — no hot document: every
//     student writes only their own attempt doc.
//   - The admin results page never streams attempts (that would burn the
//     free daily read quota on autosaves mid-exam); submissions stream via
//     the leaderboard collection, written once per student.
//   - Scorecard + leaderboard use onSnapshot listeners, so results update in
//     realtime as classmates submit.

export type Subject = "Physics" | "Chemistry" | "Mathematics";
export const SUBJECTS: Subject[] = ["Physics", "Chemistry", "Mathematics"];

export interface Question {
  id: string;
  subject: Subject;
  section: "A" | "B"; // A = MCQ, B = numerical value
  text: string;
  options?: string[]; // 4 options for section A
  imageUrl?: string;
}

/** answer = option index (0-3) for MCQ, numeric value for section B */
export type AnswerKey = Record<string, number>;

export interface MockTest {
  id: string;
  title: string;
  description?: string;
  status: "draft" | "published";
  durationMin: number;
  marksCorrect: number; // JEE Main: +4
  marksWrong: number; // JEE Main: -1 (stored as positive number)
  questions: Question[];
  createdBy: string;
  createdAt: number;
  publishedAt?: number;
}

export interface SubjectScore {
  subject: Subject;
  score: number;
  max: number;
  correct: number;
  wrong: number;
  unattempted: number;
}

export interface Attempt {
  id: string;
  testId: string;
  testTitle: string;
  uid: string;
  studentName: string;
  studentEmail: string;
  status: "in-progress" | "submitted";
  answers: Record<string, number | string>;
  markedForReview: string[];
  startedAt: number;
  submittedAt?: number;
  score?: number;
  maxScore?: number;
  subjectScores?: SubjectScore[];
  correct?: number;
  wrong?: number;
  unattempted?: number;
}

/** Official JEE Main pattern (2025 onwards): 75 questions, 300 marks, 3 hours.
 *  Per subject: 20 MCQ (Section A) + 5 numerical (Section B), +4 / -1. */
export const JEE_MAIN_PATTERN = {
  durationMin: 180,
  marksCorrect: 4,
  marksWrong: 1,
  perSubject: { sectionA: 20, sectionB: 5 },
  totalQuestions: 75,
  totalMarks: 300,
};

export function scoreAttempt(
  test: Pick<MockTest, "questions" | "marksCorrect" | "marksWrong">,
  key: AnswerKey,
  answers: Record<string, number | string>
) {
  const bySubject = new Map<Subject, SubjectScore>();
  for (const s of SUBJECTS)
    bySubject.set(s, { subject: s, score: 0, max: 0, correct: 0, wrong: 0, unattempted: 0 });

  let score = 0,
    correct = 0,
    wrong = 0,
    unattempted = 0;

  for (const q of test.questions) {
    const ss = bySubject.get(q.subject)!;
    ss.max += test.marksCorrect;
    const given = answers[q.id];
    if (given === undefined || given === "" || given === null) {
      unattempted++;
      ss.unattempted++;
      continue;
    }
    const expected = key[q.id];
    const isCorrect =
      q.section === "A"
        ? Number(given) === expected
        : Math.abs(Number(given) - expected) < 1e-9;
    if (isCorrect) {
      score += test.marksCorrect;
      ss.score += test.marksCorrect;
      correct++;
      ss.correct++;
    } else {
      score -= test.marksWrong;
      ss.score -= test.marksWrong;
      wrong++;
      ss.wrong++;
    }
  }
  return {
    score,
    maxScore: test.questions.length * test.marksCorrect,
    correct,
    wrong,
    unattempted,
    subjectScores: [...bySubject.values()].filter((s) => s.max > 0),
  };
}

// ---------- Admin upload parsing (JSON / CSV) ----------

export interface ParsedUpload {
  questions: Question[];
  answers: AnswerKey;
  errors: string[];
}

function normSubject(v: unknown): Subject | null {
  const s = String(v ?? "").trim().toLowerCase();
  if (s.startsWith("phy")) return "Physics";
  if (s.startsWith("chem")) return "Chemistry";
  if (s.startsWith("math")) return "Mathematics";
  return null;
}

/** Accepts a JSON array of
 *  {subject, section?, question/text, options:[4], answer (0-3 | "A"-"D" | number), imageUrl?} */
export function parseQuestionsJson(raw: string): ParsedUpload {
  const errors: string[] = [];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { questions: [], answers: {}, errors: ["File is not valid JSON."] };
  }
  const rows = Array.isArray(data) ? data : (data as { questions?: unknown[] })?.questions;
  if (!Array.isArray(rows)) return { questions: [], answers: {}, errors: ["JSON must be an array of questions (or {questions:[...]})."] };
  return rowsToQuestions(rows as Record<string, unknown>[], errors);
}

/** CSV columns: subject,section,question,optionA,optionB,optionC,optionD,answer,imageUrl
 *  answer = A/B/C/D for MCQ, numeric value for section B. Quote fields containing commas. */
export function parseQuestionsCsv(raw: string): ParsedUpload {
  const errors: string[] = [];
  const lines = raw.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return { questions: [], answers: {}, errors: ["CSV needs a header row plus at least one question row."] };
  const header = splitCsvLine(lines[0]).map((h) => h.trim().toLowerCase());
  const rows = lines.slice(1).map((line) => {
    const cells = splitCsvLine(line);
    const row: Record<string, unknown> = {};
    header.forEach((h, i) => (row[h] = cells[i] ?? ""));
    row.options = [row.optiona, row.optionb, row.optionc, row.optiond].filter(
      (o) => String(o ?? "").trim() !== ""
    );
    row.text = row.question ?? row.text;
    row.imageUrl = row.imageurl;
    return row;
  });
  return rowsToQuestions(rows, errors);
}

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "",
    inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (inQuotes) {
      if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') inQuotes = false;
      else cur += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") { out.push(cur); cur = ""; }
    else cur += c;
  }
  out.push(cur);
  return out;
}

function rowsToQuestions(rows: Record<string, unknown>[], errors: string[]): ParsedUpload {
  const questions: Question[] = [];
  const answers: AnswerKey = {};
  rows.forEach((row, i) => {
    const n = i + 1;
    const subject = normSubject(row.subject);
    const text = String(row.text ?? row.question ?? "").trim();
    const options = Array.isArray(row.options) ? row.options.map((o) => String(o)) : [];
    const section: "A" | "B" =
      String(row.section ?? (options.length ? "A" : "B")).trim().toUpperCase() === "B" ? "B" : "A";
    if (!subject) { errors.push(`Row ${n}: subject must be Physics, Chemistry or Mathematics.`); return; }
    if (!text) { errors.push(`Row ${n}: question text is empty.`); return; }
    if (section === "A" && options.length !== 4) { errors.push(`Row ${n}: MCQ needs exactly 4 options.`); return; }

    const rawAns = row.answer;
    let ans: number;
    if (section === "A" && typeof rawAns === "string" && /^[A-Da-d]$/.test(rawAns.trim())) {
      ans = rawAns.trim().toUpperCase().charCodeAt(0) - 65;
    } else {
      ans = Number(rawAns);
    }
    if (!Number.isFinite(ans) || (section === "A" && (ans < 0 || ans > 3))) {
      errors.push(`Row ${n}: answer missing/invalid (MCQ: A-D or 0-3; numerical: a number).`);
      return;
    }
    const id = `q${questions.length + 1}`;
    questions.push({
      id,
      subject,
      section,
      text,
      ...(section === "A" ? { options } : {}),
      ...(row.imageUrl ? { imageUrl: String(row.imageUrl) } : {}),
    });
    answers[id] = ans;
  });
  return { questions, answers, errors };
}

/** Pattern check shown to admin before publishing (warning only, not blocking,
 *  so smaller chapter tests are allowed). */
export function patternWarnings(questions: Question[]): string[] {
  const warnings: string[] = [];
  for (const s of SUBJECTS) {
    const a = questions.filter((q) => q.subject === s && q.section === "A").length;
    const b = questions.filter((q) => q.subject === s && q.section === "B").length;
    if (a !== JEE_MAIN_PATTERN.perSubject.sectionA || b !== JEE_MAIN_PATTERN.perSubject.sectionB)
      warnings.push(
        `${s}: ${a} MCQ + ${b} numerical (full JEE Main pattern is 20 MCQ + 5 numerical).`
      );
  }
  return warnings;
}

export const SAMPLE_UPLOAD_JSON = JSON.stringify(
  [
    { subject: "Physics", section: "A", question: "A body moves with uniform acceleration. Which quantity remains constant?", options: ["Velocity", "Acceleration", "Displacement", "Momentum"], answer: "B" },
    { subject: "Chemistry", section: "A", question: "Atomic number of carbon is:", options: ["4", "6", "8", "12"], answer: "B" },
    { subject: "Mathematics", section: "B", question: "If x + 1/x = 3, find x^2 + 1/x^2.", answer: 7 },
  ],
  null,
  2
);
