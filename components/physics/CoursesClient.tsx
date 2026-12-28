"use client";
import { useState } from "react";
import { motion } from "motion/react";
import { courses } from "@/lib/data";
import { Card } from "@astryxdesign/core/Card";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { AllLabs } from "@/components/physics/PhysicsLabs";
import { TAP_FEEDBACK } from "@/lib/physics-ui";

const TABS = ["VII–VIII", "IX–X", "XI–XII", "JEE Main", "NEET"] as const;
function matches(tab: string, c: (typeof courses)[number]) {
  const hay = `${c.klass} ${c.title} ${c.tags.join(" ")} ${c.category}`;
  if (tab === "VII–VIII") return /VII|VIII/.test(hay);
  if (tab === "IX–X") return /\bIX\b|\bX\b/.test(hay) && !/XI|XII/.test(c.klass);
  if (tab === "XI–XII") return /XI|XII/.test(hay);
  if (tab === "JEE Main") return /JEE/.test(hay);
  return /NEET/.test(hay);
}
export default function CoursesClient() {
  const [tab, setTab] = useState<(typeof TABS)[number]>("XI–XII");
  const shown = courses.filter((c) => matches(tab, c));
  return (
    <div className="min-h-screen bg-amber-50/40 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3 sm:px-8">
          <a href="/" className="inline-flex min-h-[44px] items-center gap-3 font-bold">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/eminence-logo.png" alt="" width={176} height={160} className="h-10 w-10 object-contain" />
            Eminence Institute
          </a>
          <Button label="Join Eminence" href="/#enquiry" variant="primary" size="lg" className="min-h-[44px] rounded-full px-5" />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-16">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#0071E3]">Courses · Physics Lab</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">Pick your class. Play with the Physics.</h1>
        <p className="mt-4 max-w-2xl text-lg text-slate-600">Fees are the existing institute fees, plus a one-time ₹500 admission fee. Below the courses, five touch labs: drag, slide, and see the numbers move.</p>

        <div className="mt-8 flex gap-2 overflow-x-auto pb-2" role="tablist" aria-label="Course level">
          {TABS.map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
              className={`relative min-h-[44px] shrink-0 rounded-full px-5 font-semibold ${tab === t ? "text-white" : "bg-white text-slate-700 ring-1 ring-slate-200"}`}>
              {tab === t && <motion.span layoutId="course-tab" className="absolute inset-0 rounded-full bg-[#0071E3]" />}
              <span className="relative">{t}</span>
            </button>
          ))}
        </div>

        {shown.length === 0 ? (
          <p className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 text-slate-600">Ask Abir Sir on WhatsApp for this level — batch details are confirmed personally.</p>
        ) : (
          <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((c) => (
              <motion.li key={c.id} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} whileTap={TAP_FEEDBACK}>
                <Card className="flex h-full flex-col rounded-3xl p-6">
                  <Badge label={c.klass} variant="blue" />
                  <h2 className="mt-2 text-[22px] font-bold leading-snug tracking-tight">{c.title}</h2>
                  <p className="mt-3 flex-1 leading-relaxed text-slate-600">{c.description}</p>
                  <p className="mt-6 border-t border-slate-100 pt-5">
                    <span className="text-2xl font-bold">₹{c.fee.toLocaleString("en-IN")}</span>
                    <span className="text-slate-500"> /month · + ₹500 one-time admission</span>
                  </p>
                  <a href={`https://wa.me/918240215962?text=${encodeURIComponent(`Hello Abir Sir, please share details for ${c.title}.`)}`}
                    target="_blank" rel="noreferrer" className="mt-4 inline-flex min-h-[48px] items-center font-semibold text-[#0071E3] hover:underline">
                    Enquire on WhatsApp →
                  </a>
                </Card>
              </motion.li>
            ))}
          </ul>
        )}

        <section aria-label="Interactive physics labs" className="mt-14">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Physics Lab — touch it, don&apos;t just read it.</h2>
          <p className="mt-3 max-w-2xl text-lg text-slate-600">Five priority chapters for Classes IX–XII, JEE Main and NEET. Built for budget Android phones: compact cards, normal scrolling, simulations pause off-screen.</p>
          <div className="mt-8"><AllLabs /></div>
        </section>
      </main>
    </div>
  );
}
