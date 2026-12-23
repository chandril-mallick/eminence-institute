// Unit tests for scoring + upload parsing. Run: node tests/mocktest.test.mjs
// (Node >=22 strips TypeScript types from lib/mocktest.ts on import.)
import assert from "node:assert";
import { scoreAttempt, parseQuestionsJson, parseQuestionsCsv } from "../lib/mocktest.ts";

const test = { marksCorrect: 4, marksWrong: 1, questions: [
  { id: "q1", subject: "Physics", section: "A", type: "single", text: "p", options: ["a","b","c","d"] },
  { id: "q2", subject: "Chemistry", section: "A", type: "multiple", text: "c", options: ["a","b","c","d"] },
  { id: "q3", subject: "Mathematics", section: "B", type: "integer", text: "m" },
  { id: "q4", subject: "Physics", section: "B", text: "legacy numerical" },
]};
const key = { q1: 1, q2: [0, 2], q3: 7, q4: 2.5 };
let r = scoreAttempt(test, key, { q1: 1, q2: [2, 0], q3: "7", q4: 2.5 });
assert.equal(r.score, 16); assert.equal(r.correct, 4);
r = scoreAttempt(test, key, { q1: 0, q2: [0], q3: 8 }); // wrong, partial-set wrong, wrong, skipped
assert.equal(r.score, -3); assert.equal(r.wrong, 3); assert.equal(r.unattempted, 1);
r = scoreAttempt(test, key, { q2: [] });
assert.equal(r.unattempted, 4);

let p = parseQuestionsJson(JSON.stringify([
  { subject: "Physics", type: "multiple", question: "pick", options: ["a","b","c","d"], answer: "A,C" },
  { subject: "Maths", type: "integer", question: "int?", answer: 7 },
  { subject: "Physics", question: "pick", options: ["a","b","c","d"], answer: "A" },
  { subject: "Chemistry", question: "bad opts", options: ["a","","c","d"], answer: "A" },
  { subject: "Chemistry", question: "bad img", options: ["a","b","c","d"], answer: "A", imageUrl: "http://x/y.png" },
  { id: "dup", subject: "Physics", question: "one", options: ["a","b","c","d"], answer: 0 },
  { id: "dup", subject: "Physics", question: "two", options: ["a","b","c","d"], answer: 0 },
]));
assert.equal(p.totalRows, 7);
assert.equal(p.questions.length, 3, JSON.stringify(p.errors));
assert.equal(p.invalidRows, 4);
assert.deepEqual(p.answers[p.questions[0].id], [0, 2]);

p = parseQuestionsCsv("subject,section,question,optionA,optionB,optionC,optionD,answer\nPhysics,A,\"What, exactly?\",a,b,c,d,B\nMathematics,B,Find x,,,,,7");
assert.equal(p.questions.length, 2, JSON.stringify(p.errors));
assert.equal(p.answers.q1, 1); assert.equal(p.answers.q2, 7);
console.log("All mocktest unit tests passed.");
