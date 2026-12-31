"use client";
import { useEffect, useState } from "react";
import { courses, faqs, googleReviews } from "@/lib/data";
import Copyright from "@/components/Copyright";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Badge } from "@astryxdesign/core/Badge";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Selector } from "@astryxdesign/core/Selector";
import { Divider } from "@astryxdesign/core/Divider";
import { ProjectileLab } from "@/components/physics/ProjectileLab";
import Link from "next/link";
import CourseRail from "@/components/CourseRail";

/* Eminence premium redesign, implemented live 28 Dec 2026 on user approval.
   Mobile bottom navigation feature kept the same as the previous live site
   (Home / Courses / raised Enroll / Mock Test / WhatsApp), per user direction;
   28 Dec evening it was restyled to the same premium theme as the whole
   website and rebuilt with Astryx Button components (Astryx has no bottom
   tab-bar component — its MobileNav is a slide-out drawer).
   Presentation only: no backend, auth, mock-test, API or data contract changed.
   Honesty rules from the first redesign prompt still apply:
   - "100+ students" is unverified, so it is NOT shown (see OWNER_QUESTIONS.md).
   - No DPP / learning-resource feature exists in this repo, so none is claimed.
   - Classroom/teacher photos look AI-generated, so no photo gallery is shown.
   - Fees, phone, address, hours and rating are the existing site figures. */

const PHONE = "+91 82402 15962";
const WA_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "918240215962";
const WA = `https://wa.me/${WA_NUMBER}`;
const WA_TEXT = `${WA}?text=${encodeURIComponent("Hello Abir Sir, please share batch and fee details.")}`;
const ADDRESS = "128 Nalta Mahajati Road, Kumarpara Bazar Rd (near Auxilium Convent School), Kolkata 700028";
const HOURS = [
  ["Monday", "3:00–10:30 PM"], ["Tuesday", "2:30–9:00 PM"], ["Wednesday", "3:00–10:00 PM"],
  ["Thursday", "2:30–10:30 PM"], ["Friday", "3:00–10:30 PM"], ["Saturday", "3:00–10:00 PM"], ["Sunday", "Closed"],
] as const;
const NAV = [
  ["About", "#about"], ["Courses", "#courses"], ["Abir Sir", "#abir-sir"],
  ["Results", "#results"], ["Physics Lab", "/courses"], ["Digital", "#digital"], ["FAQ", "#faq"], ["Contact", "#contact"],
] as const;

const ink = "text-[#111111]";
const sub = "text-[#6E6E73]";
const accent = "text-[#0071E3]";

function WhatsAppIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.6-6.1c-.3-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4 0-.5.2-.8l.5-.6c.1-.2.1-.4 0-.5l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.9.9-1.1 2.2-.2 3.9a11.6 11.6 0 0 0 4.5 4c1.7.8 2.3.9 3.1.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2 0-.1-.2-.2-.4-.3z"/>
    </svg>
  );
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className={`text-sm font-semibold uppercase tracking-[0.18em] ${accent}`}>{children}</p>;
}
function H2({ children }: { children: React.ReactNode }) {
  return <h2 className={`mt-3 text-[clamp(1.9rem,8vw,2.25rem)] font-bold leading-[1.1] tracking-tight sm:text-5xl ${ink}`}>{children}</h2>;
}
function Wrap({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-6xl px-5 sm:px-8 ${className}`}>{children}</div>;
}

/* Hairline-style static physics figures: projectile, wave, prism.
   Pure SVG, no animation, reduced-motion safe by construction. */
function Projectile() {
  return (
    <svg viewBox="0 0 360 200" className="w-full" role="img" aria-label="Projectile motion trajectory">
      <line x1="24" y1="172" x2="340" y2="172" stroke="#D2D2D7" strokeWidth="1.5" />
      <line x1="24" y1="172" x2="24" y2="24" stroke="#D2D2D7" strokeWidth="1.5" />
      <path d="M24 172 Q 182 -40 330 172" fill="none" stroke="#0071E3" strokeWidth="2.5" />
      <path d="M24 172 Q 140 30 250 172" fill="none" stroke="#111111" strokeWidth="1.5" strokeDasharray="5 5" />
      {[70, 130, 190, 250].map((x) => {
        const t = (x - 24) / 306;
        const y = 172 - 424 * t * (1 - t) * 1.0;
        return <circle key={x} cx={x} cy={Math.max(28, y)} r="4" fill="#111111" />;
      })}
      <text x="286" y="60" fontSize="13" fill="#6E6E73" fontFamily="ui-monospace, monospace">y = x tanθ − gx²/2u²cos²θ</text>
    </svg>
  );
}
function Wave() {
  return (
    <svg viewBox="0 0 360 200" className="w-full" role="img" aria-label="Wave motion">
      <line x1="16" y1="100" x2="344" y2="100" stroke="#D2D2D7" strokeWidth="1.5" />
      <path d="M16 100 C 56 20, 96 20, 136 100 C 176 180, 216 180, 256 100 C 296 20, 326 30, 344 78" fill="none" stroke="#0071E3" strokeWidth="2.5" />
      <path d="M16 100 C 56 55, 96 55, 136 100 C 176 145, 216 145, 256 100 C 296 55, 326 62, 344 88" fill="none" stroke="#111111" strokeWidth="1.5" strokeDasharray="5 5" />
      <text x="252" y="182" fontSize="13" fill="#6E6E73" fontFamily="ui-monospace, monospace">v = fλ</text>
    </svg>
  );
}
function Prism() {
  return (
    <svg viewBox="0 0 360 200" className="w-full" role="img" aria-label="Light refracting through a prism">
      <line x1="10" y1="138" x2="138" y2="104" stroke="#111111" strokeWidth="2" />
      <polygon points="180,28 118,168 242,168" fill="#FFFFFF" stroke="#111111" strokeWidth="2" />
      <line x1="138" y1="104" x2="218" y2="92" stroke="#6E6E73" strokeWidth="1.5" strokeDasharray="4 4" />
      <line x1="218" y1="92" x2="348" y2="48" stroke="#B45309" strokeWidth="2.5" />
      <line x1="218" y1="96" x2="348" y2="80" stroke="#F59E0B" strokeWidth="2.5" />
      <line x1="218" y1="100" x2="348" y2="112" stroke="#0071E3" strokeWidth="2.5" />
      <line x1="218" y1="104" x2="348" y2="144" stroke="#0D9488" strokeWidth="2.5" />
    </svg>
  );
}

export default function Site() {
  const [activeSection, setActiveSection] = useState("home");
  useEffect(() => {
    const ids = ["home", "courses"];
    const observer = new IntersectionObserver(
      (entries) => { entries.forEach((e) => { if (e.isIntersecting) setActiveSection(e.target.id); }); },
      { rootMargin: "-40% 0px -55% 0px" }
    );
    ids.forEach((id) => { const el = document.getElementById(id); if (el) observer.observe(el); });
    return () => observer.disconnect();
  }, []);
  const [showMap, setShowMap] = useState(false);
  const [name, setName] = useState("");
  const [klass, setKlass] = useState("Class XI");
  const [message, setMessage] = useState("");
  const enquiryHref = `${WA}?text=${encodeURIComponent(`Hello Abir Sir, I am ${name || "a parent/student"}. Class: ${klass}. ${message || "Please share batch and fee details."}`)}`;
  const jsonLd = {
    "@context": "https://schema.org", "@type": "LocalBusiness", name: "The Eminence Institute",
    url: "https://eminence-institute.pages.dev/", telephone: "+918240215962",
    address: { "@type": "PostalAddress", streetAddress: "128 Nalta Mahajati Road, Kumarpara Bazar Rd", addressLocality: "Kolkata", postalCode: "700028", addressCountry: "IN" },
    aggregateRating: { "@type": "AggregateRating", ratingValue: "4.8", reviewCount: "63" },
  };

  return (
    <div className="min-h-screen bg-white font-sans text-base text-[#111111] antialiased">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* 01 Header */}
      <header className="sticky top-0 z-50 border-b border-[#D2D2D7] bg-white">
        <Wrap className="flex items-center justify-between gap-4 py-3">
          <a href="#home" aria-label="The Eminence Institute home" className="inline-flex min-h-[44px] items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/eminence-logo-black-v2.svg" alt="The Eminence Institute" width={640} height={153} loading="eager" fetchPriority="high" decoding="async" className="h-11 w-auto max-w-[72vw] shrink-0 object-contain sm:h-12" />
          </a>
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
            {NAV.map(([label, href]) => (
              <a key={href} href={href} className="inline-flex min-h-[44px] items-center rounded-full px-3.5 text-[15px] font-medium text-[#111111] hover:bg-[#F5F5F7]">{label}</a>
            ))}
          </nav>
          <div className="hidden items-center gap-2 lg:flex">
            <Button label="Join Eminence" href="#enquiry" variant="primary" size="lg" className="min-h-[44px] rounded-full px-5" />
          </div>
        </Wrap>
      </header>

      <main>
        {/* 02 Hero */}
        <section id="home" className="bg-white">
          <Wrap className="py-12 text-center sm:py-24 lg:py-32">
            <Eyebrow>The Eminence Institute · Kumarpara, Kolkata</Eyebrow>
            <h1 className="mx-auto mt-5 max-w-4xl text-[clamp(2.45rem,11vw,3rem)] font-bold leading-[1.05] tracking-tight sm:text-7xl">Physics, understood differently.</h1>
            <p className={`mx-auto mt-6 max-w-2xl text-xl leading-relaxed sm:text-2xl ${sub}`}>
              Build a stronger foundation in Physics through concept-driven classroom learning, structured practice and expert guidance.
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <Button label="WhatsApp Enquiry" href={`${WA}?text=${encodeURIComponent("Hello Abir Sir, please share batch and fee details for Class VII-XII / JEE Main / NEET Physics.")}`} target="_blank" rel="noreferrer" variant="primary" size="lg" className="min-h-[52px] w-full rounded-full px-7 text-[17px] sm:w-auto" />
              <Button label="Start Mock Test" href="/mock-test" variant="secondary" size="lg" className="min-h-[52px] w-full rounded-full px-7 text-[17px] sm:w-auto" />
            </div>
            <div className="mx-auto mt-10 max-w-xl rounded-3xl border border-slate-200 bg-amber-50/40 p-4 text-left sm:p-5">
              <p className="mb-3 flex items-baseline justify-between gap-3">
                <span className="font-bold tracking-tight">Try it: projectile motion</span>
                <Link href="/courses" className="shrink-0 font-semibold text-[#0071E3] hover:underline">Physics Lab →</Link>
              </p>
              <ProjectileLab compact />
            </div>
            <dl className="mx-auto mt-10 grid sm:mt-16 max-w-3xl grid-cols-2 gap-y-10 border-t border-[#D2D2D7] pt-10 text-left sm:grid-cols-4">
              {[["VII–XII", "School Physics"], ["JEE Main", "Physics preparation"], ["NEET", "Physics preparation"], ["4.8 / 5", "63 Google reviews"]].map(([v, l]) => (
                <div key={l} className="px-2 text-center">
                  <dt className="sr-only">{l}</dt>
                  <dd className="text-3xl font-bold tracking-tight">{v}</dd>
                  <dd className={`mt-1 text-sm ${sub}`}>{l}</dd>
                </div>
              ))}
            </dl>
            <p className={`mt-10 text-[15px] ${sub}`}>ICSE · ISC · CBSE · Near Auxilium Convent School · {ADDRESS}</p>
          </Wrap>
        </section>

        {/* 03 About */}
        <section id="about" className="bg-[#F5F5F7]">
          <Wrap className="grid gap-10 py-12 sm:py-24 lg:grid-cols-2 lg:gap-20">
            <div>
              <Eyebrow>About Eminence</Eyebrow>
              <H2>Where concepts come before formulas.</H2>
            </div>
            <div className="space-y-5 text-lg leading-relaxed text-[#333336]">
              <p>At Eminence, Physics is taught as a subject to understand, question and explore — not simply memorise.</p>
              <p>Our teaching approach combines conceptual explanations, classroom interaction, numerical problem-solving and regular practice to help students build lasting academic confidence.</p>
              <p>The classroom in Kumarpara is the foundation. Digital tools now support that classroom — they do not replace it.</p>
            </div>
          </Wrap>
        </section>

        {/* 04 Teacher */}
        <section id="abir-sir" className="bg-white">
          <Wrap className="py-12 sm:py-24">
            <Eyebrow>Your teacher</Eyebrow>
            <div className="mt-3 grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
              <div>
                <h2 className="text-5xl font-bold leading-[1.05] tracking-tight sm:text-6xl">Abir Sir</h2>
                <p className={`mt-4 text-lg ${sub}`}>Abir Sengupta · Physics, Classes VII–XII</p>
                <p className="mt-6 font-mono text-sm text-[#6E6E73]">5+ years teaching · ICSE / ISC / CBSE · JEE Main · NEET</p>
                <Button label="WhatsApp Abir Sir" href={WA_TEXT} target="_blank" rel="noreferrer" variant="primary" size="lg" className="mt-8 min-h-[52px] rounded-full px-7 text-[17px]" />
              </div>
              <div className="space-y-5 border-t border-[#D2D2D7] pt-8 text-lg leading-relaxed text-[#333336] lg:border-l lg:border-t-0 lg:pl-14 lg:pt-0">
                <p className="text-2xl font-semibold leading-snug tracking-tight text-[#111111]">Understand the concept first. Then derive it, practise it, and test it.</p>
                <p>Classes focus on intuition before formulas, derivations students can reproduce on their own, graded numerical practice and doubt-solving in every batch.</p>
                <p>Admission, batch allocation and the final fee are confirmed personally by Abir Sir — a parent can always call or WhatsApp {PHONE} and speak to the teacher directly.</p>
              </div>
            </div>
          </Wrap>
        </section>

        {/* 05 Courses */}
        <section id="courses" className="bg-[#F5F5F7]">
          <Wrap className="py-12 sm:py-24">
            <Eyebrow>Courses and fees</Eyebrow>
            <H2>Choose your class. Know your fee.</H2>
            <p className={`mt-5 max-w-2xl text-lg leading-relaxed ${sub}`}>
              Monthly fee plus a one-time ₹500 admission fee, shown on every course. The final fee and batch timing are confirmed by Abir Sir before admission.
            </p>
            <div className="mt-8 sm:mt-12"><CourseRail /></div>
          </Wrap>
        </section>

        {/* 06 Methodology */}
        <section className="bg-white">
          <Wrap className="py-12 sm:py-24">
            <Eyebrow>Teaching methodology</Eyebrow>
            <H2>Understand. Practise. Improve.</H2>
            <ol className="mt-8 grid gap-8 sm:mt-14 sm:gap-10 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ["01", "Conceptual understanding", "Real-world intuition before any formula, so the idea stays."],
                ["02", "Guided problem-solving", "Derivations and numericals worked through with the teacher."],
                ["03", "Daily practice", "Graded problem sets and MCQ practice between classes."],
                ["04", "Regular assessment", "Tests, error logs and revision cycles that close the gaps."],
              ].map(([n, t, d]) => (
                <li key={n} className="border-t-2 border-[#111111] pt-6">
                  <p className="font-mono text-sm font-semibold text-[#0071E3]">{n}</p>
                  <h3 className="mt-3 text-xl font-bold tracking-tight">{t}</h3>
                  <p className={`mt-2 leading-relaxed ${sub}`}>{d}</p>
                </li>
              ))}
            </ol>
          </Wrap>
        </section>

        {/* 07 Physics visualisation */}
        <section className="bg-[#111111] text-white">
          <Wrap className="py-12 sm:py-24">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#7FB8F0]">Physics, visualised</p>
            <h2 className="mt-3 max-w-2xl text-[clamp(1.9rem,8vw,2.25rem)] font-bold leading-[1.1] tracking-tight sm:text-5xl">See the idea before you solve it.</h2>
            <div className="mt-8 grid gap-5 sm:mt-12 md:grid-cols-3">
              {[
                ["Projectile motion", <Projectile key="p" />],
                ["Wave motion", <Wave key="w" />],
                ["Optics — the prism", <Prism key="o" />],
              ].map(([label, fig]) => (
                <Card key={label as string} className="rounded-3xl p-5 sm:p-6"><figure>
                  {fig as React.ReactNode}
                  <figcaption className="mt-4 text-[15px] font-semibold text-[#111111]">{label as string}</figcaption></figure></Card>
              ))}
            </div>
          </Wrap>
        </section>

        {/* 08 Achievements + 10 Reviews */}
        <section id="results" className="bg-white">
          <Wrap className="py-12 sm:py-24">
            <Eyebrow>Results and reviews</Eyebrow>
            <H2>4.8 from 63 Google reviews.</H2>
            <div className="mt-8 grid gap-5 sm:mt-12 md:grid-cols-2">
              <Card variant="muted" className="rounded-3xl p-6 sm:p-8"><article>
                <p className="font-mono text-sm font-semibold text-[#6E6E73]">ICSE 2024 · Physics</p>
                <p className="mt-3 text-6xl font-bold tracking-tight">94</p>
                <p className="mt-2 text-lg font-semibold">Shaili Das · Physics</p></article></Card>
              <Card variant="muted" className="rounded-3xl p-6 sm:p-8"><article>
                <p className="font-mono text-sm font-semibold text-[#6E6E73]">CBSE XII 2026 · Physics</p>
                <p className="mt-3 text-6xl font-bold tracking-tight">92</p>
                <p className="mt-2 text-lg font-semibold">Physics</p></article></Card>
            </div>
            <ul className="mt-8 grid gap-8 sm:mt-14 sm:gap-10 md:grid-cols-3">
              {googleReviews.map((r) => (
                <li key={r.name}>
                  <blockquote className="text-xl font-medium leading-relaxed tracking-tight">“{r.text}”</blockquote>
                  <p className="mt-4 font-semibold">{r.name}</p>
                  <p className={sub}>Google review</p>
                </li>
              ))}
            </ul>
            <a href="https://www.google.com/maps/search/?api=1&query=The+Eminence+Institute+128+Nalta+Mahajati+Road+Kumarpara+Kolkata+700028" target="_blank" rel="noreferrer"
               className="mt-10 inline-flex min-h-[48px] items-center font-semibold text-[#0071E3] hover:underline">Read reviews on Google <span aria-hidden="true">&nbsp;→</span></a>
          </Wrap>
        </section>

        {/* 11 Digital ecosystem — verified features only */}
        <section id="digital" className="bg-[#F5F5F7]">
          <Wrap className="py-12 sm:py-24">
            <Eyebrow>Digital learning</Eyebrow>
            <H2>Your learning, beyond the classroom.</H2>
            <p className={`mt-5 max-w-2xl text-lg leading-relaxed ${sub}`}>
              Eminence is expanding the learning experience through digital tools designed to support classroom education and consistent practice.
            </p>
            <div className="mt-8 grid gap-5 sm:mt-12 md:grid-cols-3">
              {[
                ["Online mock tests", "Enrolled students attempt timed, examination-style tests online and submit in one sitting."],
                ["Instant scorecard", "Subject-wise scores, correct and wrong counts, rank and leaderboard as soon as the test is submitted."],
                ["Teacher-set papers", "Abir Sir uploads each paper with its answer key and publishes it to the batch from the admin portal."],
              ].map(([t, d]) => (
                <Card key={t} className="rounded-3xl p-6 sm:p-8"><article>
                  <h3 className="text-[22px] font-bold tracking-tight">{t}</h3>
                  <p className={`mt-3 leading-relaxed ${sub}`}>{d}</p></article></Card>
              ))}
            </div>
            <Button label="Student login" href="/login" variant="primary" size="lg" className="mt-10 min-h-[52px] rounded-full px-7 text-[17px]" />
            <p className={`mt-4 text-[15px] ${sub}`}>For enrolled Eminence students. New here? Ask Abir Sir on WhatsApp first.</p>
          </Wrap>
        </section>

        {/* 12 FAQ */}
        <section id="faq" className="bg-white">
          <Wrap className="max-w-4xl py-12 sm:py-24">
            <Eyebrow>FAQ</Eyebrow>
            <H2>Questions, answered.</H2>
            <div className="mt-10 divide-y divide-[#D2D2D7] border-y border-[#D2D2D7]">
              {faqs.map((f) => (
                <Collapsible key={f.q} defaultIsOpen={false} trigger={<span className="flex min-h-[56px] items-center text-left text-[17px] font-semibold">{f.q}</span>}>
                  <p className={`pb-6 leading-relaxed ${sub}`}>{f.a}</p>
                </Collapsible>
              ))}
            </div>
          </Wrap>
        </section>

        {/* 13 Enquiry + 14 Contact */}
        <section id="contact" className="bg-[#F5F5F7]">
          <Wrap className="grid gap-10 py-12 sm:py-24 lg:grid-cols-2 lg:gap-20">
            <div>
              <Eyebrow>Admission enquiry</Eyebrow>
              <H2>Start with a message.</H2>
              <Card className="mt-10 rounded-3xl p-6 sm:p-8">
              <form id="enquiry" className="space-y-5"
                    onSubmit={(e) => { e.preventDefault(); window.open(enquiryHref, "_blank", "noreferrer"); }}>
                <p className={sub}>This opens WhatsApp with your message ready. Nothing is sent until you press send there.</p>
                <TextInput label="Name" value={name} onChange={(v) => setName(v)} autoComplete="name" size="lg" />
                <Selector label="Class" value={klass} onChange={(v) => setKlass(v)} size="lg"
                          options={["Class VII", "Class VIII", "Class IX", "Class X", "Class XI", "Class XII", "JEE Main", "NEET"]} />
                <TextArea label="Message" value={message} onChange={(v) => setMessage(v)} rows={3}
                          placeholder="Please share batch and fee details." size="lg" />
                <Divider />
                <Button label="Send on WhatsApp" type="submit" variant="primary" size="lg" className="min-h-[52px] w-full rounded-full px-7 text-[17px]" />
              </form>
              </Card>
            </div>
            <div>
              <Eyebrow>Visit us</Eyebrow>
              <h2 className="mt-3 text-[clamp(1.9rem,8vw,2.25rem)] font-bold leading-[1.1] tracking-tight sm:text-5xl">Kumarpara, Kolkata.</h2>
              <address className="mt-8 not-italic text-lg leading-relaxed">
                <p className="font-bold">The Eminence Institute</p>
                <p className={`mt-1 ${sub}`}>{ADDRESS}</p>
                <p className="mt-4">Call or WhatsApp{" "}
                  <a href="tel:+918240215962" className="inline-flex min-h-[44px] items-center font-semibold text-[#0071E3] hover:underline">{PHONE}</a>
                </p>
              </address>
              <h3 className="mt-10 text-xl font-bold tracking-tight">Hours</h3>
              <table className="mt-3 w-full max-w-md border-collapse">
                <tbody>
                  {HOURS.map(([d, h]) => (
                    <tr key={d} className="border-b border-[#D2D2D7]">
                      <th scope="row" className="py-2.5 pr-4 text-left font-medium">{d}</th>
                      <td className={`py-2.5 ${sub}`}>{h}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {showMap ? (
                <iframe title="The Eminence Institute location map, Kumarpara, Kolkata 700028"
                        src="https://www.google.com/maps?q=22.6423937%2C88.4172379&z=17&output=embed"
                        className="mt-8 h-[300px] w-full sm:mt-10 sm:h-[360px] rounded-3xl border border-[#D2D2D7]" loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
              ) : (
                <button type="button" onClick={() => setShowMap(true)}
                        className="mt-8 flex h-[300px] w-full flex-col items-center justify-center gap-2 rounded-3xl border border-[#D2D2D7] bg-white px-6 text-center sm:mt-10 sm:h-[360px]">
                  <span className="text-4xl" aria-hidden="true">⌖</span>
                  <span className="text-lg font-bold">Show location map</span>
                  <span className="text-[#6E6E73]">Tap to load Google Maps — keeps this page fast on mobile data.</span>
                </button>
              )}
              <a href="https://www.google.com/maps/dir/?api=1&destination=The+Eminence+Institute+128+Nalta+Mahajati+Road+Kumarpara+Bazar+Rd+Kolkata+700028" target="_blank" rel="noreferrer"
                 className="mt-4 inline-flex min-h-[48px] items-center font-semibold text-[#0071E3] hover:underline">Get directions on Google Maps <span aria-hidden="true">&nbsp;→</span></a>
            </div>
          </Wrap>
        </section>
      </main>

      {/* 15 Footer — bottom-nav clearance lives inside the footer itself
          (dark), so no blank white strip shows below it on mobile. */}
      <footer className="bg-[#111111] pb-[calc(6.5rem+env(safe-area-inset-bottom))] text-white lg:pb-0">
        <Wrap className="grid gap-8 py-10 md:grid-cols-3 md:py-12">
          <div>
            <span className="inline-flex rounded-2xl bg-white px-3 py-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/eminence-logo-black-v2.svg" alt="The Eminence Institute" width={640} height={153} loading="lazy" decoding="async" className="h-10 w-auto max-w-[72vw] object-contain" />
            </span>
            <p className="mt-3 leading-relaxed text-[#A1A1A6]">Physics, understood differently. Classes VII–XII in Kumarpara, with Abir Sir.</p>
          </div>
          <address className="not-italic leading-relaxed text-[#A1A1A6]">
            {ADDRESS}<br />
            <a href="tel:+918240215962" className="inline-flex min-h-[44px] items-center font-semibold text-white hover:underline">{PHONE}</a>
          </address>
          <nav aria-label="Footer" className="grid grid-cols-2 items-start gap-x-6">
            {NAV.map(([label, href]) => (
              <a key={href} href={href} className="inline-flex min-h-[44px] items-center font-medium text-white hover:underline">{label}</a>
            ))}
            <Link href="/login" className="inline-flex min-h-[44px] items-center font-medium text-white hover:underline">Student login</Link>
            <Link href="/privacy" className="inline-flex min-h-[44px] items-center font-medium text-white hover:underline">Privacy Policy</Link>
            <Link href="/terms" className="inline-flex min-h-[44px] items-center font-medium text-white hover:underline">Terms</Link>
          </nav>
        </Wrap>
        <Wrap className="border-t border-white/10 py-5">
          <Copyright className="text-sm text-[#A1A1A6]" />
        </Wrap>
      </footer>

      {/* Mobile / tablet bottom navigation — same feature as previous live site:
          Home / Courses / raised Enroll / Mock Test / WhatsApp, scroll-spy
          active state, safe-area padding, hidden on lg. Restyled 28 Dec to
          the same premium theme as the whole website (white surface,
          #D2D2D7 border, #111111 ink, #6E6E73 secondary, #0071E3 accent)
          and built with Astryx Button components. */}
      <nav aria-label="Bottom" className="bottom-nav fixed inset-x-0 bottom-0 z-50 rounded-t-[1.75rem] border-t border-[#D2D2D7] bg-white shadow-[0_-8px_30px_rgba(17,17,17,.08)] lg:hidden">
        <div className="mx-auto grid w-full max-w-xl grid-cols-5 items-end gap-1 px-1.5 pb-2 pt-2 min-[380px]:px-2">
          {[
            ["home", "#home", "⌂", "Home"],
            ["courses", "#courses", "∑", "Courses"],
          ].map(([id, href, icon, label]) => (
            <Button key={id} label={label} href={href} variant="ghost" size="lg"
                    aria-current={activeSection === id ? "page" : undefined}
                    className={`flex min-h-[56px] w-full flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5 text-[11px] font-bold leading-tight ${activeSection === id ? "bg-[#F5F5F7] text-[#0071E3]" : "text-[#6E6E73]"}`}>
              <span className="flex flex-col items-center justify-center gap-0.5">
                <span className="text-xl leading-none" aria-hidden="true">{icon}</span>
                <span>{label}</span>
              </span>
            </Button>
          ))}
          <Button label="Enroll" href="#enquiry" variant="primary" size="lg"
                  className="relative -mt-7 flex min-h-[68px] w-full flex-col items-center justify-center gap-0.5 rounded-full px-1 py-2 text-[11px] font-bold leading-tight shadow-lg ring-4 ring-white">
            <span className="flex flex-col items-center justify-center gap-0.5">
              <span className="text-2xl leading-none" aria-hidden="true">✎</span>
              <span>Enroll</span>
            </span>
          </Button>
          <Button label="Mock Test" href="/dashboard" variant="ghost" size="lg"
                  className="flex min-h-[56px] w-full flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5 text-[11px] font-bold leading-tight text-[#6E6E73]">
            <span className="flex flex-col items-center justify-center gap-0.5">
              <span className="text-xl leading-none" aria-hidden="true">◷</span>
              <span>Mock Test</span>
            </span>
          </Button>
          <Button label="Open WhatsApp enquiry" href={WA_TEXT} target="_blank" rel="noreferrer" variant="ghost" size="lg"
                  className="flex min-h-[56px] w-full flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5 text-[11px] font-bold leading-tight text-[#6E6E73]">
            <span className="flex flex-col items-center justify-center gap-0.5">
              <WhatsAppIcon className="h-6 w-6 text-[#0D9488]" />
              <span>WhatsApp</span>
            </span>
          </Button>
        </div>
      </nav>
    </div>
  );
}
