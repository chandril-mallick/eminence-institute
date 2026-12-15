"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { courses, filters, faqs, gallery, type Course } from "@/lib/data";

const AtomCanvas = dynamic(() => import("./AtomCanvas"), {
  ssr: false,
  loading: () => (
    <div className="grid h-[280px] place-items-center text-8xl text-cyanx min-[420px]:h-[340px] sm:h-[440px] lg:h-[520px]" aria-hidden="true">
      ∑
    </div>
  ),
});

const NAV = [
  ["Home", "#home"],
  ["About", "#about"],
  ["Courses", "#courses"],
  ["Results", "#results"],
  ["Gallery", "#gallery"],
  ["Reviews", "#reviews"],
  ["Contact", "#contact"],
] as const;

function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <a href="#home" className="flex items-center gap-3" aria-label="TD Physics Classes home">
      <span className="relative grid h-10 w-10 shrink-0 sm:h-11 sm:w-11 place-items-center rounded-xl bg-navy text-2xl font-extrabold text-cyanx ring-1 ring-cyanx/40">
        ∑
        <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-amberx" aria-hidden="true" />
      </span>
      <span className="leading-tight">
        <span className={`block truncate font-display text-base font-extrabold tracking-tight min-[380px]:text-lg ${dark ? "text-navy" : "text-white"}`}>
          TD Physics Classes
        </span>
        <span className={`hidden text-[11px] font-semibold uppercase tracking-[0.18em] min-[420px]:block ${dark ? "text-muted" : "text-cyansoft"}`}>
          Tanmoy Sir · JEE · NEET · Boards
        </span>
      </span>
    </a>
  );
}

function GoogleG({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" aria-label="Google" role="img">
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/>
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/>
    </svg>
  );
}

const onboardingScreens = [
  {
    kicker: "Welcome to TD Physics Classes",
    title: "Physics is everywhere.",
    text: "Discover the science behind everything around you.",
    formula: "E = mc²",
  },
  {
    kicker: "Discover Your Learning Journey",
    title: "Build concepts. Develop confidence.",
    text: "Structured Physics education for school boards, JEE and NEET.",
    formula: "F = ma",
  },
  {
    kicker: "Start Learning",
    title: "Your Physics journey starts here.",
    text: "Explore courses, meet your teacher and find the right programme.",
    formula: "KE = ½mv²",
  },
];

function Onboarding({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0);
  const s = onboardingScreens[step];
  const last = step === onboardingScreens.length - 1;
  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-navy px-5 text-white" role="dialog" aria-modal="true" aria-label="Welcome to TD Physics Classes">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {["V = IR", "p = mv", "∇ × E = −∂B/∂t", "F = G(m₁m₂)/r²"].map((f, i) => (
          <span
            key={f}
            className="floaty absolute font-display text-lg font-bold text-cyanx/25"
            style={{ left: `${8 + i * 24}%`, top: `${12 + (i % 2) * 68}%`, animationDelay: `${i * 0.7}s` }}
          >
            {f}
          </span>
        ))}
      </div>
      <div key={step} className="fade-up relative w-full max-w-xl text-center">
        <div className="mx-auto mb-6 grid h-20 w-20 place-items-center rounded-3xl bg-navy2 text-5xl font-extrabold text-cyanx ring-1 ring-cyanx/40">
          ∑
        </div>
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-amberx">{s.kicker}</p>
        <h1 className="mt-4 font-display text-4xl font-extrabold leading-tight sm:text-5xl">{s.title}</h1>
        <p className="mx-auto mt-4 max-w-md text-base text-cyansoft">{s.text}</p>
        <p className="mt-6 font-display text-2xl font-bold text-cyanx">{s.formula}</p>
        <div className="mt-8 flex items-center justify-center gap-2" aria-label={`Step ${step + 1} of 3`}>
          {onboardingScreens.map((_, i) => (
            <span key={i} className={`h-2 rounded-full transition-all ${i === step ? "w-8 bg-amberx" : "w-2 bg-white/30"}`} />
          ))}
        </div>
        <div className="mt-8 flex items-center justify-center gap-3">
          <button onClick={onDone} className="min-h-[48px] rounded-full px-5 font-semibold text-cyansoft ring-1 ring-white/25 transition hover:bg-white/10">
            Skip
          </button>
          <button
            onClick={() => (last ? onDone() : setStep(step + 1))}
            className="min-h-[48px] rounded-full bg-amberx px-7 font-display font-extrabold text-navy transition hover:brightness-110"
          >
            {last ? "Enter Website →" : "Continue →"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Site() {
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [filter, setFilter] = useState<(typeof filters)[number]>("All Courses");
  const [selected, setSelected] = useState<Course | null>(null);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [galleryFilter, setGalleryFilter] = useState("All");
  const [faqQuery, setFaqQuery] = useState("");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [whatsappOpen, setWhatsappOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [enrollCourse, setEnrollCourse] = useState<Course | null>(null);
  const [activeSection, setActiveSection] = useState("home");

  useEffect(() => {
    const ids = ["home", "courses", "enroll", "gallery", "contact"];
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActiveSection(e.target.id)),
      { rootMargin: "-35% 0px -55% 0px" }
    );
    ids.forEach((id) => { const el = document.getElementById(id); if (el) observer.observe(el); });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    try {
      if (!localStorage.getItem("td-physics-onboarded")) setShowOnboarding(true);
    } catch {
      setShowOnboarding(true);
    }
  }, []);

  const finishOnboarding = () => {
    try {
      localStorage.setItem("td-physics-onboarded", "1");
    } catch {}
    setShowOnboarding(false);
  };

  const visibleCourses = useMemo(
    () => (filter === "All Courses" ? courses : courses.filter((c) => c.tags.includes(filter))),
    [filter]
  );
  const visibleGallery = gallery.filter((g) => galleryFilter === "All" || g.category === galleryFilter);
  const visibleFaqs = faqs.filter(
    (f) => f.q.toLowerCase().includes(faqQuery.toLowerCase()) || f.a.toLowerCase().includes(faqQuery.toLowerCase())
  );

  const whatsappMessage = `Hello Tanmoy Sir, I am interested in joining TD Physics Classes${
    enrollCourse ? ` for ${enrollCourse.title}` : ""
  }. Please share course details and batch information.`;

  return (
    <div className="min-h-screen">
      {showOnboarding && <Onboarding onDone={finishOnboarding} />}

      {/* NAV */}
      <header className="sticky top-0 z-50 bg-navy/95 shadow-lg shadow-navy/20 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 sm:py-3">
          <Logo />
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
            {NAV.map(([label, href]) => (
              <a key={href} href={href} className="rounded-full px-3.5 py-2 text-sm font-semibold text-cyansoft transition hover:bg-white/10 hover:text-white">
                {label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <a href="#enroll" className="hidden min-h-[44px] items-center rounded-full bg-amberx px-5 font-display text-sm font-extrabold text-navy transition hover:brightness-110 sm:inline-flex">
              Enquire Now
            </a>
            <button
              className="grid h-11 w-11 place-items-center rounded-full text-white ring-1 ring-white/25 lg:hidden"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(!menuOpen)}
            >
              {menuOpen ? "✕" : "☰"}
            </button>
          </div>
        </div>
        {menuOpen && (
          <nav className="border-t border-white/10 px-4 pb-4 lg:hidden" aria-label="Mobile">
            {NAV.map(([label, href]) => (
              <a key={href} href={href} onClick={() => setMenuOpen(false)} className="block rounded-xl px-3 py-3 font-semibold text-cyansoft hover:bg-white/10 hover:text-white">
                {label}
              </a>
            ))}
            <a href="#enroll" onClick={() => setMenuOpen(false)} className="mt-2 block rounded-full bg-amberx px-5 py-3 text-center font-display font-extrabold text-navy">
              Enquire Now
            </a>
          </nav>
        )}
      </header>

      {/* HERO */}
      <section id="home" className="relative overflow-hidden bg-navy text-white">
        <div className="glow-orb -left-24 top-10 h-80 w-80 bg-cyanx/40" aria-hidden="true" />
        <div className="glow-orb -right-20 bottom-0 h-96 w-96 bg-amberx/25" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          {["E = mc²", "F = ma", "V = IR", "p = mv", "KE = ½mv²"].map((f, i) => (
            <span
              key={f}
              className="floaty absolute hidden font-display font-bold text-cyanx/20 md:block"
              style={{ left: `${4 + i * 20}%`, top: `${10 + (i % 3) * 30}%`, animationDelay: `${i * 0.6}s` }}
            >
              {f}
            </span>
          ))}
        </div>
        <div className="relative mx-auto grid max-w-7xl items-center gap-6 px-4 pb-12 pt-9 sm:gap-8 sm:px-6 sm:pb-16 sm:pt-12 lg:grid-cols-2 lg:pb-24 lg:pt-16">
          <div className="fade-up relative z-10">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-cyansoft ring-1 ring-cyanx/30">
              Learn · Explore · Excel
            </p>
            <h1 className="text-balance mt-5 font-display text-[clamp(2.35rem,11vw,4.5rem)] font-extrabold leading-[1.02] tracking-tight">
              Understand Physics.
              <span className="relative block text-cyanx">Master Your Future.<svg className="absolute -bottom-2 left-0 w-56 text-amberx" viewBox="0 0 220 12" fill="none" aria-hidden="true"><path d="M3 9C60 3 160 3 217 8" stroke="currentColor" strokeWidth="5" strokeLinecap="round"/></svg></span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-cyansoft sm:text-lg">
              Build strong concepts, solve challenging problems and prepare confidently for board
              examinations, JEE and NEET with Tanmoy Sir.
            </p>
            <div className="mt-7 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:flex sm:flex-wrap">
              <a href="#courses" className="inline-flex min-h-[52px] items-center justify-center rounded-full bg-amberx px-6 text-center font-display font-extrabold text-navy transition hover:brightness-110 sm:px-7">
                Explore Courses
              </a>
              <a href="#enroll" className="inline-flex min-h-[52px] items-center justify-center rounded-full px-6 text-center font-display font-extrabold text-white ring-2 ring-cyanx transition hover:bg-cyanx/15 sm:px-7">
                Enquire Now
              </a>
            </div>
            <a href="#reviews" className="mt-7 flex w-fit max-w-full items-center gap-3 rounded-full bg-white py-2 pl-3 pr-4 text-navy shadow-lg">
              <GoogleG className="h-6 w-6 shrink-0" />
              <span className="text-sm font-extrabold">4.9 <span className="text-amberx">★★★★★</span></span>
              <span className="truncate text-xs font-semibold text-muted">274 Google reviews</span>
            </a>
            <p className="mt-4 text-sm font-semibold text-cyansoft">Classes IX–XII · 10+ years · Online classes · JEE · NEET · Boards</p>
          </div>
          <div className="pointer-events-none absolute inset-0 lg:pointer-events-auto lg:relative" aria-hidden="false">
            <AtomCanvas className="hero-atom-bg absolute inset-0 h-full w-full lg:relative lg:h-[520px]" />
            <p className="hidden text-center text-xs font-semibold uppercase tracking-[0.2em] text-cyanx/70 lg:block">
              Interactive atom — move your cursor
            </p>
            <figure className="relative mt-6 hidden overflow-hidden rounded-[2rem] ring-1 ring-white/15 shadow-2xl lg:block">
              <span className="absolute left-3 top-3 z-10 rounded-2xl bg-white/95 px-3 py-1.5 text-xs font-extrabold text-navy shadow-lg sm:left-4 sm:top-4 sm:px-4 sm:py-2 sm:text-sm">★ 4.9 <span className="font-semibold text-muted">· 274 reviews</span></span>
              <span className="absolute bottom-14 right-3 z-10 rounded-2xl bg-navy/90 px-3 py-1.5 text-xs font-extrabold text-white shadow-lg ring-1 ring-cyanx/40 sm:right-4 sm:px-4 sm:py-2 sm:text-sm">JEE · NEET · Boards</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/hero-physics-classroom.jpg" alt="Illustrative physics classroom with teacher explaining projectile motion and circuits" className="aspect-[16/10] w-full object-cover" loading="eager" />
              <figcaption className="bg-white/5 px-5 py-3 text-xs font-semibold text-cyansoft">Concept-first classroom learning · Illustrative image</figcaption>
            </figure>
          </div>
        </div>
      </section>

      <div className="overflow-hidden bg-amberx py-3" aria-hidden="true"><div className="ticker-track flex w-max gap-10 whitespace-nowrap font-display text-sm font-extrabold uppercase tracking-widest text-navy">{Array(2).fill(["Physics IX–XII","JEE Main + Advanced","NEET","KVPY","IIT Foundation","CBSE · ISC · WB","Online Classes","Dum Dum · Barasat · Belghoria"]).flat().map((t,i)=>(<span key={i}>∑ {t}</span>))}</div></div>
      {/* HIGHLIGHTS */}
      <section aria-label="Highlights" className="border-b border-slate-200 bg-white">
        <div className="no-scrollbar mx-auto flex max-w-7xl gap-8 overflow-x-auto px-4 py-5 sm:px-6 lg:justify-between">
          {[["∑","Foundation to Advanced"],["✎","Board Preparation"],["⚛","JEE Preparation"],["✚","NEET Preparation"],["◎","Concept-Based"],["♡","Personal Guidance"]].map(([icon,label])=>(
            <span key={label} className="flex shrink-0 items-center gap-2 text-sm font-bold text-ink"><span className="text-lg text-cyanx" aria-hidden="true">{icon}</span>{label}</span>
          ))}
        </div>
      </section>

      {/* ABOUT + TEACHER */}
      <section id="about" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <figure className="overflow-hidden rounded-3xl shadow-xl shadow-navy/10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/students-problem-solving.jpg" alt="Illustrative image of students solving physics numerical problems and asking doubts" className="h-full w-full object-cover" loading="lazy" />
            <figcaption className="bg-white px-5 py-3 text-xs font-semibold text-muted">
              Illustrative learning image. Real institute photographs are shown in the gallery below.
            </figcaption>
          </figure>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-cyanx">About the Institute</p>
            <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight text-navy sm:text-4xl">
              Physics is not about memorising formulas. It is about understanding how the world works.
            </h2>
            <p className="mt-5 leading-relaxed text-muted">
              TD Physics Classes is a coaching centre for Physics for NEET, JEE and Boards, led by
              Tanmoy Sir. Students from Class IX foundation to Class XII competitive preparation
              learn through concepts first, then derivations, then disciplined problem-solving. With 10+ years of teaching and association with medical & engineering coaching of national reputation, Tanmoy Sir also covers KVPY and IIT Foundation, for CBSE, ISC and WB boards. Online classes are available.
            </p>
            <ul className="mt-6 space-y-3 font-semibold text-ink">
              {["Concept-first teaching philosophy", "Structured batches for Boards, JEE & NEET", "Doubt-solving and personal academic guidance", "Revision and examination-focused practice"].map((t) => (
                <li key={t} className="flex gap-3">
                  <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-cyanx/15 text-sm text-cyanx">✓</span>
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-16 grid overflow-hidden rounded-3xl bg-navy text-white shadow-xl lg:grid-cols-[1fr_1.4fr]">
          <figure className="relative min-h-[320px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/classroom-celebration.jpg" alt="Tanmoy Sir with a student at a TD Physics Classes classroom celebration, from the institute Google profile" className="absolute inset-0 h-full w-full object-cover object-top" loading="lazy" />
          </figure>
          <div className="p-8 sm:p-12">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-amberx">Meet Your Teacher</p>
            <h3 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">Tanmoy Sir</h3>
            <p className="mt-1 font-semibold text-cyansoft">Physics Educator — TD Physics Classes</p>
            <p className="mt-5 leading-relaxed text-cyansoft">
              Tanmoy Sir teaches Physics for Classes IX–XII with a simple promise: understand the
              concept, and the formula takes care of itself. His classroom focuses on clarity,
              numerical practice and exam temperament for Boards, JEE and NEET.
            </p>
            <dl className="mt-7 grid gap-4 text-sm sm:grid-cols-2">
              {[
                ["Experience", "10+ years teaching Physics"],
                ["Associated with", "Medical & engineering coaching of national reputation"],
                ["Expertise", "NEET · JEE Main + Advanced · KVPY · Boards IX–XII"],
                ["Philosophy", "Understand first. Memorise never."],
              ].map(([k, v]) => (
                <div key={k} className="border-t border-white/10 py-3">
                  <dt className="text-xs font-bold uppercase tracking-wider text-cyanx">{k}</dt>
                  <dd className="mt-1 font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
            <a href="#enroll" className="mt-8 inline-flex min-h-[50px] items-center rounded-full bg-amberx px-7 font-display font-extrabold text-navy transition hover:brightness-110">
              Learn with Tanmoy Sir
            </a>
          </div>
        </div>
      </section>

      {/* COURSES */}
      <section id="courses" className="bg-white py-20 lg:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <p className="eyebrow mx-auto flex w-fit bg-cyanx/10 text-cyanx">Courses & Programmes</p>
          <h2 className="mt-3 text-center font-display text-3xl font-extrabold text-navy sm:text-4xl">
            One subject. Every goal.
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-center text-muted">
            Eight focused Physics tracks — Foundation, Class XI–XII, JEE, NEET and Board preparation.
            Fees and batch timings are shared on enquiry.
          </p>
          <div className="no-scrollbar snap-rail -mx-4 mt-9 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0" role="tablist" aria-label="Course filters">
            {filters.map((f) => (
              <button
                key={f}
                role="tab"
                aria-selected={filter === f}
                onClick={() => setFilter(f)}
                className={`min-h-[44px] shrink-0 rounded-full px-5 text-sm font-bold transition ${
                  filter === f ? "bg-navy text-white" : "bg-mist text-ink ring-1 ring-slate-200 hover:ring-cyanx"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
          <div className="rail tilt-scene -mx-4 mt-10 px-4 sm:-mx-6 sm:px-6">
            {visibleCourses.map((c) => (
              <article key={c.id} className="fade-up tilt-card clean-card flex w-[82vw] max-w-[340px] flex-col p-5 sm:w-[360px]">
                <div className="flex items-center justify-between">
                  <span className="rounded-full px-3 py-1 text-xs font-extrabold text-navy" style={{ background: c.accent }}>
                    {c.category}
                  </span>
                  <span className="text-xs font-bold uppercase tracking-wider text-muted">{c.klass}</span>
                </div>
                <h3 className="mt-4 font-display text-xl font-extrabold leading-snug text-navy">{c.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{c.description}</p>
                <ul className="mt-4 space-y-1.5 text-sm font-semibold text-ink">
                  {c.outcomes.slice(0,2).map((o) => (
                    <li key={o}>✓ {o}</li>
                  ))}
                </ul>
                <p className="mt-4 text-xs font-semibold text-muted">Fee & batch timing on enquiry</p>
                <div className="mt-5 flex gap-2">
                  <button onClick={() => setSelected(c)} className="min-h-[46px] flex-1 rounded-full font-display text-sm font-extrabold text-navy ring-2 ring-navy transition hover:bg-navy hover:text-white">
                    View Details
                  </button>
                  <button
                    onClick={() => {
                      setEnrollCourse(c);
                      document.getElementById("enroll")?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="min-h-[46px] flex-1 rounded-full bg-amberx font-display text-sm font-extrabold text-navy transition hover:brightness-110"
                  >
                    Enrol Now
                  </button>
                </div>
              </article>
            ))}
          </div>
          {visibleCourses.length === 0 && <p className="mt-10 text-center font-semibold text-muted">No courses in this category yet.</p>}
        </div>
      </section>

      {/* METHODOLOGY + WHY */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24">
        <p className="eyebrow mx-auto flex w-fit bg-cyanx/10 text-cyanx">Teaching Methodology</p>
        <h2 className="mt-3 text-center font-display text-3xl font-extrabold text-navy sm:text-4xl">How Physics is taught here</h2>
        <ol className="rail tilt-scene -mx-4 mt-10 px-4 sm:-mx-6 sm:px-6">
          {[
            ["01", "Understand the Concept", "Real-world intuition before any formula."],
            ["02", "Formula & Derivation", "Derive it once, remember it forever."],
            ["03", "Solve Problems", "Graded numericals and MCQ practice."],
            ["04", "Revise & Evaluate", "Tests, error logs and revision cycles."],
          ].map(([n, t, d]) => (
            <li key={n} className="tilt-card relative w-[78vw] max-w-[300px] rounded-2xl bg-navy p-6 text-white sm:w-[300px]">
              <span className="font-display text-5xl font-extrabold text-cyanx/30">{n}</span>
              <h3 className="mt-3 font-display text-lg font-extrabold">{t}</h3>
              <p className="mt-2 text-sm text-cyansoft">{d}</p>
            </li>
          ))}
        </ol>

        <h3 className="mt-20 text-center font-display text-3xl font-extrabold text-navy">Why choose TD Physics?</h3>
        <div className="rail tilt-scene -mx-4 mt-8 px-4 sm:-mx-6 sm:px-6">
          {[
            ["◎", "Concept-Oriented Teaching", "Understanding over rote learning, always."],
            ["▦", "Structured Learning", "Chapter-wise plan for Boards, JEE & NEET."],
            ["✎", "Numerical Problem-Solving", "Daily practice builds speed and accuracy."],
            ["♡", "Personal Guidance", "Attention to every student's weak chapters."],
            ["?", "Doubt-Solving Support", "No doubt leaves the classroom unanswered."],
            ["↻", "Exam-Focused Revision", "PYQs, mock tests and revision sprints."],
            ["★", "4.9★ Student Trust", "274 Google reviews from students & parents."],
            ["∑", "Physics-Only Focus", "One subject, taught deeply by Tanmoy Sir."],
          ].map(([icon, t, d]) => (
            <div key={t} className="tilt-card clean-card w-[76vw] max-w-[290px] p-5 sm:w-[290px]">
              <div className="grid h-11 w-11 place-items-center rounded-2xl bg-cyanx/15 text-xl font-extrabold text-cyanx" aria-hidden="true">{icon}</div>
              <h4 className="mt-4 font-display font-extrabold text-navy">{t}</h4>
              <p className="mt-1.5 text-sm text-muted">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* VISUAL PHYSICS DIAGRAMS */}
      <section aria-label="Physics diagrams" className="overflow-hidden bg-mist py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <p className="eyebrow mx-auto flex w-fit bg-amberx/20 text-navy">See It · Draw It · Solve It</p>
          <h2 className="text-balance mt-3 text-center font-display text-3xl font-extrabold text-navy sm:text-4xl">Physics, visualised diagram by diagram</h2>
          <p className="mx-auto mt-4 max-w-2xl text-center text-muted">Board, JEE and NEET toppers draw first. Every chapter at TD Physics is taught with clean diagrams, derivations and numericals.</p>
        </div>
        <div className="no-scrollbar snap-rail mx-auto mt-10 flex max-w-7xl gap-4 overflow-x-auto px-4 pb-2 sm:px-6 lg:grid lg:grid-cols-4 lg:overflow-visible">
          {[
            ["/images/diagram-projectile.svg", "Projectile Motion", "Range, height & time of flight"],
            ["/images/diagram-circuit.svg", "Electric Circuit", "Ohm's law in real circuits"],
            ["/images/diagram-lens.svg", "Convex Lens", "Ray diagrams made simple"],
            ["/images/diagram-wave.svg", "Waves & SHM", "Amplitude, wavelength & frequency"],
          ].map(([src, title, text]) => (
            <figure key={src} className="card-lift w-[82vw] max-w-[340px] shrink-0 overflow-hidden rounded-[1.75rem] bg-navy shadow-lg sm:w-[46vw] lg:w-auto lg:max-w-none">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={`${title} physics diagram`} loading="lazy" className="aspect-[10/7] w-full object-cover" />
              <figcaption className="p-5"><span className="block font-display font-extrabold text-white">{title}</span><span className="mt-1 block text-sm text-cyansoft">{text}</span></figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* RESULTS */}
      <section id="results" className="bg-navy py-16 text-white lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <p className="text-center text-xs font-bold uppercase tracking-[0.25em] text-amberx">Results & Success Stories</p>
          <h2 className="mt-3 text-center font-display text-3xl font-extrabold sm:text-4xl">Student achievements</h2>
          <p className="mx-auto mt-4 max-w-2xl text-center text-cyansoft">
            Demonstration layout — real student results, photos and testimonials will be published
            here by the institute with student and parent consent. No ranks or scores are claimed on this demo.
          </p>
          <div className="rail tilt-scene -mx-4 mt-10 px-4 sm:-mx-6 sm:px-6">
            {[["Board Results","/images/mock-board.svg"],["JEE Achievements","/images/mock-jee.svg"],["NEET Achievements","/images/mock-neet.svg"],["KVPY & Foundation","/images/mock-olympiad.svg"],["Student Showcase","/images/mock-topper.svg"],["Doubt-Solving","/images/mock-doubt.svg"]].map(([cat,src]) => (
              <article key={cat} className="tilt-card w-[78vw] max-w-[320px] overflow-hidden rounded-2xl bg-white text-ink sm:w-[320px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={`${cat} mock showcase image`} loading="lazy" className="aspect-[3/2] w-full object-cover" />
                <div className="p-5">
                  <span className="rounded-full bg-amberx px-2.5 py-0.5 text-[11px] font-extrabold text-navy">DEMO · MOCK IMAGE</span>
                  <h3 className="mt-3 font-display text-lg font-extrabold text-navy">{cat}</h3>
                  <p className="mt-1 text-sm text-muted">Real student photo, name & achievement added with consent.</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* GALLERY */}
      <section id="gallery" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24">
        <p className="eyebrow mx-auto flex w-fit bg-cyanx/10 text-cyanx">Photo Gallery</p>
        <h2 className="mt-3 text-center font-display text-3xl font-extrabold text-navy sm:text-4xl">Inside the classroom</h2>
        <div className="no-scrollbar snap-rail -mx-4 mt-8 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0">
          {["All", "Classroom", "Students", "Lab", "Topics"].map((c) => (
            <button
              key={c}
              onClick={() => setGalleryFilter(c)}
              aria-pressed={galleryFilter === c}
              className={`min-h-[42px] shrink-0 rounded-full px-5 text-sm font-bold transition ${galleryFilter === c ? "bg-navy text-white" : "bg-white ring-1 ring-slate-200 hover:ring-cyanx"}`}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="mt-10 columns-2 gap-3 sm:gap-5 lg:columns-3">
          {visibleGallery.map((g) => {
            const idx = gallery.indexOf(g);
            return (
              <button key={g.src} onClick={() => setLightbox(idx)} className="card-lift group relative mb-3 block w-full break-inside-avoid overflow-hidden rounded-3xl text-left shadow-md ring-1 ring-slate-200/60 sm:mb-5 sm:rounded-[1.75rem]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={g.src} alt={g.label} loading="lazy" className="w-full object-cover transition duration-500 group-hover:scale-105" />
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy/95 via-navy/70 to-transparent px-3 pb-3 pt-10 text-xs font-bold leading-snug text-white sm:px-5 sm:pb-4 sm:pt-12 sm:text-sm">
                  {g.label} <span className="font-semibold text-cyansoft">· {g.category}</span>
                </span>
              </button>
            );
          })}
        </div>
        <p className="text-center text-sm text-muted">
          Real institute photos are labelled as such; other visuals are illustrative physics learning images and topic artwork, to be replaced with institute photographs when supplied.
        </p>
      </section>

      {/* REVIEWS */}
      <section id="reviews" className="overflow-hidden bg-white py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.25em] text-cyanx"><GoogleG className="h-5 w-5" /> Google Reviews</p>
              <h2 className="mt-3 font-display text-3xl font-extrabold text-navy sm:text-4xl">Trusted by students & parents</h2>
            </div>
            <div className="flex items-center gap-3">
              <GoogleG className="h-9 w-9" />
              <div><p className="font-display text-2xl font-extrabold leading-none text-navy">4.9 <span className="text-lg text-amberx">★★★★★</span></p><p className="mt-1 text-xs font-bold text-muted">274 Google reviews · verify on Maps</p></div>
            </div>
          </div>
          <p className="mt-3 max-w-2xl text-sm text-muted">Swipe through review previews. Cards below are demo-labelled placeholders — individual Google reviews are not copied or invented here; read the real 274 reviews on Google Maps.</p>
        </div>
        <div className="rail tilt-scene mx-auto mt-8 max-w-7xl px-4 sm:px-6">
          {["Concept clarity","Doubt-solving","JEE preparation","NEET preparation","Board preparation","Personal guidance"].map((theme,i) => (
            <article key={theme} className="tilt-card clean-card w-[80vw] max-w-[320px] p-5 sm:w-[320px]">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2"><GoogleG className="h-6 w-6" /><span className="text-sm font-extrabold text-navy">Google review</span></span>
                <span className="rounded-full bg-amberx/20 px-2 py-0.5 text-[10px] font-extrabold text-navy">DEMO PREVIEW</span>
              </div>
              <p className="mt-3 text-amberx" aria-label="5 star preview">★★★★★</p>
              <p className="mt-2 min-h-[72px] text-sm leading-relaxed text-muted">Verified student/parent review on {theme.toLowerCase()} will be shown here exactly as published on Google.</p>
              <p className="mt-4 border-t border-slate-100 pt-3 text-xs font-bold text-ink">Google reviewer {i+1} · Date shown on Google</p>
            </article>
          ))}
        </div>
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <a href="https://www.google.com/maps/search/?api=1&query=TD+Physics+Classes+Tanmoy+Sir+Dum+Dum+Kolkata" target="_blank" rel="noreferrer" className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-navy px-6 font-display text-sm font-extrabold text-white"><GoogleG className="h-5 w-5" /> Read all 274 reviews on Google</a>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:py-24">
        <p className="eyebrow mx-auto flex w-fit bg-cyanx/10 text-cyanx">FAQ</p>
        <h2 className="mt-3 text-center font-display text-3xl font-extrabold text-navy sm:text-4xl">Questions, answered</h2>
        <label className="mt-9 block">
          <span className="sr-only">Search FAQs</span>
          <input
            value={faqQuery}
            onChange={(e) => setFaqQuery(e.target.value)}
            placeholder="Search questions — JEE, NEET, fees, timings…"
            className="min-h-[52px] w-full rounded-full bg-white px-6 font-semibold ring-1 ring-slate-300 outline-none focus:ring-2 focus:ring-cyanx"
          />
        </label>
        <div className="mt-6 space-y-3">
          {visibleFaqs.map((f, i) => (
            <div key={f.q} className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
              <button
                className="flex min-h-[56px] w-full items-center justify-between gap-4 px-6 py-4 text-left font-display font-extrabold text-navy"
                aria-expanded={openFaq === i}
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
              >
                {f.q}
                <span aria-hidden="true">{openFaq === i ? "−" : "+"}</span>
              </button>
              {openFaq === i && <p className="px-6 pb-6 leading-relaxed text-muted">{f.a}</p>}
            </div>
          ))}
          {visibleFaqs.length === 0 && <p className="text-center font-semibold text-muted">No matching question. Please enquire directly.</p>}
        </div>
      </section>

      {/* ENROLL */}
      <section id="enroll" className="bg-navy py-16 text-white lg:py-24">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <p className="text-center text-xs font-bold uppercase tracking-[0.25em] text-amberx">Admission Enquiry</p>
          <h2 className="mt-3 text-center font-display text-3xl font-extrabold sm:text-4xl">Start your Physics journey</h2>
          <p className="mx-auto mt-4 max-w-xl text-center text-cyansoft">
            Five quick steps. This demo form prepares your enquiry on this device only — nothing is
            sent or stored online.
          </p>
          <div className="mt-10">
            <EnrollForm preselected={enrollCourse} />
          </div>
        </div>
      </section>

      {/* CONTACT */}
      <section id="contact" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24">
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-cyanx">Contact & Location</p>
            <h2 className="mt-3 font-display text-3xl font-extrabold text-navy sm:text-4xl">Visit TD Physics Classes</h2>
            <dl className="mt-6">
              {[
                ["Institute", "TD PHYSICS CLASSES — Tanmoy Sir, Physics for NEET, JEE & Boards"],
                ["Address", "136, 1A, J N Tewari Rd, Gora Bazar, Rajbari, Dum Dum, Kolkata 700028"],
                ["Phone / WhatsApp", "+91 76868 23387"],
                ["Other centres", "Barasat Pioneer Park · Barasat Champadali More · Belghoria"],
                ["Online classes", "Available — enquire on WhatsApp"],
                ["Hours", "Mon 3:00–9:00 PM · Tue 3:30–9:30 PM · Wed 11:00 AM–9:30 PM · Thu 5:00–9:00 PM · Fri 5:00–8:30 PM · Sat 4:30–9:30 PM · Sun 4:00–9:30 PM"],
              ].map(([k, v]) => (
                <div key={k} className="border-b border-slate-200 py-4">
                  <dt className="text-xs font-bold uppercase tracking-wider text-cyanx">{k}</dt>
                  <dd className="mt-1 font-semibold text-ink">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <iframe title="TD Physics Classes location map — Gora Bazar, Dum Dum, Kolkata 700028" src="https://www.google.com/maps?q=136%2C%201A%2C%20J%20N%20Tewari%20Rd%2C%20Gora%20Bazar%2C%20Rajbari%2C%20Dum%20Dum%2C%20Kolkata%20700028&output=embed" className="h-[360px] w-full border-0 sm:h-[420px]" loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
            <div className="flex flex-wrap items-center justify-between gap-3 p-5">
              <div><h3 className="font-display font-extrabold text-navy">Find us in Dum Dum</h3><p className="mt-0.5 text-sm text-muted">136, 1A, J N Tewari Rd, Gora Bazar, Rajbari, Kolkata 700028</p></div>
              <a href="https://www.google.com/maps/search/?api=1&query=TD+Physics+Classes+Tanmoy+Sir+J+N+Tewari+Rd+Dum+Dum+Kolkata+700028" target="_blank" rel="noreferrer" className="inline-flex min-h-[46px] items-center rounded-full bg-navy px-5 font-display text-sm font-extrabold text-white">Directions →</a>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-navy pb-36 pt-14 text-white lg:pb-14">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div>
            <Logo />
            <p className="mt-4 text-sm leading-relaxed text-cyansoft">
              Understand Physics. Master Your Future. Physics coaching for Classes IX–XII, JEE, NEET
              and Boards with Tanmoy Sir.
            </p>
          </div>
          <nav aria-label="Quick links">
            <h3 className="font-display font-extrabold">Quick Links</h3>
            <ul className="mt-4 space-y-2.5 text-sm font-semibold text-cyansoft">
              {NAV.map(([label, href]) => (
                <li key={href}><a href={href} className="hover:text-white">{label}</a></li>
              ))}
            </ul>
          </nav>
          <div>
            <h3 className="font-display font-extrabold">Courses</h3>
            <ul className="mt-4 space-y-2.5 text-sm font-semibold text-cyansoft">
              {courses.slice(0, 6).map((c) => (
                <li key={c.id}><a href="#courses" className="hover:text-white">{c.title}</a></li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-display font-extrabold">Contact</h3>
            <ul className="mt-4 space-y-2.5 text-sm font-semibold text-cyansoft">
              <li>136, 1A, J N Tewari Rd, Gora Bazar, Rajbari, Dum Dum, Kolkata 700028</li>
              <li><a href="tel:+917686823387" className="hover:text-white">+91 76868 23387</a></li>
              <li>Barasat Pioneer Park · Champadali More · Belghoria</li>
              <li>Online classes available</li>
              <li>★ 4.9 · 274 Google reviews</li>
            </ul>
            <button onClick={() => setWhatsappOpen(true)} className="mt-5 min-h-[46px] rounded-full bg-[#25D366] px-6 font-display text-sm font-extrabold text-navy">
              WhatsApp Enquiry
            </button>
          </div>
        </div>
        <div className="mx-auto mt-12 flex max-w-7xl flex-wrap items-center justify-between gap-3 border-t border-white/10 px-4 pt-6 text-xs font-semibold text-cyansoft/80 sm:px-6">
          <p>© {new Date().getFullYear()} TD Physics Classes. Physics for NEET, JEE & Boards.</p>
          <p>Privacy Policy · Terms — placeholders</p>
        </div>
      </footer>

      {/* Mobile / tablet bottom navigation — app-style, Pinterest/coaching inspired */}
      <nav aria-label="Bottom" className="bottom-nav fixed inset-x-0 bottom-0 z-40 lg:hidden">
        <div className="mx-auto grid max-w-xl grid-cols-5 items-end gap-1 rounded-t-[1.75rem] border-t border-white/10 bg-navy/95 px-2 pt-2 shadow-[0_-12px_36px_rgba(11,23,48,.35)] backdrop-blur">
          {[
            ["home", "#home", "⌂", "Home"],
            ["courses", "#courses", "∑", "Courses"],
          ].map(([id, href, icon, label]) => (
            <a key={id} href={href} aria-current={activeSection === id ? "page" : undefined} className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-extrabold transition ${activeSection === id ? "bg-white/10 text-amberx" : "text-cyansoft"}`}>
              <span className="text-xl leading-none" aria-hidden="true">{icon}</span>{label}
            </a>
          ))}
          <a href="#enroll" aria-current={activeSection === "enroll" ? "page" : undefined} className="relative -mt-7 flex min-h-[68px] flex-col items-center justify-center gap-0.5 rounded-full bg-amberx text-[11px] font-extrabold text-navy shadow-xl shadow-amberx/30 ring-4 ring-mist">
            <span className="text-2xl leading-none" aria-hidden="true">✎</span>Enquire
          </a>
          <a href="#gallery" aria-current={activeSection === "gallery" ? "page" : undefined} className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-extrabold transition ${activeSection === "gallery" ? "bg-white/10 text-amberx" : "text-cyansoft"}`}>
            <span className="text-xl leading-none" aria-hidden="true">▦</span>Gallery
          </a>
          <button onClick={() => setWhatsappOpen(true)} aria-label="Open WhatsApp enquiry" className="flex min-h-[56px] flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-extrabold text-[#25D366]">
            <span className="text-xl leading-none" aria-hidden="true">✆</span>WhatsApp
          </button>
        </div>
      </nav>
      <button
        onClick={() => setWhatsappOpen(true)}
        aria-label="Open WhatsApp enquiry"
        className="fixed bottom-6 right-5 z-40 hidden h-16 w-16 place-items-center rounded-full bg-[#25D366] text-3xl shadow-xl shadow-navy/30 transition hover:scale-105 lg:grid"
      >
        <span aria-hidden="true">✆</span>
      </button>
      <a
        href="#home"
        aria-label="Back to top"
        className="fixed bottom-6 left-5 z-40 hidden h-12 w-12 place-items-center rounded-full bg-navy font-extrabold text-white shadow-lg lg:grid"
      >
        ↑
      </a>

      {/* COURSE DETAIL MODAL */}
      {selected && (
        <Modal onClose={() => setSelected(null)} label={selected.title}>
          <span className="rounded-full px-3 py-1 text-xs font-extrabold text-navy" style={{ background: selected.accent }}>
            {selected.category} · {selected.klass}
          </span>
          <h3 className="mt-4 font-display text-3xl font-extrabold text-navy">{selected.title}</h3>
          <p className="mt-3 leading-relaxed text-muted">{selected.description}</p>
          <h4 className="mt-6 font-display font-extrabold text-navy">Chapter-wise syllabus (sample)</h4>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {selected.syllabus.map((s, i) => (
              <li key={s} className="rounded-xl bg-mist px-4 py-3 text-sm font-semibold ring-1 ring-slate-200">
                {i + 1}. {s}
              </li>
            ))}
          </ul>
          <h4 className="mt-6 font-display font-extrabold text-navy">Learning outcomes</h4>
          <ul className="mt-2 space-y-1.5 font-semibold text-ink">
            {selected.outcomes.map((o) => (
              <li key={o}>✓ {o}</li>
            ))}
          </ul>
          <div className="mt-6 grid gap-3 text-sm sm:grid-cols-3">
            {["Duration — on enquiry", "Batch timing — on enquiry", "Fee — on enquiry"].map((t) => (
              <p key={t} className="rounded-xl bg-amberx/15 px-4 py-3 font-bold text-ink ring-1 ring-amberx/40">{t}</p>
            ))}
          </div>
          <button
            onClick={() => {
              setEnrollCourse(selected);
              setSelected(null);
              document.getElementById("enroll")?.scrollIntoView({ behavior: "smooth" });
            }}
            className="mt-7 min-h-[52px] w-full rounded-full bg-amberx font-display font-extrabold text-navy"
          >
            Enrol in {selected.title}
          </button>
        </Modal>
      )}

      {/* LIGHTBOX */}
      {lightbox !== null && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-navy/95 p-4" role="dialog" aria-modal="true" aria-label={gallery[lightbox].label}>
          <button onClick={() => setLightbox(null)} aria-label="Close" className="absolute right-5 top-5 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-xl text-white">✕</button>
          <figure className="max-h-[85vh] max-w-3xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={gallery[lightbox].src} alt={gallery[lightbox].label} className="max-h-[75vh] w-auto rounded-3xl object-contain" />
            <figcaption className="mt-4 text-center font-bold text-white">{gallery[lightbox].label}</figcaption>
          </figure>
          <div className="absolute bottom-6 flex gap-3">
            <button onClick={() => setLightbox((lightbox - 1 + gallery.length) % gallery.length)} className="min-h-[46px] rounded-full bg-white px-6 font-display font-extrabold text-navy">← Prev</button>
            <button onClick={() => setLightbox((lightbox + 1) % gallery.length)} className="min-h-[46px] rounded-full bg-amberx px-6 font-display font-extrabold text-navy">Next →</button>
          </div>
        </div>
      )}

      {/* WHATSAPP DEMO PANEL */}
      {whatsappOpen && (
        <Modal onClose={() => setWhatsappOpen(false)} label="WhatsApp enquiry">
          <h3 className="font-display text-2xl font-extrabold text-navy">WhatsApp Enquiry</h3>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Chat directly with TD Physics Classes on WhatsApp at +91 76868 23387. Your message is
            ready below.
          </p>
          <p className="mt-4 rounded-2xl bg-mist p-5 font-semibold leading-relaxed text-ink ring-1 ring-slate-200">{whatsappMessage}</p>
          <div className="mt-5 grid gap-3 sm:flex">
            <a
              href={`https://wa.me/917686823387?text=${encodeURIComponent(whatsappMessage)}`}
              target="_blank" rel="noreferrer"
              className="grid min-h-[50px] flex-1 place-items-center rounded-full bg-[#25D366] font-display font-extrabold text-navy"
            >
              Open WhatsApp
            </a>
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(whatsappMessage);
                  setCopied(true);
                } catch {}
              }}
              className="min-h-[50px] flex-1 rounded-full font-display font-extrabold text-navy ring-2 ring-[#25D366]"
            >
              {copied ? "Copied ✓" : "Copy Message"}
            </button>
            <a href="#enroll" onClick={() => setWhatsappOpen(false)} className="grid min-h-[50px] flex-1 place-items-center rounded-full font-display font-extrabold text-navy ring-2 ring-navy">
              Enquiry Form
            </a>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Modal({ children, onClose, label }: { children: React.ReactNode; onClose: () => void; label: string }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[70] flex items-end overflow-y-auto bg-navy/80 backdrop-blur-sm sm:items-start sm:p-4" role="dialog" aria-modal="true" aria-label={label} onClick={onClose}>
      <div className="fade-up relative mx-auto max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-[2rem] bg-white p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl sm:my-8 sm:max-h-none sm:rounded-3xl sm:p-9" onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} aria-label="Close" className="absolute right-5 top-5 grid h-10 w-10 place-items-center rounded-full bg-mist font-extrabold text-navy ring-1 ring-slate-200">
          ✕
        </button>
        {children}
      </div>
    </div>
  );
}

function EnrollForm({ preselected }: { preselected: Course | null }) {
  const [step, setStep] = useState(0);
  const [courseId, setCourseId] = useState(preselected?.id ?? courses[0].id);
  const [form, setForm] = useState({
    student: "",
    guardian: "",
    phone: "",
    email: "",
    klass: "Class XI",
    school: "",
    target: "JEE",
    batch: "Evening (to confirm)",
    contact: "WhatsApp",
  });
  const [error, setError] = useState("");
  const [reference, setReference] = useState("");

  useEffect(() => {
    if (preselected) setCourseId(preselected.id);
  }, [preselected]);

  const course = courses.find((c) => c.id === courseId) ?? courses[0];
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.value });

  const next = () => {
    if (step === 1) {
      if (!form.student.trim()) return setError("Please enter the student's full name.");
      if (!/^[6-9]\d{9}$/.test(form.phone.replace(/\s/g, "")))
        return setError("Please enter a valid 10-digit Indian mobile number.");
      if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) return setError("Please enter a valid email address.");
    }
    setError("");
    if (step === 3) {
      setReference(`TD-${new Date().getFullYear()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`);
    }
    setStep(Math.min(step + 1, 4));
  };

  const inputCls =
    "min-h-[50px] w-full rounded-xl border border-slate-300 bg-white px-4 font-semibold text-ink outline-none focus:border-cyanx";
  const labelCls = "mb-1.5 block text-sm font-bold text-navy";

  if (step === 4) {
    return (
      <div className="fade-up rounded-2xl bg-white p-8 text-center text-ink sm:p-10">
        <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-cyanx/15 text-4xl" aria-hidden="true">✓</div>
        <h3 className="mt-5 font-display text-3xl font-extrabold text-navy">Your enquiry has been received!</h3>
        <p className="mt-3 text-muted">
          Demo confirmation for <strong className="text-ink">{form.student}</strong> — {course.title}.
        </p>
        <p className="mt-4 inline-block rounded-full bg-mist px-5 py-2 font-display font-extrabold text-navy ring-1 ring-slate-200">
          Reference: {reference}
        </p>
        <p className="mx-auto mt-5 max-w-md text-sm leading-relaxed text-muted">
          Next step: Tanmoy Sir&apos;s team will share batch timing and fee details on your preferred
          contact method. In this demo, no data was sent or stored online.
        </p>
        <button
          onClick={() => {
            setStep(0);
            setReference("");
          }}
          className="mt-7 min-h-[50px] rounded-full bg-navy px-7 font-display font-extrabold text-white"
        >
          New Enquiry
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-white p-5 text-ink sm:p-8">
      <ol className="flex items-center gap-1.5" aria-label={`Step ${step + 1} of 5`}>
        {["Course", "Student", "Preferences", "Review", "Done"].map((label, i) => (
          <li key={label} className="flex-1">
            <span className={`block h-2 rounded-full ${i <= step ? "bg-amberx" : "bg-slate-200"}`} />
            <span className={`mt-1.5 hidden text-[11px] font-bold uppercase tracking-wide sm:block ${i === step ? "text-navy" : "text-muted"}`}>
              {label}
            </span>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <fieldset className="mt-7">
          <legend className="font-display text-xl font-extrabold text-navy">1. Choose a course</legend>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {courses.map((c) => (
              <label
                key={c.id}
                className={`cursor-pointer rounded-xl border p-3.5 transition ${courseId === c.id ? "border-navy bg-navy text-white" : "border-slate-200 bg-white hover:border-cyanx"}`}
              >
                <input type="radio" name="course" value={c.id} checked={courseId === c.id} onChange={() => setCourseId(c.id)} className="sr-only" />
                <span className="text-xs font-extrabold uppercase tracking-wider" style={{ color: c.accent }}>{c.category}</span>
                <span className="mt-1 block font-display font-extrabold">{c.title}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {step === 1 && (
        <div className="mt-7">
          <h3 className="font-display text-xl font-extrabold text-navy">2. Student details</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div><label className={labelCls} htmlFor="student">Student full name *</label><input id="student" className={inputCls} value={form.student} onChange={set("student")} autoComplete="name" /></div>
            <div><label className={labelCls} htmlFor="guardian">Parent / guardian name</label><input id="guardian" className={inputCls} value={form.guardian} onChange={set("guardian")} /></div>
            <div><label className={labelCls} htmlFor="phone">Mobile number *</label><input id="phone" className={inputCls} value={form.phone} onChange={set("phone")} inputMode="tel" placeholder="10-digit mobile" /></div>
            <div><label className={labelCls} htmlFor="email">Email</label><input id="email" className={inputCls} value={form.email} onChange={set("email")} type="email" /></div>
            <div>
              <label className={labelCls} htmlFor="klass">Current class</label>
              <select id="klass" className={inputCls} value={form.klass} onChange={set("klass")}>
                {["Class IX", "Class X", "Class XI", "Class XII", "Dropper"].map((k) => <option key={k}>{k}</option>)}
              </select>
            </div>
            <div><label className={labelCls} htmlFor="school">School name (optional)</label><input id="school" className={inputCls} value={form.school} onChange={set("school")} /></div>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="mt-7">
          <h3 className="font-display text-xl font-extrabold text-navy">3. Course preferences</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls} htmlFor="target">Target examination</label>
              <select id="target" className={inputCls} value={form.target} onChange={set("target")}>
                {["JEE", "NEET", "Board", "Foundation"].map((k) => <option key={k}>{k}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls} htmlFor="batch">Preferred batch</label>
              <select id="batch" className={inputCls} value={form.batch} onChange={set("batch")}>
                {["Morning (to confirm)", "Evening (to confirm)", "Weekend (to confirm)", "Any"].map((k) => <option key={k}>{k}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls} htmlFor="contactMethod">Preferred contact method</label>
              <select id="contactMethod" className={inputCls} value={form.contact} onChange={set("contact")}>
                {["WhatsApp", "Phone call", "Email"].map((k) => <option key={k}>{k}</option>)}
              </select>
            </div>
            <div className="rounded-2xl bg-mist p-4 ring-1 ring-slate-200">
              <p className="text-xs font-bold uppercase tracking-wider text-muted">Selected course</p>
              <p className="mt-1 font-display font-extrabold text-navy">{course.title}</p>
            </div>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="mt-7">
          <h3 className="font-display text-xl font-extrabold text-navy">4. Review your enquiry</h3>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2">
            {[
              ["Course", course.title],
              ["Student", form.student || "—"],
              ["Guardian", form.guardian || "—"],
              ["Mobile", form.phone || "—"],
              ["Email", form.email || "—"],
              ["Class", form.klass],
              ["Target", form.target],
              ["Batch preference", form.batch],
              ["Contact via", form.contact],
            ].map(([k, v]) => (
              <div key={k} className="border-b border-slate-100 px-1 py-3">
                <dt className="text-xs font-bold uppercase tracking-wider text-muted">{k}</dt>
                <dd className="mt-0.5 font-bold text-ink">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-5 rounded-2xl bg-red-50 px-4 py-3 font-semibold text-red-700 ring-1 ring-red-200">
          {error}
        </p>
      )}

      <div className="mt-7 flex gap-3">
        {step > 0 && (
          <button onClick={() => setStep(step - 1)} className="min-h-[52px] rounded-full px-6 font-display font-extrabold text-navy ring-2 ring-navy">
            ← Back
          </button>
        )}
        <button onClick={next} className="min-h-[52px] flex-1 rounded-full bg-amberx font-display font-extrabold text-navy transition hover:brightness-110">
          {step === 3 ? "Submit Enquiry" : "Continue →"}
        </button>
      </div>
    </div>
  );
}
