"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import dynamic from "next/dynamic";
import { courses, filters, faqs, gallery, googleReviews, type Course } from "@/lib/data";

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

/* Real institute logo, extracted from the supplied artwork with the navy
   background cleared to transparent — floats directly on dark surfaces,
   never on a white card. Horizontal lockup for header/mobile, stacked
   mark + text for onboarding/footer. */
function Logo({ variant = "horizontal" }: { variant?: "horizontal" | "stacked" }) {
  return (
    <a href="#home" className="inline-flex shrink-0 items-center" aria-label="The Eminence Institute home">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={variant === "stacked" ? "/eminence-logo.png?v=20261215-4" : "/eminence-logo-horizontal.png?v=20261215-4"}
        alt="The Eminence Institute"
        width={variant === "stacked" ? 1080 : 2676}
        height={variant === "stacked" ? 983 : 640}
        loading="eager" className={`brand-logo w-auto ${variant === "stacked" ? "h-32" : "h-14 max-w-[260px]"}`}
      />
    </a>
  );
}

function MobileFloatingLogo({ visible }: { visible: boolean }) {
  return (
    <a
      href="#home"
      aria-label="The Eminence Institute home"
      aria-hidden={!visible}
      tabIndex={visible ? undefined : -1}
      className={`fixed left-1/2 top-[max(0.5rem,env(safe-area-inset-top))] z-50 -translate-x-1/2 rounded-full bg-navy/90 px-4 py-2 shadow-lg shadow-navy/30 ring-1 ring-white/15 backdrop-blur transition-opacity duration-300 lg:hidden ${visible ? "opacity-100" : "pointer-events-none opacity-0"}`}
    >
      {/* Transparent logo floating directly on the hero — no card behind it */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img decoding="async" src="/eminence-logo-horizontal.png?v=20261215-4" alt="The Eminence Institute" width={2676} height={640} className="brand-logo floating-logo h-12 w-auto max-w-[76vw]" loading="eager" />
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

function ContactIcon({ kind }: { kind: string }) {
  const paths: Record<string, React.ReactNode> = {
    Institute: <><path d="M3 21h18M5 21V8l7-5 7 5v13M9 21v-6h6v6" /></>,
    Address: <><path d="M12 21s-7-5.5-7-11a7 7 0 1 1 14 0c0 5.5-7 11-7 11z" /><circle cx="12" cy="10" r="2.6" /></>,
    "Phone / WhatsApp": <path d="M5 4h4l2 5-2.5 1.5a12 12 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />,
    "Landmark": <><circle cx="6" cy="18" r="2.4" /><circle cx="18" cy="6" r="2.4" /><path d="M8 16.5 16 7.5" /></>,
    "Online classes": <><rect x="3" y="5" width="18" height="12" rx="2" /><path d="M10 9.5v5l4.5-2.5zM9 21h6" /></>,
    Hours: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3.5 2" /></>,
  };
  return (
    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-navy text-amberx" aria-hidden="true">
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[kind] ?? paths.Address}</svg>
    </span>
  );
}

function WhatsAppIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.6-6.1c-.3-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4 0-.5.2-.8l.5-.6c.1-.2.1-.4 0-.5l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.9.9-1.1 2.2-.2 3.9a11.6 11.6 0 0 0 4.5 4c1.7.8 2.3.9 3.1.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2 0-.1-.2-.2-.4-.3z"/>
    </svg>
  );
}

function PhoneIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 4h4l2 5-2.5 1.5a12 12 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />
    </svg>
  );
}

function LineIcon({ d, className = "h-5 w-5" }: { d: React.ReactNode; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
  );
}

function CarouselControls({ targetRef, label }: { targetRef: RefObject<HTMLDivElement | HTMLOListElement | null>; label: string }) {
  const scroll = (dir: 1 | -1) => targetRef.current?.scrollBy({ left: dir * Math.min(targetRef.current.clientWidth * 0.85, 380), behavior: "smooth" });
  return (
    <div className="mt-3 flex items-center justify-center gap-3">
      <button type="button" onClick={() => scroll(-1)} aria-label={`Scroll ${label} back`} className="grid h-11 w-11 place-items-center rounded-full bg-white font-extrabold text-navy ring-1 ring-border transition hover:ring-cyanx">←</button>
      <span className="text-xs font-bold uppercase tracking-widest text-muted">Swipe or use arrows</span>
      <button type="button" onClick={() => scroll(1)} aria-label={`Scroll ${label} forward`} className="grid h-11 w-11 place-items-center rounded-full bg-navy font-extrabold text-white transition hover:bg-cobalt">→</button>
    </div>
  );
}

const onboardingScreens = [
  {
    kicker: "Welcome to The Eminence Institute",
    title: "Physics is everywhere.",
    text: "Discover the science behind everything around you — with Abir Sir at Kumarpara, near Auxilium Convent School.",
    formula: "E = mc²",
    chips: ["Classes VII–XII", "5+ years teaching", "★ 4.8 · 63 Google reviews"],
  },
  {
    kicker: "Discover Your Learning Journey",
    title: "Build concepts. Develop confidence.",
    text: "Physics-first learning with Chemistry and science support for ICSE, ISC, CBSE, JEE Main and NEET — concept first, formula second, practice daily.",
    formula: "F = ma",
    chips: ["Concept-first teaching", "Short notes & derivations", "Doubt-solving support"],
  },
  {
    kicker: "Start Learning",
    title: "Your Physics journey starts here.",
    text: "Pick your course, read the details, add student details and preview the admission payment flow with PhonePe, Google Pay, UPI or card — demo checkout, no real charge.",
    formula: "KE = ½mv²",
    chips: ["Explore 10 courses", "Preview demo checkout", "PhonePe · Google Pay · UPI · Card"],
  },
];

function Onboarding({ onDone }: { onDone: (destination?: string) => void }) {
  const [step, setStep] = useState(0);
  const s = onboardingScreens[step];
  const last = step === onboardingScreens.length - 1;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onDone();
      if (e.key === "ArrowRight" && !last) setStep((v) => Math.min(v + 1, onboardingScreens.length - 1));
      if (e.key === "ArrowLeft") setStep((v) => Math.max(v - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [last, onDone]);
  return (
    <div className="fixed inset-0 z-[80] overflow-y-auto bg-navy px-5 py-8 text-white" role="dialog" aria-modal="true" aria-label="Welcome to The Eminence Institute">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {["V = IR", "p = mv", "∇ × E = −∂B/∂t", "F = G(m₁m₂)/r²"].map((f, i) => (
          <span key={f} className="floaty absolute font-mono text-lg font-bold text-tealx/40" style={{ left: `${8 + i * 24}%`, top: `${12 + (i % 2) * 68}%`, animationDelay: `${i * 0.7}s` }}>{f}</span>
        ))}
      </div>
      <button onClick={() => onDone()} className="absolute right-5 top-5 z-10 min-h-[44px] rounded-full px-4 text-sm font-bold text-cyansoft ring-1 ring-white/25 transition hover:bg-white/10">Skip ✕</button>
      <div className="relative mx-auto grid min-h-full w-full max-w-xl place-items-center">
        <div key={step} className="fade-up w-full text-center">
          <div className="mx-auto mb-6 w-fit">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img decoding="async" src="/eminence-logo.png?v=20261215-4" alt="The Eminence Institute" width={1080} height={983} className="brand-logo floating-logo mx-auto h-44 w-auto sm:h-52" loading="eager" />
          </div>
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-amberx">{s.kicker}</p>
          <h1 className="mt-4 font-display text-4xl font-extrabold leading-tight sm:text-5xl">{s.title}</h1>
          <p className="mx-auto mt-4 max-w-md text-base leading-relaxed text-cyansoft">{s.text}</p>
          <p className="mt-6 font-mono text-2xl font-bold text-amberx">{s.formula}</p>
          <ul className="mt-6 flex flex-wrap justify-center gap-2" aria-label="Highlights">
            {s.chips.map((chip) => <li key={chip} className="rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-bold text-white ring-1 ring-white/15">{chip}</li>)}
          </ul>
          <div className="mt-8 flex items-center justify-center gap-2" aria-label={`Step ${step + 1} of 3`}>
            {onboardingScreens.map((screen, i) => (
              <button key={screen.kicker} onClick={() => setStep(i)} aria-label={`Go to onboarding step ${i + 1}`} aria-current={i === step ? "step" : undefined} className={`h-2.5 rounded-full transition-all ${i === step ? "w-9 bg-amberx" : "w-2.5 bg-white/30 hover:bg-white/60"}`} />
            ))}
          </div>
          <p className="mt-3 text-xs font-bold uppercase tracking-widest text-cyansoft/80">Step {step + 1} of 3</p>
          {last ? (
            <div className="mx-auto mt-7 grid max-w-md gap-3 sm:grid-cols-2">
              <button onClick={() => onDone("#courses")} className="min-h-[52px] rounded-full bg-amberx px-6 font-display font-extrabold text-navy transition hover:brightness-110">Explore Courses →</button>
              <a href="/checkout" className="grid min-h-[52px] place-items-center rounded-full px-6 font-display font-extrabold text-white ring-2 ring-cyanx transition hover:bg-cyanx/15">Enroll Now →</a>
            </div>
          ) : (
            <div className="mt-7 flex items-center justify-center gap-3">
              {step > 0 && <button onClick={() => setStep(step - 1)} className="min-h-[50px] rounded-full px-6 font-display font-extrabold text-white ring-1 ring-white/30 transition hover:bg-white/10">← Back</button>}
              <button onClick={() => setStep(step + 1)} className="min-h-[50px] rounded-full bg-amberx px-8 font-display font-extrabold text-navy transition hover:brightness-110">Continue →</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Site() {
  const [showOnboarding, setShowOnboarding] = useState(false);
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
  const [logoVisible, setLogoVisible] = useState(true);
  const coursesRailRef = useRef<HTMLDivElement>(null);
  const methodologyRailRef = useRef<HTMLOListElement>(null);
  const whyRailRef = useRef<HTMLDivElement>(null);
  const diagramsRailRef = useRef<HTMLDivElement>(null);
  const reviewsRailRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setLogoVisible(window.scrollY < window.innerHeight * 0.8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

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
      if (!localStorage.getItem("eminence-institute-onboarded")) setShowOnboarding(true);
    } catch {
      setShowOnboarding(true);
    }
  }, []);

  const finishOnboarding = (destination?: string) => {
    try {
      localStorage.setItem("eminence-institute-onboarded", "1");
    } catch {}
    setShowOnboarding(false);
    if (destination) {
      window.setTimeout(() => document.querySelector(destination)?.scrollIntoView({ behavior: "smooth" }), 60);
    }
  };

  const visibleCourses = useMemo(
    () => (filter === "All Courses" ? courses : courses.filter((c) => c.tags.includes(filter === "Board Preparation" ? "Board" : filter))),
    [filter]
  );
  const visibleGallery = gallery.filter((g) => galleryFilter === "All" || g.category === galleryFilter);
  const visibleFaqs = faqs.filter(
    (f) => f.q.toLowerCase().includes(faqQuery.toLowerCase()) || f.a.toLowerCase().includes(faqQuery.toLowerCase())
  );

  const whatsappMessage = `Hello Abir Sir, I am interested in joining The Eminence Institute${
    enrollCourse ? ` for ${enrollCourse.title}` : ""
  }. Please share course details and batch information.`;

  return (
    <div className="min-h-screen bg-mist">
      {showOnboarding && <Onboarding onDone={finishOnboarding} />}

      {/* Mobile: no top navbar items — centred floating brand logo only; bottom nav handles navigation */}
      <MobileFloatingLogo visible={logoVisible && !showOnboarding} />

      {/* Desktop NAV */}
      <header className="sticky top-0 z-50 hidden bg-navy shadow-lg shadow-navy/20 lg:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-6 py-3">
          <Logo />
          <nav className="flex items-center gap-1" aria-label="Primary">
            {NAV.map(([label, href]) => (
              <a key={href} href={href} className="rounded-full px-3.5 py-2 text-sm font-semibold text-cyansoft transition hover:bg-white/10 hover:text-white">
                {label}
              </a>
            ))}
          </nav>
          <a href="/dashboard" className="inline-flex min-h-[44px] items-center rounded-full bg-white/10 px-5 font-display text-sm font-extrabold text-white transition hover:bg-white/20">
            Mock Tests · Login
          </a>
          <a href="/checkout" className="inline-flex min-h-[44px] items-center rounded-full bg-amberx px-5 font-display text-sm font-extrabold text-navy transition hover:brightness-110">
            Enroll Now
          </a>
        </div>
      </header>

      {/* HERO */}
      <section data-section="1-hero-highlights" id="home" className="relative overflow-hidden bg-navy text-white">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          {["E = mc²", "F = ma", "V = IR", "p = mv", "KE = ½mv²"].map((f, i) => (
            <span
              key={f}
              className="floaty absolute hidden font-mono font-bold text-tealx/40 md:block"
              style={{ left: `${4 + i * 20}%`, top: `${10 + (i % 3) * 30}%`, animationDelay: `${i * 0.6}s` }}
            >
              {f}
            </span>
          ))}
        </div>
        <div className="relative mx-auto grid max-w-7xl items-center gap-6 px-4 pb-12 pt-28 sm:gap-8 sm:px-6 sm:pb-16 sm:pt-32 lg:grid-cols-2 lg:pb-24 lg:pt-16">
          <div className="fade-up relative z-10">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-cyansoft ring-1 ring-cyanx/30">
              Learn · Explore · Excel
            </p>
            <h1 className="text-balance mt-5 font-display text-[clamp(2.35rem,11vw,4.5rem)] font-extrabold leading-[1.02] tracking-tight">
              Understand Physics.
              <span className="relative block text-amberx">Master Your Future.<svg className="absolute -bottom-2 left-0 w-[min(14rem,72vw)] text-amberx" viewBox="0 0 220 12" fill="none" aria-hidden="true"><path d="M3 9C60 3 160 3 217 8" stroke="currentColor" strokeWidth="5" strokeLinecap="round"/></svg></span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-cyansoft sm:text-lg">
              Build strong concepts, solve challenging problems and prepare confidently for ICSE, ISC and CBSE examinations, JEE Main and NEET with Abir Sir.
            </p>
            <div className="mt-7 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:flex sm:flex-wrap">
              <a href="#courses" className="inline-flex min-h-[52px] items-center justify-center rounded-full bg-amberx px-6 text-center font-display font-extrabold text-navy transition hover:brightness-110 sm:px-7">
                Explore Courses
              </a>
              <a href="/checkout" className="inline-flex min-h-[52px] items-center justify-center rounded-full px-6 text-center font-display font-extrabold text-white ring-2 ring-cyanx transition hover:bg-cyanx/15 sm:px-7">
                Enroll Now →
              </a>
            </div>
            <a href="#reviews" className="mt-7 flex w-fit max-w-full items-center gap-3 rounded-full bg-white py-2 pl-3 pr-4 text-navy shadow-lg">
              <GoogleG className="h-6 w-6 shrink-0" />
              <span className="text-sm font-extrabold">4.8 <span className="text-amberx">★★★★★</span></span>
              <span className="truncate text-xs font-semibold text-muted">63 Google reviews</span>
            </a>
            <p className="mt-4 text-sm font-semibold text-cyansoft">Classes VII–XII · Physics flagship · Chemistry & science · JEE Main · NEET · Boards</p>
          </div>
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[340px] overflow-hidden lg:pointer-events-auto lg:relative lg:h-auto lg:overflow-visible" aria-hidden="false">
            <AtomCanvas className="hero-atom-bg absolute -right-16 -top-6 h-[320px] w-[320px] sm:-right-8 lg:relative lg:right-auto lg:top-auto lg:h-[520px] lg:w-full" />
            <p className="hidden text-center text-xs font-semibold uppercase tracking-[0.2em] text-cyanx/70 lg:block">
              Interactive atom — move your cursor
            </p>
            <figure className="relative mt-6 hidden overflow-hidden rounded-[2rem] ring-1 ring-white/15 shadow-2xl lg:block">
              <span className="absolute left-3 top-3 z-10 rounded-2xl bg-white/95 px-3 py-1.5 text-xs font-extrabold text-navy shadow-lg sm:left-4 sm:top-4 sm:px-4 sm:py-2 sm:text-sm">★ 4.8 <span className="font-semibold text-muted">· 63 reviews</span></span>
              <span className="absolute bottom-14 right-3 z-10 rounded-2xl bg-navy/90 px-3 py-1.5 text-xs font-extrabold text-white shadow-lg ring-1 ring-cyanx/40 sm:right-4 sm:px-4 sm:py-2 sm:text-sm">JEE Main · NEET · Boards</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img decoding="async" src="/images/hero-physics-classroom.jpg?v=20261215-2" alt="Physics classroom with teacher explaining projectile motion and circuits" className="aspect-[16/10] w-full object-cover" loading="eager" fetchPriority="high" />
              <figcaption className="bg-white/5 px-5 py-3 text-xs font-semibold text-cyansoft">Concept-first classroom learning at The Eminence Institute</figcaption>
            </figure>
          </div>
        </div>
        {/* Highlights merged into Hero (Section 1) */}
      <div className="relative overflow-hidden bg-amberx py-3" aria-hidden="true"><div className="ticker-track flex w-max gap-10 whitespace-nowrap font-display text-sm font-extrabold uppercase tracking-widest text-navy">{Array(2).fill(["Physics VII–XII","Chemistry & Science","JEE Main","NEET","ICSE · ISC · CBSE","Abir Sir","Kumarpara · Kolkata 700028"]).flat().map((t,i)=>(<span key={i}>∑ {t}</span>))}</div></div>
      <div aria-label="Highlights" className="relative border-b border-border bg-white">
        <div className="no-scrollbar mx-auto flex max-w-7xl gap-8 overflow-x-auto px-4 py-5 sm:px-6 lg:justify-between">
          {[["∑","Foundation to Advanced"],["✎","Board Preparation"],["⚛","JEE Preparation"],["✚","NEET Preparation"],["◎","Concept-Based"],["♡","Personal Guidance"]].map(([icon,label])=>(
            <span key={label} className="flex shrink-0 items-center gap-2 text-sm font-bold text-ink"><span className="text-lg text-cyanx" aria-hidden="true">{icon}</span>{label}</span>
          ))}
        </div>
      </div>
      </section>

      {/* ABOUT (Section 2) */}
      <section data-section="2-about" id="about" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:py-24">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <figure className="overflow-hidden rounded-3xl shadow-xl shadow-navy/10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img decoding="async" src="/images/students-problem-solving.jpg?v=20261215-2" alt="Students solving physics numerical problems and asking doubts" className="h-full w-full object-cover" loading="lazy" />
            <figcaption className="bg-white px-5 py-3 text-xs font-semibold text-muted">
              Students learning Physics through concepts, numericals and doubt-solving. More classroom photographs are shown in the gallery below.
            </figcaption>
          </figure>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-cyanx">About the Institute</p>
            <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight text-navy sm:text-4xl">
              Physics is not about memorising formulas. It’s about understanding how the world works.
            </h2>
            <p className="mt-5 leading-relaxed text-muted">
              The Eminence Institute focuses on concept-based Physics education, Chemistry and
              science support, structured preparation and individual doubt-solving. Courses cover
              Classes VII–XII for ICSE, ISC and CBSE boards, including foundation, board preparation,
              JEE Main and NEET.
            </p>
            <ul className="mt-6 space-y-3 font-semibold text-ink">
              {["Physics as the flagship subject", "Chemistry and science support", "Structured batches for Boards, JEE Main & NEET", "Doubt-solving and personal academic guidance"].map((t) => (
                <li key={t} className="flex gap-3">
                  <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-cyanx/15 text-sm text-cyanx">✓</span>
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </div>

      </section>

      {/* TANMOY SIR (Section 3) */}
      <section data-section="3-abir-sir" id="teacher" className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 sm:pb-16 lg:pb-24">
        <div className="grid items-center gap-8 lg:grid-cols-[1fr_1.4fr] lg:gap-14">
          <figure className="aesthetic-side relative min-h-[300px] overflow-hidden sm:min-h-[380px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img decoding="async" src="/images/abir-sir-teacher.jpg?v=20261215-2" alt="Abir Sengupta, Physics teacher at The Eminence Institute, explaining Physics at a whiteboard" className="absolute inset-0 h-full w-full object-cover object-top" loading="lazy" />
          </figure>
          <div className="px-1 sm:px-2">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-cyanx">Meet Your Teacher</p>
            <h3 className="mt-3 font-display text-3xl font-extrabold text-navy sm:text-4xl">Abir Sir</h3>
            <p className="mt-1 font-semibold text-tealx">Abir Sengupta · Physics Teacher — The Eminence Institute</p>
            <p className="mt-5 leading-relaxed text-muted">
              Abir Sengupta (Abir Sir) teaches Physics for Classes VII–XII with a simple promise:
              understand the concept, and the formula takes care of itself. His classroom focuses on
              clarity, numerical practice and exam temperament for ICSE, ISC, CBSE, JEE Main and NEET.
            </p>
            <dl className="mt-7 grid gap-x-8 gap-y-5 text-sm sm:grid-cols-2">
              {[
                ["Experience", "5+ years teaching Physics", <><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3.5 2" /></>],
                ["Teaching focus", "Physics flagship, with Chemistry and science support", <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="1" fill="currentColor" /></>],
                ["Expertise", "NEET · JEE Main · ICSE · ISC · CBSE · Classes VII–XII", <path d="M18 5H8l6 7-6 7h10" />],
                ["Philosophy", "Understand first. Memorise never.", <><circle cx="12" cy="12" r="8.5" /><path d="m15.5 8.5-2 5-5 2 2-5z" /></>],
              ].map(([k, v, icon]) => (
                <div key={k as string} className="flex gap-3.5">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-amberx/20 text-navy" aria-hidden="true">
                    <LineIcon d={icon as React.ReactNode} />
                  </span>
                  <div className="min-w-0 pt-0.5">
                    <dt className="text-xs font-bold uppercase tracking-wider text-cyanx">{k}</dt>
                    <dd className="mt-1 font-semibold leading-snug text-ink">{v}</dd>
                  </div>
                </div>
              ))}
            </dl>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="/checkout" className="inline-flex min-h-[50px] items-center gap-2 rounded-full bg-amberx px-6 font-display font-extrabold text-navy transition hover:brightness-110">
                Enroll with Abir Sir <span aria-hidden="true">→</span>
              </a>
              <button onClick={() => setWhatsappOpen(true)} className="inline-flex min-h-[50px] items-center gap-2 rounded-full bg-tealx px-6 font-display font-extrabold text-white transition hover:brightness-110">
                <WhatsAppIcon /> WhatsApp Sir
              </button>
              <a href="tel:+918240215962" className="inline-flex min-h-[50px] items-center gap-2 rounded-full px-6 font-display font-extrabold text-navy ring-2 ring-navy/20 transition hover:ring-navy">
                <PhoneIcon className="h-[18px] w-[18px]" /> Call Sir
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* COURSES */}
      <section data-section="4-courses" id="courses" className="bg-white py-20 lg:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <p className="eyebrow mx-auto flex w-fit bg-cyanx/10 text-cyanx">Courses & Programmes</p>
          <h2 className="mt-3 text-center font-display text-3xl font-extrabold text-navy sm:text-4xl">
            One subject. Every goal.
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-center text-muted">
            Ten focused tracks — Physics flagship, Chemistry and science, Classes VII–XII, JEE Main, NEET and board preparation.
            Tap Enroll Now to read full course details and preview the demo admission checkout (no real charge). Fees shown are indicative — final fee and batch timings are confirmed personally by Abir Sir.
          </p>
          <div className="no-scrollbar snap-rail -mx-4 mt-9 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0" role="tablist" aria-label="Course filters">
            {filters.map((f) => (
              <button
                key={f}
                role="tab"
                aria-selected={filter === f}
                onClick={() => setFilter(f)}
                className={`min-h-[44px] shrink-0 rounded-full px-5 text-sm font-bold transition ${
                  filter === f ? "bg-navy text-white" : "bg-mist text-ink ring-1 ring-border hover:ring-cyanx"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
          <p className="mt-6 text-center text-xs font-bold uppercase tracking-widest text-muted lg:hidden">Swipe to explore courses →</p>
          <div ref={coursesRailRef} className="rail tilt-scene -mx-4 mt-4 px-4 sm:-mx-6 sm:px-6" aria-label="Courses carousel">
            {visibleCourses.map((c) => (
              <article key={c.id} className="fade-up tilt-card clean-card flex w-[min(82vw,340px)] flex-col p-5 sm:w-[360px]">
                <div className="flex items-center justify-between">
                  <span className="rounded-full px-3 py-1 text-xs font-extrabold text-navy" style={{ background: c.accent, color: c.accent === "#F59E0B" ? "#0F172A" : "#FFFFFF" }}>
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
                <p className="mt-3 text-xs font-bold text-tealx">{c.level}</p>
                <p className="mt-1 text-sm font-extrabold text-navy">₹{c.fee.toLocaleString("en-IN")}<span className="text-xs font-bold text-muted">/month indicative · final fee by Abir Sir</span></p>
                <div className="mt-5 flex gap-2">
                  <button onClick={() => setSelected(c)} className="min-h-[46px] flex-1 rounded-full font-display text-sm font-extrabold text-navy ring-2 ring-navy transition hover:bg-navy hover:text-white">
                    View Details
                  </button>
                  <a
                    href={`/checkout?course=${c.id}`}
                    className="grid min-h-[46px] flex-1 place-items-center rounded-full bg-amberx font-display text-sm font-extrabold text-navy transition hover:brightness-110"
                  >
                    Enroll Now
                  </a>
                </div>
              </article>
            ))}
          </div>
          <CarouselControls targetRef={coursesRailRef} label="courses" />
          {visibleCourses.length === 0 && <p className="mt-10 text-center font-semibold text-muted">No courses in this category yet.</p>}
        </div>
      </section>

      {/* METHODOLOGY (Section 5) */}
      <section data-section="5-methodology" id="methodology" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:py-24">
        <p className="eyebrow mx-auto flex w-fit bg-cyanx/10 text-cyanx">Teaching Methodology</p>
        <h2 className="mt-3 text-center font-display text-3xl font-extrabold text-navy sm:text-4xl">How Physics is taught here</h2>
        <ol ref={methodologyRailRef} className="rail -mx-4 mt-10 px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-4 lg:gap-8 lg:overflow-visible lg:px-0" aria-label="Teaching methodology carousel">
          {[
            ["01", "Understand the Concept", "Real-world intuition before any formula."],
            ["02", "Learn the Formula and Derivation", "Derive it once, remember it for longer."],
            ["03", "Practise Numerical Problems", "Graded numericals and MCQ practice."],
            ["04", "Revise and Test Your Understanding", "Tests, error logs and revision cycles."],
          ].map(([n, t, d]) => (
            <li key={n} className="aesthetic-side relative w-[min(74vw,280px)] border-l-4 border-amberx bg-white py-6 pl-6 pr-5 sm:w-[280px] lg:w-auto">
              <span className="font-mono text-4xl font-extrabold text-cyanx/35">{n}</span>
              <h3 className="mt-3 font-display text-lg font-extrabold text-navy">{t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{d}</p>
            </li>
          ))}
        </ol>
        <div className="lg:hidden"><CarouselControls targetRef={methodologyRailRef} label="teaching methodology" /></div>
      </section>

      {/* WHY CHOOSE (Section 6) */}
      <section data-section="6-why-choose" id="why" className="bg-white py-12 sm:py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <p className="eyebrow mx-auto flex w-fit bg-cyanx/10 text-cyanx">Why Eminence</p>
        <h2 className="mt-3 text-center font-display text-3xl font-extrabold text-navy">Why choose The Eminence Institute?</h2>
        <div ref={whyRailRef} className="rail tilt-scene -mx-4 mt-8 px-4 sm:-mx-6 sm:px-6" aria-label="Why choose The Eminence Institute carousel">
          {[
            ["◎", "Concept-Oriented Teaching", "Understanding over rote learning, always."],
            ["▦", "Structured Learning", "Chapter-wise plan for ICSE, ISC, CBSE, JEE Main & NEET."],
            ["✎", "Numerical Problem-Solving", "Daily practice builds speed and accuracy."],
            ["♡", "Personal Guidance", "Attention to every student's weak chapters."],
            ["?", "Doubt-Solving Support", "No doubt leaves the classroom unanswered."],
            ["↻", "Exam-Focused Revision", "PYQs, mock tests and revision sprints."],
            ["★", "4.8★ Student Trust", "63 Google reviews from students & parents."],
            ["∑", "Physics Flagship", "Physics taught deeply by Abir Sir, with Chemistry and science support."],
          ].map(([icon, t, d]) => (
            <div key={t} className="tilt-card clean-card w-[min(76vw,290px)] p-5 sm:w-[290px]">
              <div className="grid h-11 w-11 place-items-center rounded-2xl bg-cyanx/15 text-xl font-extrabold text-cyanx" aria-hidden="true">{icon}</div>
              <h4 className="mt-4 font-display font-extrabold text-navy">{t}</h4>
              <p className="mt-1.5 text-sm text-muted">{d}</p>
            </div>
          ))}
        </div>
        <CarouselControls targetRef={whyRailRef} label="why choose The Eminence Institute" />
        </div>
      </section>

      {/* PHYSICS DIAGRAMS (Section 7) */}
      <section data-section="7-diagrams" id="diagrams" aria-label="Physics diagrams" className="overflow-hidden bg-mist py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <p className="eyebrow mx-auto flex w-fit bg-amberx/20 text-navy">See It · Draw It · Solve It</p>
          <h2 className="text-balance mt-3 text-center font-display text-3xl font-extrabold text-navy sm:text-4xl">Visualise Physics. Understand Every Concept.</h2>
          <p className="mx-auto mt-4 max-w-2xl text-center text-muted">Explore Physics through diagrams, real-world examples, derivations and numerical problem-solving.</p>
        </div>
        <div ref={diagramsRailRef} className="no-scrollbar snap-rail mx-auto mt-10 flex max-w-7xl gap-4 overflow-x-auto px-4 pb-2 sm:px-6 lg:grid lg:grid-cols-4 lg:overflow-visible" aria-label="Physics diagrams carousel">
          {[
            ["/images/diagram-projectile.svg?v=20261215-2", "Projectile Motion", "Range, height & time of flight"],
            ["/images/diagram-circuit.svg?v=20261215-2", "Electric Circuit", "Ohm's law in real circuits"],
            ["/images/diagram-lens.svg?v=20261215-2", "Convex Lens", "Ray diagrams made simple"],
            ["/images/diagram-wave.svg?v=20261215-2", "Waves & SHM", "Amplitude, wavelength & frequency"],
          ].map(([src, title, text]) => (
            <figure key={src} className="card-lift w-[min(82vw,340px)] shrink-0 overflow-hidden rounded-[1.75rem] bg-navy shadow-lg sm:w-[46vw] lg:w-auto lg:max-w-none">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img decoding="async" src={src} alt={`${title} physics diagram`} loading="lazy" className="aspect-[10/7] w-full object-cover" />
              <figcaption className="p-5"><span className="block font-display font-extrabold text-white">{title}</span><span className="mt-1 block text-sm text-cyansoft">{text}</span></figcaption>
            </figure>
          ))}
        </div>
        <div className="lg:hidden"><CarouselControls targetRef={diagramsRailRef} label="physics diagrams" /></div>
      </section>

      {/* RESULTS (Section 8) */}
      <section data-section="8-results" id="results" className="bg-navy py-16 text-white lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <p className="text-center text-xs font-bold uppercase tracking-[0.25em] text-amberx">Results & Success Stories</p>
          <h2 className="mt-3 text-center font-display text-3xl font-extrabold sm:text-4xl">Student achievements</h2>
          <p className="mx-auto mt-4 max-w-2xl text-center text-cyansoft">
Real student success, powered by concept clarity and consistent practice.
          </p>
          <div className="mt-10 grid gap-4 text-left sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["/images/achievement-board.jpg?v=20261215-2", "ICSE 2024 · Physics", "Shaili Das · 94 in Physics", "Shaili Das of Auxilium Convent School scored 94 in ICSE 2024 Physics."],
              ["/images/achievement-jee.jpg?v=20261215-2", "CBSE XII 2026 · Physics", "Physics 92", "A CBSE Class XII 2026 student from Aditya Academy scored 92 in Physics."],
              ["/images/achievement-neet.jpg?v=20261215-2", "JEE Main · NEET", "Concepts for competitive Physics", "Numerical speed, derivations and problem-solving practice built for JEE Main and NEET Physics."],
            ].map(([src, tag, title, text]) => (
              <article key={src} className="card-lift overflow-hidden rounded-[1.75rem] bg-white text-ink shadow-lg">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img decoding="async" src={src} alt={title} loading="lazy" className="aspect-[4/3] w-full object-cover" />
                <div className="p-5">
                  <span className="rounded-full bg-amberx px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-navy">{tag}</span>
                  <h3 className="mt-3 font-display text-lg font-extrabold leading-snug text-navy">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{text}</p>
                </div>
              </article>
            ))}
            <article className="flex flex-col justify-between rounded-[1.75rem] border border-white/15 bg-white/5 p-6">
              <div>
                <span className="rounded-full bg-tealx px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-white">Student trust</span>
                <h3 className="mt-4 font-display text-xl font-extrabold">4.8 ★ on Google</h3>
                <p className="mt-2 text-sm leading-relaxed text-cyansoft">63 Google reviews from students and parents at Kumarpara, near Auxilium Convent School.</p>
              </div>
              <a href="#reviews" className="mt-5 inline-flex min-h-[44px] items-center font-display text-sm font-extrabold text-amberx underline decoration-amberx decoration-2 underline-offset-4">Read Google reviews below</a>
            </article>
          </div>
        </div>
      </section>

      {/* GALLERY */}
      <section data-section="9-gallery" id="gallery" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:py-24">
        <p className="eyebrow mx-auto flex w-fit bg-cyanx/10 text-cyanx">Photo Gallery</p>
        <h2 className="mt-3 text-center font-display text-3xl font-extrabold text-navy sm:text-4xl">Inside the classroom</h2>
        <div className="no-scrollbar snap-rail -mx-4 mt-8 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0">
          {["All", "Classroom", "Students", "Teacher", "Laboratory", "Physics Concepts"].map((c) => (
            <button
              key={c}
              onClick={() => { setGalleryFilter(c); setLightbox(null); }}
              aria-pressed={galleryFilter === c}
              className={`min-h-[42px] shrink-0 rounded-full px-5 text-sm font-bold transition ${galleryFilter === c ? "bg-navy text-white" : "bg-white ring-1 ring-border hover:ring-cyanx"}`}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="mt-8 grid grid-cols-3 gap-2 sm:gap-3 lg:gap-4">
          {visibleGallery.map((g, idx) => (
              <button key={g.src} onClick={() => setLightbox(idx)} aria-label={`Open photo: ${g.label}`} className="group relative block aspect-square w-full overflow-hidden rounded-2xl text-left sm:rounded-3xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img decoding="async" src={g.src} alt={g.label} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                <span className="absolute inset-x-0 bottom-0 bg-navy/85 px-2.5 py-2 text-[10px] font-bold leading-snug text-white sm:px-4 sm:py-3 sm:text-sm">
                  <span className="line-clamp-2">{g.label}</span>
                  <span className="mt-0.5 hidden font-semibold text-cyansoft sm:block">{g.category}</span>
                </span>
              </button>
          ))}
        </div>
        <p className="mt-6 text-center text-sm text-muted">
          Classroom learning, laboratory concepts and Physics diagrams — a glimpse of learning at The Eminence Institute.
        </p>
      </section>

      {/* REVIEWS */}
      <section data-section="10-reviews" id="reviews" className="overflow-hidden bg-white py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.25em] text-cyanx"><GoogleG className="h-5 w-5" /> Google Reviews</p>
              <h2 className="mt-3 font-display text-3xl font-extrabold text-navy sm:text-4xl">Trusted by students & parents</h2>
            </div>
            <div className="flex items-center gap-3">
              <GoogleG className="h-9 w-9" />
              <div><p className="font-display text-2xl font-extrabold leading-none text-navy">4.8 <span className="text-lg text-amberx">★★★★★</span></p><p className="mt-1 text-xs font-bold text-muted">63 Google reviews · verify on Maps</p></div>
            </div>
          </div>
          <p className="mt-3 max-w-2xl text-sm text-muted">Review highlights from The Eminence Institute Google Business Profile (4.8 stars, 63 reviews). Swipe to read more, or read the full reviews on Google.</p>
        </div>
        <div ref={reviewsRailRef} className="rail tilt-scene mx-auto mt-8 max-w-7xl px-4 pb-2 sm:px-6" aria-label="Real Google reviews, swipe sideways">
          {googleReviews.map((review) => {
            const initials = review.name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();
            return (
              <article key={review.name} className="tilt-card clean-card flex w-[min(84vw,340px)] flex-col p-5 sm:w-[340px]">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-navy font-display text-sm font-extrabold text-white" aria-hidden="true">{initials}</span>
                    <span>
                      <span className="block font-display text-sm font-extrabold leading-tight text-navy">{review.name}</span>
                      <span className="mt-0.5 block text-xs font-semibold text-muted">{review.when} · Google</span>
                    </span>
                  </div>
                  <GoogleG className="h-6 w-6 shrink-0" />
                </div>
                <p className="mt-4 text-amberx" aria-label="Rated 5 out of 5 stars">★★★★★</p>
                <blockquote className="mt-2 flex-1 text-sm leading-relaxed text-ink">“{review.text}”</blockquote>
                <p className="mt-4 flex items-center gap-2 border-t border-border pt-3 text-xs font-bold text-muted"><GoogleG className="h-4 w-4" /> Google review highlight</p>
              </article>
            );
          })}
        </div>
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <CarouselControls targetRef={reviewsRailRef} label="Google reviews" />
          <a href="https://www.google.com/maps/search/?api=1&query=The+Eminence+Institute+128+Nalta+Mahajati+Road+Kumarpara+Kolkata+700028" target="_blank" rel="noreferrer" className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-navy px-6 font-display text-sm font-extrabold text-white"><GoogleG className="h-5 w-5" /> Read Reviews on Google</a>
        </div>
      </section>

      {/* FAQ (Section 11) */}
      <section data-section="11-faq" id="faq" className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:py-24">
        <p className="eyebrow mx-auto flex w-fit bg-cyanx/10 text-cyanx">FAQ</p>
        <h2 className="mt-3 text-center font-display text-3xl font-extrabold text-navy sm:text-4xl">Questions, answered</h2>
        <label className="mt-9 block">
          <span className="sr-only">Search FAQs</span>
          <input
            value={faqQuery}
            onChange={(e) => setFaqQuery(e.target.value)}
            type="search" aria-label="Search frequently asked questions" placeholder="Search FAQs — JEE, fees…"
            className="min-h-[52px] w-full rounded-full bg-white px-6 font-semibold ring-1 ring-border outline-none focus:ring-2 focus:ring-cyanx"
          />
        </label>
        <div className="mt-6 space-y-3">
          {visibleFaqs.map((f, i) => (
            <div key={f.q} className="overflow-hidden rounded-2xl bg-white ring-1 ring-border">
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
          {visibleFaqs.length === 0 && <p className="text-center font-semibold text-muted">No matching question for “{faqQuery}”. Clear the search or enquire on WhatsApp.</p>}
        </div>
      </section>

      {/* ADMISSION + CONTACT (Section 12) */}
      <section data-section="12-admission-contact" id="enroll" className="scroll-mt-20">
        <div className="bg-navy py-16 text-white lg:py-24">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <p className="text-center text-xs font-bold uppercase tracking-[0.25em] text-amberx">Admission Open · Enroll Now</p>
          <h2 className="mt-3 text-center font-display text-3xl font-extrabold sm:text-4xl">Start your Physics journey</h2>
          <p className="mx-auto mt-4 max-w-xl text-center text-cyansoft">
            Preview enrolment in minutes: read your course details, add student details and try the demo checkout with PhonePe, Google Pay, UPI or card — no real charge, nothing stored. Final admission is confirmed by Abir Sir. Prefer to talk first? Send the enquiry below.
          </p>
          <ul className="mt-6 flex flex-wrap justify-center gap-2 text-xs font-bold" aria-label="Admission reassurance">
            {["PhonePe · Google Pay · UPI · Card", "Demo checkout · No real charge", "WhatsApp follow-up ready", "Kumarpara · Near Auxilium Convent School"].map((chip) => (
              <li key={chip} className="rounded-full bg-white/10 px-3.5 py-1.5 text-white ring-1 ring-white/15">{chip}</li>
            ))}
          </ul>
          <a href={enrollCourse ? `/checkout?course=${enrollCourse.id}` : "/checkout"} className="mx-auto mt-9 grid min-h-[58px] w-full max-w-xl place-items-center rounded-full bg-amberx px-8 text-center font-display text-lg font-extrabold text-navy shadow-xl shadow-amberx/25 transition hover:brightness-110">
            Enroll Now · Preview Demo Checkout →
          </a>
          <p className="mt-4 text-center text-sm font-bold text-cyansoft">— or send a quick enquiry first —</p>
          <div className="mt-6">
            <EnrollForm preselected={enrollCourse} />
          </div>
        </div>
        </div>

        <div id="contact" className="scroll-mt-24 bg-mist py-12 sm:py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-cyanx">Contact & Location</p>
            <h2 className="mt-3 font-display text-3xl font-extrabold text-navy sm:text-4xl">Visit The Eminence Institute</h2>
            <dl className="mt-6">
              {[
                ["Institute", "THE EMINENCE INSTITUTE — Abir Sengupta (Abir Sir), Physics, Chemistry & Science"],
                ["Address", "APOLLO PHARMACY, 128 NALTA MAHAJATI ROAD, Kumarpara Bazar Rd, Kolkata 700028, near Auxilium Convent School"],
                ["Phone / WhatsApp", "+91 82402 15962"],
                ["Landmark", "Near Auxilium Convent School, Kumarpara"],
                ["Online classes", "Enquire on WhatsApp for current availability"],
                ["Hours", "Mon 3:00–10:30 PM · Tue 2:30–9:00 PM · Wed 3:00–10:00 PM · Thu 2:30–10:30 PM · Fri 3:00–10:30 PM · Sat 3:00–10:00 PM · Sun Closed"],
              ].map(([k, v]) => (
                <div key={k} className="flex gap-4 border-b border-border py-4">
                  <ContactIcon kind={k} />
                  <div className="min-w-0">
                  <dt className="text-xs font-bold uppercase tracking-wider text-cyanx">{k}</dt>
                  <dd className="mt-1 font-semibold text-ink">{k === "Phone / WhatsApp" ? (<><a className="underline decoration-amberx decoration-2 underline-offset-4" href="tel:+918240215962">{v}</a>{" · "}<a className="underline decoration-tealx decoration-2 underline-offset-4" href="https://wa.me/918240215962" target="_blank" rel="noreferrer">WhatsApp</a></>) : v}</dd>
                  </div>
                </div>
              ))}
            </dl>
            <a href="https://www.google.com/maps/dir/?api=1&destination=The+Eminence+Institute+128+Nalta+Mahajati+Road+Kumarpara+Bazar+Rd+Kolkata+700028" target="_blank" rel="noreferrer" className="mt-5 inline-flex min-h-[48px] items-center rounded-full bg-cobalt px-6 font-display text-sm font-extrabold text-white transition hover:brightness-110">Get Directions on Google Maps →</a>
          </div>
          <div className="min-w-0 overflow-hidden rounded-2xl border border-border bg-white">
            <iframe title="The Eminence Institute location map — Kumarpara, Kolkata 700028" src="https://www.google.com/maps?q=22.6423937%2C88.4172379&z=17&output=embed" className="h-[360px] w-full border-0 sm:h-[420px]" loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
            <div className="flex flex-wrap items-center justify-between gap-3 p-5">
              <div><h3 className="font-display font-extrabold text-navy">Find us in Kumarpara</h3><p className="mt-0.5 text-sm text-muted">128 NALTA MAHAJATI ROAD, Kumarpara Bazar Rd, Kolkata 700028, near Auxilium Convent School</p></div>
              <a href="https://www.google.com/maps/search/?api=1&query=The+Eminence+Institute+128+Nalta+Mahajati+Road+Kumarpara+Bazar+Rd+Kolkata+700028" target="_blank" rel="noreferrer" className="inline-flex min-h-[46px] items-center rounded-full bg-navy px-5 font-display text-sm font-extrabold text-white">Directions →</a>
            </div>
          </div>
        </div>
        </div>
        </div>
      </section>

      {/* FOOTER (separate global element) */}
      {/* Footer navy runs flush to the fixed bottom nav: bottom padding is
          only the nav clearance (72px bar + raised Enquire + safe-area),
          no extra blank space below the footer content. */}
      <footer className="mb-0 bg-navy pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-14 text-white lg:pb-14">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div>
            <Logo variant="stacked" />
            <p className="mt-4 text-sm leading-relaxed text-cyansoft">
              Understand Physics. Master Your Future. Physics, Chemistry and science for Classes VII–XII, JEE Main, NEET and boards with Abir Sir.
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
              {courses.map((c) => (
                <li key={c.id}><a href={`/checkout?course=${c.id}`} className="hover:text-white">{c.title}</a></li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-display font-extrabold">Contact</h3>
            <ul className="mt-4 space-y-2.5 text-sm font-semibold text-cyansoft">
              <li>APOLLO PHARMACY, 128 NALTA MAHAJATI ROAD, Kumarpara Bazar Rd, Kolkata 700028</li>
              <li><a href="tel:+918240215962" className="hover:text-white">+91 82402 15962</a></li>
              <li>Near Auxilium Convent School</li>
              <li>ICSE · ISC · CBSE · JEE Main · NEET</li>
              <li>★ 4.8 · 63 Google reviews</li>
            </ul>
            <button onClick={() => setWhatsappOpen(true)} className="mt-5 inline-flex min-h-[46px] items-center gap-2 rounded-full bg-tealx px-6 font-display text-sm font-extrabold text-white">
              <WhatsAppIcon /> WhatsApp Enquiry
            </button>
          </div>
        </div>
        <div className="mx-auto mt-12 flex max-w-7xl flex-wrap items-center justify-between gap-3 border-t border-white/10 px-4 pt-6 text-xs font-semibold text-cyansoft/80 sm:px-6">
          <p>© {new Date().getFullYear()} The Eminence Institute. Physics, Chemistry & Science for Classes VII–XII.</p>
          <p className="flex gap-4"><a href="/privacy" className="underline-offset-4 hover:text-white hover:underline">Privacy Policy</a><a href="/terms" className="underline-offset-4 hover:text-white hover:underline">Terms</a></p>
        </div>
      </footer>

      {/* Mobile / tablet bottom navigation — app-style, Pinterest/coaching inspired */}
      <nav aria-label="Bottom" className="bottom-nav fixed inset-x-0 bottom-0 z-40 rounded-t-[1.75rem] border-t border-white/10 bg-navy shadow-[0_-12px_36px_rgba(15,23,42,.35)] lg:hidden">
        <div className="mx-auto grid w-full max-w-xl grid-cols-5 items-end gap-1 px-1.5 pb-2 pt-2 min-[380px]:px-2">
          {[
            ["home", "#home", "⌂", "Home"],
            ["courses", "#courses", "∑", "Courses"],
          ].map(([id, href, icon, label]) => (
            <a key={id} href={href} aria-current={activeSection === id ? "page" : undefined} className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-extrabold transition ${activeSection === id ? "bg-white/10 text-amberx" : "text-cyansoft"}`}>
              <span className="text-xl leading-none" aria-hidden="true">{icon}</span>{label}
            </a>
          ))}
          <a href="/checkout" className="relative -mt-7 flex min-h-[68px] flex-col items-center justify-center gap-0.5 rounded-full bg-amberx text-[11px] font-extrabold text-navy shadow-xl shadow-amberx/30 ring-4 ring-mist">
            <span className="text-2xl leading-none" aria-hidden="true">✎</span>Enroll
          </a>
          <a href="/dashboard" className="flex min-h-[56px] flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-extrabold text-cyansoft">
            <span className="text-xl leading-none" aria-hidden="true">◷</span>Mock Test
          </a>
          <button onClick={() => setWhatsappOpen(true)} aria-label="Open WhatsApp enquiry" className="flex min-h-[56px] flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-extrabold text-[#0D9488]">
            <WhatsAppIcon className="h-6 w-6" />WhatsApp
          </button>
        </div>
      </nav>
      <a href="/checkout" className="fixed bottom-7 right-24 z-40 hidden min-h-[52px] items-center rounded-full bg-amberx px-6 font-display text-sm font-extrabold text-navy shadow-xl shadow-navy/25 transition hover:brightness-110 lg:inline-flex">
        Enroll Now
      </a>
      <button
        onClick={() => setWhatsappOpen(true)}
        aria-label="Open WhatsApp enquiry"
        className="fixed bottom-6 right-5 z-40 hidden h-16 w-16 place-items-center rounded-full bg-[#0D9488] text-3xl shadow-xl shadow-navy/30 transition hover:scale-105 lg:grid"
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
          <span className="rounded-full px-3 py-1 text-xs font-extrabold text-navy" style={{ background: selected.accent, color: selected.accent === "#F59E0B" ? "#0F172A" : "#FFFFFF" }}>
            {selected.category} · {selected.klass}
          </span>
          <h3 className="mt-4 font-display text-3xl font-extrabold text-navy">{selected.title}</h3>
          <p className="mt-3 leading-relaxed text-muted">{selected.description}</p>
          <h4 className="mt-6 font-display font-extrabold text-navy">Chapter-wise syllabus</h4>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {selected.syllabus.map((s, i) => (
              <li key={s} className="rounded-xl bg-mist px-4 py-3 text-sm font-semibold ring-1 ring-border">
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
            {[`Indicative fee — ₹${selected.fee.toLocaleString("en-IN")}/month + ₹500 admission (final fee confirmed by Abir Sir)`, "Batch timing — confirmed by Abir Sir", "Demo checkout preview — PhonePe · Google Pay · UPI · Card, no real charge"].map((t) => (
              <p key={t} className="rounded-xl bg-amberx/15 px-4 py-3 font-bold text-ink ring-1 ring-amberx/40">{t}</p>
            ))}
          </div>
          <a
            href={`/checkout?course=${selected.id}`}
            className="mt-7 grid min-h-[54px] w-full place-items-center rounded-full bg-amberx px-6 text-center font-display font-extrabold text-navy transition hover:brightness-110"
          >
            Enroll Now — {selected.title} →
          </a>
        </Modal>
      )}

      {/* LIGHTBOX */}
      {lightbox !== null && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-navy/95 p-4" role="dialog" aria-modal="true" aria-label={visibleGallery[lightbox]?.label ?? "Gallery photo"}>
          <button onClick={() => setLightbox(null)} aria-label="Close" className="absolute right-5 top-5 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-xl text-white">✕</button>
          <figure className="max-h-[85vh] max-w-3xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img decoding="async" src={visibleGallery[lightbox]?.src} alt={visibleGallery[lightbox]?.label} className="mx-auto max-h-[68vh] w-auto rounded-3xl object-contain" />
            <figcaption className="mt-4 px-2 text-center font-bold leading-snug text-white">{visibleGallery[lightbox]?.label}<span className="mt-1 block text-xs font-semibold text-cyansoft">{visibleGallery[lightbox]?.category} · {(lightbox ?? 0) + 1} of {visibleGallery.length}</span></figcaption>
          </figure>
          <div className="absolute bottom-[calc(6.5rem+env(safe-area-inset-bottom))] flex gap-3 lg:bottom-6">
            <button onClick={() => setLightbox((lightbox - 1 + visibleGallery.length) % visibleGallery.length)} className="min-h-[46px] rounded-full bg-white px-6 font-display font-extrabold text-navy">← Prev</button>
            <button onClick={() => setLightbox((lightbox + 1) % visibleGallery.length)} className="min-h-[46px] rounded-full bg-amberx px-6 font-display font-extrabold text-navy">Next →</button>
          </div>
        </div>
      )}

      {/* WHATSAPP PANEL */}
      {whatsappOpen && (
        <Modal onClose={() => setWhatsappOpen(false)} label="WhatsApp enquiry">
          <h3 className="font-display text-2xl font-extrabold text-navy">WhatsApp Enquiry</h3>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Chat directly with The Eminence Institute on WhatsApp at +91 82402 15962. Your message is
            ready below.
          </p>
          <p className="mt-4 rounded-2xl bg-mist p-5 font-semibold leading-relaxed text-ink ring-1 ring-border">{whatsappMessage}</p>
          <div className="mt-5 grid gap-3 sm:flex">
            <a
              href={`https://wa.me/918240215962?text=${encodeURIComponent(whatsappMessage)}`}
              target="_blank" rel="noreferrer"
              className="grid min-h-[50px] flex-1 place-items-center rounded-full bg-[#0D9488] font-display font-extrabold text-navy"
            >
              <span className="inline-flex items-center gap-2"><WhatsAppIcon /> Open WhatsApp</span>
            </a>
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(whatsappMessage);
                  setCopied(true);
                } catch {}
              }}
              className="min-h-[50px] flex-1 rounded-full font-display font-extrabold text-navy ring-2 ring-[#0D9488]"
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
        <button onClick={onClose} aria-label="Close" className="absolute right-5 top-5 grid h-10 w-10 place-items-center rounded-full bg-mist font-extrabold text-navy ring-1 ring-border">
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
    target: "JEE Main",
    centre: "Kumarpara centre",
    batch: "Evening (to confirm)",
    contact: "WhatsApp",
    payment: "UPI",
    question: "",
  });
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState("");
  const [reference, setReference] = useState("");

  useEffect(() => {
    if (preselected) setCourseId(preselected.id);
  }, [preselected]);

  const course = courses.find((c) => c.id === courseId) ?? courses[0];
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm({ ...form, [k]: e.target.value });
    if (error) setError("");
  };

  const next = () => {
    if (step === 1 && !form.student.trim()) return setError("Please enter the student's full name.");
    if (step === 2) {
      if (!/^[6-9]\d{9}$/.test(form.phone.replace(/[\s-]/g, "").replace(/^\+91/, "")))
        return setError("Please enter a valid 10-digit Indian mobile number for batch and fee details.");
      if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) return setError("That email looks incomplete. Please check it, or leave it blank.");
    }
    if (step === 4 && !agreed)
      return setError("Please tick the confirmation so it is clear no payment is being taken online today.");
    setError("");
    if (step === 4) {
      setReference(`EI-${new Date().getFullYear()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`);
    }
    setStep(Math.min(step + 1, 5));
  };

  const reset = () => {
    setStep(0);
    setReference("");
    setAgreed(false);
    setError("");
  };

  const inputCls =
    "min-h-[52px] w-full rounded-xl border border-border bg-white px-4 font-semibold text-ink outline-none transition placeholder:font-medium placeholder:text-muted/70 focus:border-cyanx focus:ring-2 focus:ring-cyanx/25";
  const labelCls = "mb-1.5 block text-sm font-bold text-navy";
  const helpCls = "mt-1.5 text-xs font-medium leading-relaxed text-muted";
  const stepLabels = ["Course", "Student", "Guardian", "Preferences", "Review"];
  const whatsappText = `Hello Abir Sir, I completed the The Eminence Institute admission enquiry for ${form.student || "my child"} (${course.title}, ${form.klass}, target ${form.target}, centre ${form.centre}). Reference: ${reference || "to be generated"}. Please share batch timing and fee details.`;

  if (step === 5) {
    return (
      <div className="fade-up rounded-3xl bg-white p-5 text-center text-ink sm:p-8">
        <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-tealx/15 text-4xl text-tealx" aria-hidden="true">✓</div>
        <p className="mt-5 text-xs font-bold uppercase tracking-[0.22em] text-tealx">Admission enquiry confirmed · No payment taken today</p>
        <h3 className="mt-2 font-display text-3xl font-extrabold text-navy">You&apos;re on the list, {form.student.split(" ")[0] || "student"}!</h3>
        <p className="mx-auto mt-3 max-w-lg text-muted">
          Admission enquiry for <strong className="text-ink">{form.student}</strong> — {course.title} at {form.centre}.
          Amount due today: <strong className="text-ink">₹0</strong>.
        </p>
        <p className="mt-4 inline-block rounded-full bg-mist px-5 py-2 font-display font-extrabold text-navy ring-1 ring-border">
          Reference: {reference}
        </p>
        <ol className="mx-auto mt-7 grid max-w-2xl gap-3 text-left sm:grid-cols-3">
          {[
            ["1 · We confirm", "Abir Sir's team confirms batch timing and the real fee on your preferred contact method."],
            ["2 · Visit the institute", "Attend at Kumarpara near Auxilium Convent School, or join online if confirmed for your batch."],
            ["3 · Start Physics", "Get notes, chapter plan and doubt support from your first class."],
          ].map(([title, text]) => (
            <li key={title} className="rounded-2xl bg-mist p-4 ring-1 ring-border">
              <span className="font-display text-sm font-extrabold text-navy">{title}</span>
              <span className="mt-1 block text-sm leading-relaxed text-muted">{text}</span>
            </li>
          ))}
        </ol>
        <p className="mx-auto mt-5 max-w-md text-sm leading-relaxed text-muted">
          Send this enquiry on WhatsApp below and Abir Sir will confirm your batch timing and fee.
        </p>
        <div className="mt-7 grid gap-3 sm:flex sm:justify-center">
          <a
            href={`https://wa.me/918240215962?text=${encodeURIComponent(whatsappText)}`}
            target="_blank"
            rel="noreferrer"
            className="grid min-h-[52px] place-items-center rounded-full bg-[#0D9488] px-7 font-display font-extrabold text-white"
          >
            <span className="inline-flex items-center gap-2"><WhatsAppIcon /> Send enquiry on WhatsApp</span>
          </a>
          <button onClick={reset} className="min-h-[52px] rounded-full px-7 font-display font-extrabold text-navy ring-2 ring-navy">
            Buy another course
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="scroll-mb-40 rounded-3xl bg-white p-4 pb-6 text-ink ring-1 ring-border sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-cyanx">Admission enquiry</p>
        <p className="shrink-0 rounded-full bg-mist px-3 py-1 text-xs font-extrabold text-navy ring-1 ring-border">Step {step + 1} of 5</p>
      </div>
      <ol className="mt-4 flex items-start gap-1.5" aria-label={`Step ${step + 1} of 5: ${stepLabels[step]}`}>
        {stepLabels.map((label, i) => (
          <li key={label} className="flex-1">
            <button
              type="button"
              disabled={i >= step}
              onClick={() => i < step && setStep(i)}
              aria-current={i === step ? "step" : undefined}
              aria-label={i < step ? `Go back to ${label}` : label}
              className="block w-full text-left disabled:cursor-default"
            >
              <span className={`block h-2 rounded-full transition ${i <= step ? "bg-amberx" : "bg-border"}`} />
              <span className={`mt-1.5 block text-[9px] font-bold uppercase leading-tight tracking-wide min-[420px]:text-[11px] ${i === step ? "text-navy" : "text-muted"}`}>{label}</span>
            </button>
          </li>
        ))}
      </ol>

      {step > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-mist px-4 py-3 ring-1 ring-border">
          <p className="text-sm font-semibold text-muted">
            Selected course <span className="block font-display text-base font-extrabold text-navy sm:inline">{course.title}</span>
            <span className="block text-xs font-bold text-tealx sm:inline"> · ₹{course.fee.toLocaleString("en-IN")}/month indicative</span>
          </p>
          <button type="button" onClick={() => setStep(0)} className="min-h-[40px] rounded-full px-4 text-sm font-extrabold text-navy ring-1 ring-border transition hover:ring-cyanx">Change</button>
        </div>
      )}

      {step === 0 && (
        <fieldset className="mt-5">
          <legend className="font-display text-xl font-extrabold text-navy">1. Choose a course</legend>
          <p className="mt-1 text-sm text-muted">Tap a course to select it. Batch timing is confirmed by Abir Sir.</p>
          <div className="mt-3 divide-y divide-border overflow-hidden rounded-2xl ring-1 ring-border">
            {courses.map((c) => (
              <label
                key={c.id}
                className={`block cursor-pointer px-4 py-3 transition ${courseId === c.id ? "bg-navy text-white" : "bg-white hover:bg-mist"}`}
              >
                <input type="radio" name="course" value={c.id} checked={courseId === c.id} onChange={() => setCourseId(c.id)} className="sr-only" />
                <span className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider" style={{ color: c.accent }}>{c.category} · {c.klass}</span>
                  <span aria-hidden="true" className={`grid h-6 w-6 place-items-center rounded-full text-xs font-extrabold ${courseId === c.id ? "bg-amberx text-navy" : "bg-mist text-muted ring-1 ring-border"}`}>{courseId === c.id ? "✓" : ""}</span>
                </span>
                <span className="mt-1.5 block font-display font-extrabold leading-snug">{c.title}</span>
                <span className={`mt-0.5 block text-xs font-bold ${courseId === c.id ? "text-amberx" : "text-tealx"}`}>₹{c.fee.toLocaleString("en-IN")}/month indicative · final fee confirmed by Abir Sir</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {step === 1 && (
        <div className="mt-5">
          <h3 className="font-display text-xl font-extrabold text-navy">2. Student details</h3>
          <p className="mt-1.5 text-sm text-muted">Only the student name is required in this step. Your details help Sir suggest the right batch.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div><label className={labelCls} htmlFor="student">Student full name *</label><input id="student" className={inputCls} value={form.student} onChange={set("student")} autoComplete="name" placeholder="e.g. Aarav Sharma" /></div>
            <div>
              <label className={labelCls} htmlFor="klass">Current class</label>
              <select id="klass" className={inputCls} value={form.klass} onChange={set("klass")}>
                {["Class VII", "Class VIII", "Class IX", "Class X", "Class XI", "Class XII", "Dropper"].map((k) => <option key={k}>{k}</option>)}
              </select>
            </div>
            <div><label className={labelCls} htmlFor="school">School name (optional)</label><input id="school" className={inputCls} value={form.school} onChange={set("school")} placeholder="Helps Sir match your board pace" /></div>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="mt-5">
          <h3 className="font-display text-xl font-extrabold text-navy">3. Parent / guardian contact details</h3>
          <p className="mt-1.5 text-sm text-muted">A mobile number is required so batch and fee details can be shared.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div><label className={labelCls} htmlFor="guardian">Parent / guardian name</label><input id="guardian" className={inputCls} value={form.guardian} onChange={set("guardian")} autoComplete="name" placeholder="Optional" /></div>
            <div><label className={labelCls} htmlFor="phone">Mobile number *</label><input id="phone" className={inputCls} value={form.phone} onChange={set("phone")} inputMode="tel" autoComplete="tel" placeholder="10-digit mobile" aria-describedby="phone-help" /><p id="phone-help" className={helpCls}>Used for batch timing, fee and admission updates.</p></div>
            <div><label className={labelCls} htmlFor="email">Email</label><input id="email" className={inputCls} value={form.email} onChange={set("email")} type="email" autoComplete="email" placeholder="Optional" /></div>
            <div><label className={labelCls} htmlFor="contactMethod">Preferred contact method</label><select id="contactMethod" className={inputCls} value={form.contact} onChange={set("contact")}>{["WhatsApp", "Phone call", "Email"].map((k) => <option key={k}>{k}</option>)}</select><p className={helpCls}>Fastest: WhatsApp on +91 82402 15962.</p></div>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="mt-5">
          <h3 className="font-display text-xl font-extrabold text-navy">4. Preferences or a question</h3>
          <p className="mt-1.5 text-sm text-muted">Tell us the goal and centre — exact batch timing is confirmed after enquiry.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls} htmlFor="target">Target examination</label>
              <select id="target" className={inputCls} value={form.target} onChange={set("target")}>
                {["JEE Main", "NEET", "ICSE Board", "ISC Board", "CBSE Board", "Foundation"].map((k) => <option key={k}>{k}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls} htmlFor="centre">Preferred mode</label>
              <select id="centre" className={inputCls} value={form.centre} onChange={set("centre")}>
                {["Kumarpara centre", "Online classes (to confirm)"].map((k) => <option key={k}>{k}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls} htmlFor="batch">Preferred batch</label>
              <select id="batch" className={inputCls} value={form.batch} onChange={set("batch")}>
                {["Morning (to confirm)", "Evening (to confirm)", "Weekend (to confirm)", "Any"].map((k) => <option key={k}>{k}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2"><label className={labelCls} htmlFor="question">Your question (optional)</label><textarea id="question" className={`${inputCls} min-h-[96px] py-3`} value={form.question} onChange={(e)=>{setForm({...form,question:e.target.value}); if(error)setError("");}} placeholder="Ask about batches, boards, online classes or anything else" /></div>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="mt-5">
          <h3 className="font-display text-xl font-extrabold text-navy">5. Review and confirm</h3>
          <p className="mt-1.5 text-sm text-muted">Review your enquiry before confirming. No payment is charged online today.</p>
          <div className="mt-4">
            <dl className="grid content-start gap-x-5 gap-y-1 sm:grid-cols-2">
              {[
                ["Course", course.title],
                ["Student", form.student || "—"],
                ["Guardian", form.guardian || "—"],
                ["Mobile", form.phone || "—"],
                ["Email", form.email || "—"],
                ["Class", form.klass],
                ["Target", form.target],
                ["Mode", form.centre],
                ["Batch preference", form.batch],
                ["Contact via", form.contact],
                ["Question", form.question || "—"],
              ].map(([k, v]) => (
                <div key={k} className="border-b border-border px-1 py-2.5">
                  <dt className="text-xs font-bold uppercase tracking-wider text-muted">{k}</dt>
                  <dd className="mt-0.5 break-words font-bold text-ink">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-4 rounded-2xl bg-mist p-4 ring-1 ring-border">
              <h4 className="font-display font-extrabold text-navy">Order summary</h4>
              <dl className="mt-4 space-y-3 text-sm font-semibold">
                <div className="flex justify-between gap-4"><dt className="text-muted">{course.title} (indicative fee)</dt><dd className="text-right text-ink">₹{course.fee.toLocaleString("en-IN")}/month</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-muted">Admission enquiry</dt><dd className="text-tealx">Free</dd></div>
                <div className="flex justify-between gap-4 border-t border-border pt-3 font-display text-base font-extrabold text-navy"><dt>Due today</dt><dd>₹0</dd></div>
              </dl>
              <fieldset className="mt-5">
                <legend className="text-sm font-bold text-navy">How would you like to pay later?</legend>
                <div className="mt-2.5 grid gap-2">
                  {["UPI", "Card", "Cash at centre"].map((method) => (
                    <label key={method} className={`flex min-h-[46px] cursor-pointer items-center gap-3 rounded-xl border px-3.5 text-sm font-bold transition ${form.payment === method ? "border-navy bg-white text-navy" : "border-border bg-white/70 text-muted hover:border-cyanx"}`}>
                      <input type="radio" name="payment" value={method} checked={form.payment === method} onChange={set("payment")} className="h-4 w-4 accent-[#1D4ED8]" />
                      {method}
                    </label>
                  ))}
                </div>
              </fieldset>
              <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl bg-white p-3.5 text-sm font-semibold leading-relaxed text-ink ring-1 ring-border">
                <input type="checkbox" checked={agreed} onChange={(e) => { setAgreed(e.target.checked); if (error) setError(""); }} className="mt-1 h-4 w-4 shrink-0 accent-[#1D4ED8]" />
                I understand no payment is taken online now, and the fee will be confirmed by Abir Sir.
              </label>
            </div>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-5 rounded-2xl bg-red-50 px-4 py-3 font-semibold text-red-700 ring-1 ring-red-200">
          {error}
        </p>
      )}

      <div className="sticky bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-20 mt-7 flex flex-col-reverse gap-3 rounded-2xl bg-white p-2 shadow-[0_-8px_30px_rgba(15,23,42,0.18)] ring-1 ring-border sm:flex-row lg:static lg:bg-transparent lg:p-0 lg:shadow-none lg:ring-0">
        {step > 0 && (
          <button onClick={() => { setError(""); setStep(step - 1); }} className="min-h-[52px] rounded-full px-6 font-display font-extrabold text-navy ring-2 ring-navy">
            ← Back
          </button>
        )}
        <button onClick={next} className="min-h-[52px] flex-1 rounded-full bg-amberx font-display font-extrabold text-navy transition hover:brightness-110">
          {step === 0 ? "Continue with this course →" : step === 4 ? "Confirm admission enquiry · Pay ₹0" : "Continue →"}
        </button>
      </div>
      <p className="mb-1 mt-3 text-center text-xs font-semibold text-muted">Enquiry only — no payment online today · Indicative fee & batch confirmed by Abir Sir</p>
    </div>
  );
}
