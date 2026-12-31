"use client";
import Copyright from "@/components/Copyright";
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { TAP_FEEDBACK } from "@/lib/physics-ui";

/* Landing for the real mock-test portal (/dashboard -> /mock). The sample
   question below is a practice demo only; enrolled students attempt the
   teacher-set papers after login. No backend/auth change. */
const SAMPLE = [
  { q: "A ball is thrown at 20 m/s at 30° to the horizontal. Take g = 10 m/s². Its time of flight is:", options: ["1 s", "2 s", "3 s", "4 s"], answer: 1, why: "T = 2u sinθ / g = 2 × 20 × 0.5 / 10 = 2 s." },
  { q: "A 2 kg block is pushed with 20 N on a smooth surface. Its acceleration is:", options: ["5 m/s²", "10 m/s²", "20 m/s²", "40 m/s²"], answer: 1, why: "a = F / m = 20 / 2 = 10 m/s²." },
  { q: "Resistors 3 Ω and 6 Ω in parallel give an equivalent resistance of:", options: ["2 Ω", "4.5 Ω", "9 Ω", "18 Ω"], answer: 0, why: "1/R_eq = 1/3 + 1/6 = 1/2, so R_eq = 2 Ω." },
];
export default function MockTestClient() {
  const [i, setI] = useState(0); const [picked, setPicked] = useState<number | null>(null); const [score, setScore] = useState(0);
  const done = i >= SAMPLE.length; const cur = SAMPLE[Math.min(i, SAMPLE.length - 1)];
  return (
    <div className="min-h-screen bg-amber-50/40 text-slate-900">
      <main className="mx-auto max-w-3xl px-5 py-10 sm:py-16">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#0071E3]">Mock tests</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">Practise like the exam hall.</h1>
        <p className="mt-4 text-lg text-slate-600">Enrolled Eminence students attempt timed, teacher-set papers with an instant scorecard, rank and leaderboard. Try three sample questions first.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button label="Start Mock Test" href="/dashboard" variant="primary" size="lg" className="min-h-[52px] w-full rounded-full px-7 text-[17px] sm:w-auto" />
          <Button label="WhatsApp Enquiry" href="https://wa.me/918240215962?text=Hello%20Abir%20Sir%2C%20please%20share%20mock%20test%20and%20batch%20details." target="_blank" rel="noreferrer" variant="secondary" size="lg" className="min-h-[52px] w-full rounded-full px-7 text-[17px] sm:w-auto" />
        </div>

        <Card className="mt-10 rounded-3xl p-6 sm:p-8">
          <div className="h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={done ? 100 : Math.round((i / SAMPLE.length) * 100)} aria-valuemin={0} aria-valuemax={100}>
            <motion.div className="h-full origin-left rounded-full bg-[#0071E3]"
              animate={{ scaleX: done ? 1 : i / SAMPLE.length }} style={{ transformOrigin: "left" }} />
          </div>
          <AnimatePresence mode="wait">
            {done ? (
              <motion.div key="done" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} className="mt-6 text-center">
                <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Sample score</p>
                <motion.p initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mt-2 text-6xl font-bold">{score} / {SAMPLE.length}</motion.p>
                <p className="mt-3 text-slate-600">Real papers are longer, timed, and marked instantly after login.</p>
                <Button label="Go to Student Dashboard" href="/dashboard" variant="primary" size="lg" className="mt-6 min-h-[52px] rounded-full px-7" />
              </motion.div>
            ) : (
              <motion.div key={i} initial={{ opacity: 0, x: 28 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -28 }} className="mt-6">
                <p className="font-mono text-sm text-slate-500">Sample question {i + 1} of {SAMPLE.length}</p>
                <h2 className="mt-2 text-xl font-bold leading-snug">{cur.q}</h2>
                <div className="mt-5 grid gap-3">
                  {cur.options.map((o, idx) => {
                    const state = picked === null ? "" : idx === cur.answer ? "border-emerald-500 bg-emerald-50" : idx === picked ? "border-red-400 bg-red-50" : "opacity-60";
                    return (
                      <motion.button key={o} whileTap={TAP_FEEDBACK} disabled={picked !== null}
                        onClick={() => { setPicked(idx); if (idx === cur.answer) setScore((s) => s + 1); }}
                        className={`min-h-[52px] rounded-2xl border border-slate-200 bg-white px-5 text-left font-semibold ${state}`}>
                        {String.fromCharCode(65 + idx)}. {o}
                      </motion.button>
                    );
                  })}
                </div>
                {picked !== null && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-5">
                    <p className="rounded-2xl bg-slate-950 px-5 py-4 font-mono text-[15px] text-amber-300">{cur.why}</p>
                    <Button label={i + 1 === SAMPLE.length ? "See sample score" : "Next question"} variant="primary" size="lg"
                      onClick={() => { setI(i + 1); setPicked(null); }} className="mt-4 min-h-[52px] w-full rounded-full px-7 sm:w-auto" />
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </Card>
        <p className="mt-6 text-[15px] text-slate-500">New here? <Link className="font-semibold text-[#0071E3] hover:underline" href="/courses">See courses and the Physics Lab</Link>, or ask Abir Sir on WhatsApp first.</p>
      </main>
      <footer className="border-t border-slate-200 bg-white px-5 py-6 text-center sm:px-8"><Copyright className="text-sm text-slate-500" /></footer>
    </div>
  );
}
