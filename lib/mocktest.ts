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

export type QuestionType = "single" | "multiple" | "numerical" | "integer";

export interface Question {
  id: string;
  subject: Subject;
  section: "A" | "B"; // A = MCQ, B = numerical value (legacy JEE Main shape)
  /** Defaults from section when absent: A -> single, B -> numerical.
   *  "multiple" = JEE Advanced multi-correct (exact set match);
   *  "integer" = integer-type numerical. */
  type?: QuestionType;
  text: string;
  options?: string[]; // 4 options for MCQ types
  imageUrl?: string;
}

export function questionType(q: Question): QuestionType {
  return q.type ?? (q.section === "B" ? "numerical" : "single");
}

/** answer = option index (0-3) single, option indexes[] multiple,
 *  numeric value numerical/integer */
export type AnswerKey = Record<string, number | number[]>;
export type StudentAnswer = number | string | number[];

export function isAnswered(v: StudentAnswer | undefined): boolean {
  if (v === undefined || v === null || v === "") return false;
  if (Array.isArray(v)) return v.length > 0;
  return true;
}

/** Firestore Timestamp | epoch millis -> epoch millis (0 if unknown). */
export function toMillis(v: unknown): number {
  if (typeof v === "number") return v;
  if (v && typeof v === "object") {
    const t = v as { seconds?: number; toMillis?: () => number };
    if (typeof t.toMillis === "function") return t.toMillis();
    if (typeof t.seconds === "number") return t.seconds * 1000;
  }
  return 0;
}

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

/** Lightweight test metadata for the student dashboard (testIndex/{testId}).
 *  The dashboard must NEVER stream full question papers to every student;
 *  it listens to these small docs and the paper is read once at exam start. */
export interface TestMeta {
  id: string;
  title: string;
  description?: string;
  status: "draft" | "published";
  durationMin: number;
  marksCorrect: number;
  marksWrong: number;
  questionCount: number;
  createdAt: number;
  publishedAt?: number;
}

export interface Attempt {
  id: string;
  testId: string;
  testTitle: string;
  uid: string;
  studentName: string;
  studentEmail: string;
  status: "in-progress" | "submitted";
  answers: Record<string, StudentAnswer>;
  markedForReview: string[];
  startedAt: number | { seconds: number; nanoseconds?: number };
  submittedAt?: number | { seconds: number; nanoseconds?: number };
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
  answers: Record<string, StudentAnswer>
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
    if (!isAnswered(given)) {
      unattempted++;
      ss.unattempted++;
      continue;
    }
    const expected = key[q.id];
    const type = questionType(q);
    let isCorrect: boolean;
    if (type === "multiple") {
      // Exact set match (JEE Advanced partial marking is a future,
      // per-exam configurable scheme — not silently approximated here).
      const got = (Array.isArray(given) ? given : [Number(given)])
        .map(Number).sort((a, b) => a - b);
      const want = (Array.isArray(expected) ? expected : [Number(expected)])
        .map(Number).sort((a, b) => a - b);
      isCorrect = got.length === want.length && got.every((v, i) => v === want[i]);
    } else if (type === "single") {
      isCorrect = Number(given) === Number(expected);
    } else {
      isCorrect = Number.isFinite(Number(given))
        && Math.abs(Number(given) - Number(expected)) < 1e-9;
    }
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
  warnings: string[];
  totalRows: number;
  invalidRows: number;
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
    return { questions: [], answers: {}, errors: ["File is not valid JSON."], warnings: [], totalRows: 0, invalidRows: 0 };
  }
  const rows = Array.isArray(data) ? data : (data as { questions?: unknown[] })?.questions;
  if (!Array.isArray(rows)) return { questions: [], answers: {}, errors: ["JSON must be an array of questions (or {questions:[...]})."], warnings: [], totalRows: 0, invalidRows: 0 };
  return rowsToQuestions(rows as Record<string, unknown>[], errors);
}

/** CSV columns: subject,section,question,optionA,optionB,optionC,optionD,answer,imageUrl
 *  answer = A/B/C/D for MCQ, numeric value for section B. Quote fields containing commas. */
export function parseQuestionsCsv(raw: string): ParsedUpload {
  const errors: string[] = [];
  const lines = raw.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return { questions: [], answers: {}, errors: ["CSV needs a header row plus at least one question row."], warnings: [], totalRows: 0, invalidRows: 0 };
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
  const warnings: string[] = [];
  const seenIds = new Set<string>();
  const seenText = new Map<string, number>();
  let invalidRows = 0;
  if (rows.length > 200) {
    errors.push(`Too many questions (${rows.length}); maximum is 200 per test (Firestore document limit).`);
  }
  rows.forEach((row, i) => {
    const n = i + 1;
    const fail = (msg: string) => { errors.push(`Row ${n}: ${msg}`); invalidRows++; };
    const subject = normSubject(row.subject);
    const text = String(row.text ?? row.question ?? "").trim();
    const options = Array.isArray(row.options) ? row.options.map((o) => String(o).trim()) : [];
    // Explicit type wins; otherwise derive from section (legacy uploads).
    const rawType = String(row.type ?? "").trim().toLowerCase();
    const rawSection = String(row.section ?? "").trim().toUpperCase();
    let type: QuestionType;
    if (rawType) {
      if (!["single", "multiple", "numerical", "integer"].includes(rawType)) {
        fail(`type must be single, multiple, numerical or integer (got "${rawType}").`); return;
      }
      type = rawType as QuestionType;
    } else if (rawSection) {
      if (rawSection !== "A" && rawSection !== "B") { fail(`section must be A or B (got "${rawSection}").`); return; }
      type = rawSection === "B" ? "numerical" : "single";
    } else {
      type = options.length ? "single" : "numerical";
    }
    const section: "A" | "B" = type === "single" || type === "multiple" ? "A" : "B";
    if (!subject) { fail("subject must be Physics, Chemistry or Mathematics."); return; }
    if (!text) { fail("question text is empty."); return; }
    if (text.length > 5000) { fail("question text is too long (max 5000 characters)."); return; }
    const textKey = text.toLowerCase().replace(/\s+/g, " ");
    if (seenText.has(textKey)) { fail(`duplicate of row ${seenText.get(textKey)} (same question text).`); return; }
    if (section === "A") {
      if (options.length !== 4) { fail("MCQ needs exactly 4 options."); return; }
      if (options.some((o) => !o)) { fail("all 4 options must be non-empty."); return; }
      if (options.some((o) => o.length > 1000)) { fail("an option is too long (max 1000 characters)."); return; }
      if (new Set(options.map((o) => o.toLowerCase())).size !== 4)
        warnings.push(`Row ${n}: two options look identical — check before publishing.`);
    }
    const imageUrl = row.imageUrl ? String(row.imageUrl).trim() : "";
    if (imageUrl && !/^https:\/\//i.test(imageUrl)) { fail("imageUrl must be an https:// URL."); return; }

    const rawAns = row.answer;
    let ans: number | number[];
    const parseOption = (v: unknown): number | null => {
      if (typeof v === "string" && /^[A-Da-d]$/.test(v.trim()))
        return v.trim().toUpperCase().charCodeAt(0) - 65;
      const num = Number(v);
      return Number.isInteger(num) && num >= 0 && num <= 3 ? num : null;
    };
    if (type === "multiple") {
      const parts = Array.isArray(rawAns) ? rawAns : String(rawAns ?? "").split(/[,;\s]+/).filter(Boolean);
      const parsed = parts.map(parseOption);
      if (!parts.length || parsed.some((v) => v === null)) {
        fail('multiple-correct answer must list options, e.g. "A,C" or [0,2].'); return;
      }
      ans = [...new Set(parsed as number[])].sort((a, b) => a - b);
      if ((ans as number[]).length < 2) warnings.push(`Row ${n}: multiple-correct question has only one correct option.`);
    } else if (type === "single") {
      const parsed = parseOption(rawAns);
      if (parsed === null) { fail("answer missing/invalid (MCQ: A-D or 0-3)."); return; }
      ans = parsed;
    } else {
      ans = Number(rawAns);
      if (!Number.isFinite(ans)) { fail("numerical answer must be a number."); return; }
      if (type === "integer" && !Number.isInteger(ans)) { fail("integer-type answer must be a whole number."); return; }
    }
    const providedId = row.id ? String(row.id).trim() : "";
    const id = providedId || `q${questions.length + 1}`;
    if (seenIds.has(id)) { fail(`duplicate question id "${id}".`); return; }
    seenIds.add(id);
    seenText.set(textKey, n);
    questions.push({
      id, subject, section, type, text,
      ...(section === "A" ? { options } : {}),
      ...(imageUrl ? { imageUrl } : {}),
    });
    answers[id] = ans;
  });
  return { questions, answers, errors, warnings, totalRows: rows.length, invalidRows };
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
