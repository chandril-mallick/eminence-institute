"use client";
import { Button } from "@astryxdesign/core/Button";
import dynamic from "next/dynamic";
import Link from "next/link";
const AllLabs = dynamic(() => import("@/components/physics/PhysicsLabs").then((m) => m.AllLabs), { loading: () => <div className="grid gap-5 lg:grid-cols-2"><LabSkeleton label="Loading Physics Lab…" tall /><LabSkeleton label="Loading Physics Lab…" tall /></div> });
import { LabSkeleton } from "@/components/Skeletons";
import CourseRail from "@/components/CourseRail";
import Copyright from "@/components/Copyright";

export default function CoursesClient() {
  return (
    <div className="min-h-screen bg-amber-50/40 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3 sm:px-8">
          <Link href="/" className="inline-flex min-h-[44px] items-center gap-3 font-bold">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/eminence-logo-black-v2.svg" alt="The Eminence Institute" width={640} height={153} loading="eager" fetchPriority="high" decoding="async" className="h-11 w-auto max-w-[72vw] shrink-0 object-contain sm:h-12" />
          </Link>
          <Button label="Join Eminence" href="/#enquiry" variant="primary" size="lg" className="hidden min-h-[44px] rounded-full px-5 lg:inline-flex" />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-16">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#0071E3]">Courses · Physics Lab</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">Pick your class. Play with the Physics.</h1>
        <p className="mt-4 max-w-2xl text-lg text-slate-600">Fees are the existing institute fees, plus a one-time ₹500 admission fee. Below the courses, five touch labs: drag, slide, and see the numbers move.</p>

        <div className="mt-8"><CourseRail /></div>

        <section aria-label="Interactive physics labs" className="mt-14">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Physics Lab — touch it, don&apos;t just read it.</h2>
          <p className="mt-3 max-w-2xl text-lg text-slate-600">Five priority chapters for Classes IX–XII, JEE Main and NEET. Built for budget Android phones: compact cards, normal scrolling, simulations pause off-screen.</p>
          <div className="mt-8"><AllLabs /></div>
        </section>
      </main>
      <footer className="border-t border-slate-200 bg-white px-5 py-6 text-center sm:px-8"><Copyright className="text-sm text-slate-500" /></footer>
    </div>
  );
}
