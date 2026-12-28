"use client";
import Link from "next/link";
import { useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "motion/react";
import { TAP_FEEDBACK } from "@/lib/physics-ui";

const Loading = () => <div className="flex h-36 items-center justify-center rounded-2xl bg-slate-950 text-sm text-sky-200">Loading simulation…</div>;
const ProjectileLab = dynamic(() => import("./PhysicsLabs").then((m) => m.ProjectileLab), { ssr: false, loading: Loading });
const OpticsLab = dynamic(() => import("./PhysicsLabs").then((m) => m.OpticsLab), { ssr: false, loading: Loading });
const CircuitsLab = dynamic(() => import("./PhysicsLabs").then((m) => m.CircuitsLab), { ssr: false, loading: Loading });

const CHAPTERS = [
  { name: "Projectile Motion", formula: "R = u² sin(2θ) / g", Lab: ProjectileLab },
  { name: "Optics — Convex Lens", formula: "1/v − 1/u = 1/f", Lab: OpticsLab },
  { name: "Electric Circuits", formula: "I = V / R_eq · P = VI", Lab: CircuitsLab },
];

/** Dashboard chapter practice: GPU-only scaleX mastery bar (tests attempted
 *  ratio, labelled honestly) + expandable cards that lazy-load a simulation
 *  only when opened. */
export default function PracticeSection({ attempted, live }: { attempted: number; live: number }) {
  const [open, setOpen] = useState<string | null>(null);
  const ratio = live ? Math.min(1, attempted / live) : 0;
  return (
    <section className="mt-10" aria-label="Chapter practice">
      <h2 className="font-display text-xl font-extrabold">Chapter practice</h2>
      <p className="mt-1 text-sm text-muted">Tests attempted: {attempted} of {live} live. Open a chapter to practise with the simulation.</p>
      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-100">
        <motion.div className="h-full origin-left rounded-full bg-[#0071E3]" initial={{ scaleX: 0 }}
          animate={{ scaleX: ratio }} style={{ transformOrigin: "left" }} />
      </div>
      <div className="mt-5 grid gap-4">
        {CHAPTERS.map(({ name, formula, Lab }) => (
          <div key={name} className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-border">
            <motion.button whileTap={TAP_FEEDBACK} onClick={() => setOpen(open === name ? null : name)}
              aria-expanded={open === name} className="flex min-h-[48px] w-full items-center justify-between gap-3 text-left">
              <span><span className="block font-bold">{name}</span>
                <span className="block font-mono text-[13px] text-muted">{formula}</span></span>
              <span aria-hidden="true" className="text-xl font-bold text-cobalt">{open === name ? "−" : "+"}</span>
            </motion.button>
            <AnimatePresence initial={false}>
              {open === name && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="mt-4">
                  <Lab />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
      <Link href="/courses" className="mt-4 inline-flex min-h-[48px] items-center font-semibold text-cobalt hover:underline">All five Physics Lab chapters →</Link>
    </section>
  );
}
