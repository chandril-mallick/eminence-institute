"use client";
import { useEffect, useRef, useState } from "react";
import { courses, type Course } from "@/lib/data";
import { Card } from "@astryxdesign/core/Card";
import { Badge } from "@astryxdesign/core/Badge";

/* Courses: filter pills + side-scrolling rail, same on mobile and web.
   Swipe on touch, drag / arrow buttons / shift-wheel on desktop.
   The rail scrolls inside its own box — the page never scrolls sideways. */

const FILTERS = ["All", "VII–VIII", "IX–X", "XI–XII", "JEE Main", "NEET"] as const;
type Filter = (typeof FILTERS)[number];

const BOARD = "board-preparation";
function matches(filter: Filter, c: Course): boolean {
  switch (filter) {
    case "All": return true;
    case "VII–VIII": return c.id === "vii-viii-science" || c.id === BOARD;
    case "IX–X": return c.id === "ix-physics-chemistry" || c.id === "x-physics-chemistry" || c.id === BOARD;
    case "XI–XII":
      return ["xi-physics", "xii-physics", "xi-chemistry", "xii-chemistry", "jee-main-physics", "neet-physics", BOARD].includes(c.id);
    case "JEE Main": return c.category === "JEE";
    case "NEET": return c.category === "NEET";
  }
}

const WA = `https://wa.me/${process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "918240215962"}`;

export default function CourseRail() {
  const [filter, setFilter] = useState<Filter>("All");
  const railRef = useRef<HTMLUListElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const shown = courses.filter((c) => matches(filter, c));

  const updateArrows = () => {
    const el = railRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };

  useEffect(() => {
    railRef.current?.scrollTo({ left: 0, behavior: "smooth" });
    const t = setTimeout(updateArrows, 60);
    window.addEventListener("resize", updateArrows);
    return () => { clearTimeout(t); window.removeEventListener("resize", updateArrows); };
  }, [filter]);

  const nudge = (dir: 1 | -1) => {
    const el = railRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.min(el.clientWidth * 0.85, 380), behavior: "smooth" });
  };

  return (
    <div className="min-w-0 max-w-full">
      {/* Filters — side-scrollable pill row on mobile, fits on web */}
      <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto overscroll-x-contain px-5 pb-2 pt-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
           role="tablist" aria-label="Filter courses by class">
        {FILTERS.map((f) => {
          const count = courses.filter((c) => matches(f, c)).length;
          const active = filter === f;
          return (
            <button key={f} role="tab" aria-selected={active} onClick={() => setFilter(f)}
              className={`min-h-[44px] shrink-0 snap-start rounded-full px-4 text-[15px] font-semibold transition-colors ${
                active ? "bg-[#0071E3] text-white" : "bg-white text-[#111111] ring-1 ring-[#D2D2D7] hover:ring-[#0071E3]"}`}>
              {f} <span className={active ? "text-white/80" : "text-[#6E6E73]"}>({count})</span>
            </button>
          );
        })}
      </div>

      {/* Side-scroll rail */}
      <div className="relative mt-4 min-w-0 max-w-full">
        <ul ref={railRef} onScroll={updateArrows}
            aria-label={`${filter} courses, scroll sideways for more`}
            className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain scroll-px-5 px-5 pb-3 pt-1 [scrollbar-width:none] [-webkit-overflow-scrolling:touch] sm:mx-0 sm:gap-5 sm:scroll-px-0 sm:px-0 lg:cursor-grab lg:active:cursor-grabbing"
            onPointerDown={(e) => {
              if (e.pointerType !== "mouse") return;
              const el = railRef.current; if (!el) return;
              drag.current = { x: e.clientX, left: el.scrollLeft, moved: false };
            }}
            onPointerMove={(e) => {
              const el = railRef.current, d = drag.current;
              if (!el || !d) return;
              const dx = e.clientX - d.x;
              if (Math.abs(dx) > 4) d.moved = true;
              el.scrollLeft = d.left - dx;
            }}
            onPointerUp={() => { setTimeout(() => { drag.current = null; }, 0); }}
            onPointerLeave={() => { drag.current = null; }}
            onClickCapture={(e) => { if (drag.current?.moved) { e.preventDefault(); e.stopPropagation(); } }}>
          {shown.map((c) => (
            <li key={c.id} className="w-[min(84vw,330px)] shrink-0 snap-start sm:w-[340px] lg:w-[360px]">
              <Card className="flex h-full select-none flex-col rounded-3xl p-6 sm:p-7">
                <Badge label={c.klass} variant="blue" />
                <h3 className="mt-2 text-[22px] font-bold leading-snug tracking-tight text-[#111111]">{c.title}</h3>
                <p className="mt-3 flex-1 leading-relaxed text-[#6E6E73]">{c.description}</p>
                <p className="mt-6 border-t border-[#F5F5F7] pt-5">
                  <span className="text-2xl font-bold tracking-tight text-[#111111]">₹{c.fee.toLocaleString("en-IN")}</span>
                  <span className="text-[#6E6E73]"> /month · + ₹500 one-time admission</span>
                </p>
                <a href={`${WA}?text=${encodeURIComponent(`Hello Abir Sir, please share details for ${c.title}.`)}`}
                   target="_blank" rel="noreferrer" draggable={false}
                   className="mt-4 inline-flex min-h-[48px] items-center font-semibold text-[#0071E3] hover:underline">
                  Enquire on WhatsApp <span aria-hidden="true">&nbsp;→</span>
                </a>
              </Card>
            </li>
          ))}
        </ul>

        {/* Arrows — visible on web and mobile when more cards are off-screen */}
        {canPrev && (
          <button aria-label="Scroll courses back" onClick={() => nudge(-1)}
            className="absolute -left-1 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white text-xl font-bold text-[#111111] shadow-lg ring-1 ring-[#D2D2D7] sm:-left-4">‹</button>
        )}
        {canNext && (
          <button aria-label="Scroll courses forward" onClick={() => nudge(1)}
            className="absolute -right-1 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white text-xl font-bold text-[#111111] shadow-lg ring-1 ring-[#D2D2D7] sm:-right-4">›</button>
        )}
      </div>
      <p className="mt-1 text-sm text-[#6E6E73]" aria-live="polite">
        {shown.length} course{shown.length === 1 ? "" : "s"} · swipe or scroll sideways →
      </p>
    </div>
  );
}
