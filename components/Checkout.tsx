"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Copyright from "@/components/Copyright";
import { useSearchParams } from "next/navigation";
import { courses } from "@/lib/data";

const ADMISSION_FEE = 500;
const inr = (n: number) => "₹" + n.toLocaleString("en-IN");

type Method = "phonepe" | "gpay" | "upi" | "card" | "cash";

/* ---------- Payment brand marks (drawn inline, no external assets) ---------- */
function GooglePayMark() {
  return (
    <span className="inline-flex items-center gap-1.5" aria-label="Google Pay">
      <svg viewBox="0 0 48 48" className="h-7 w-7" aria-hidden="true">
        <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/>
        <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
        <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
        <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/>
      </svg>
      <span className="font-display text-lg font-extrabold tracking-tight text-[#3c4043]">Pay</span>
    </span>
  );
}
function PhonePeMark() {
  return (
    <span className="inline-flex items-center gap-2" aria-label="PhonePe">
      <span className="grid h-8 w-8 place-items-center rounded-full bg-[#5f259f] font-display text-[13px] font-extrabold italic text-white">Pe</span>
      <span className="font-display text-lg font-extrabold tracking-tight text-[#5f259f]">PhonePe</span>
    </span>
  );
}
function UpiMark() {
  return (
    <span className="inline-flex items-center gap-1" aria-label="UPI">
      <svg viewBox="0 0 24 24" className="h-7 w-5" aria-hidden="true"><path fill="#097939" d="M4 3l7 9-7 9h5l7-9-7-9z"/><path fill="#ed752e" d="M11 3l7 9-7 9h5l7-9-7-9z" opacity=".85"/></svg>
      <span className="font-display text-lg font-extrabold italic tracking-tight text-ink">UPI</span>
    </span>
  );
}
function CardMarks() {
  return (
    <span className="inline-flex items-center gap-1.5" aria-label="Visa, Mastercard and RuPay">
      <span className="rounded-md bg-[#1a1f71] px-2 py-1 font-display text-[11px] font-extrabold italic text-white">VISA</span>
      <span className="relative inline-flex h-6 w-9 items-center" aria-hidden="true">
        <span className="absolute left-0 h-6 w-6 rounded-full bg-[#eb001b]/90" />
        <span className="absolute right-0 h-6 w-6 rounded-full bg-[#f79e1b]/90" />
      </span>
      <span className="rounded-md bg-white px-2 py-1 font-display text-[11px] font-extrabold text-[#0b4ea2] ring-1 ring-border">RuPay</span>
    </span>
  );
}
function CashMark() {
  return (
    <span className="inline-flex items-center gap-2" aria-label="Cash at institute">
      <span className="grid h-8 w-8 place-items-center rounded-full bg-tealx font-display text-base font-extrabold text-white">₹</span>
      <span className="font-display text-base font-extrabold text-ink">Cash at Institute</span>
    </span>
  );
}

/* Decorative demo QR-style pattern (not a scannable payment code) */
function DemoQr({ label }: { label: string }) {
  const cells = useMemo(() => {
    let seed = 42;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    return Array.from({ length: 21 * 21 }, () => rnd() > 0.52);
  }, []);
  const finder = (x: number, y: number) =>
    (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);
  return (
    <div className="text-center">
      <svg viewBox="0 0 21 21" className="mx-auto h-40 w-40 rounded-xl bg-white p-2 ring-1 ring-border" role="img" aria-label={`Demo QR code for ${label}`}>
        {cells.map((on, i) => {
          const x = i % 21, y = Math.floor(i / 21);
          if (finder(x, y)) return null;
          return on ? <rect key={i} x={x} y={y} width="1" height="1" fill="#0F172A" /> : null;
        })}
        {[[0, 0], [14, 0], [0, 14]].map(([x, y]) => (
          <g key={`${x}-${y}`}>
            <rect x={x} y={y} width="7" height="7" fill="#0F172A" />
            <rect x={x + 1} y={y + 1} width="5" height="5" fill="#fff" />
            <rect x={x + 2} y={y + 2} width="3" height="3" fill="#0F172A" />
          </g>
        ))}
      </svg>
      <p className="mt-2 text-xs font-bold text-muted">Demo QR — scan is disabled in this preview</p>
    </div>
  );
}

const METHODS: { id: Method; name: string; sub: string; mark: () => React.ReactNode }[] = [
  { id: "phonepe", name: "PhonePe", sub: "Preview PhonePe UPI payment (demo)", mark: PhonePeMark },
  { id: "gpay", name: "Google Pay", sub: "Preview Google Pay UPI payment (demo)", mark: GooglePayMark },
  { id: "upi", name: "UPI", sub: "Paytm, BHIM or any UPI app", mark: UpiMark },
  { id: "card", name: "Debit / Credit Card", sub: "Visa, Mastercard, RuPay", mark: CardMarks },
  { id: "cash", name: "Cash at Institute", sub: "Reserve your seat, pay at Kumarpara centre", mark: CashMark },
];

const inputCls =
  "mt-1.5 min-h-[50px] w-full rounded-xl border border-border bg-white px-4 text-[15px] font-semibold text-ink outline-none transition placeholder:font-medium placeholder:text-muted/60 focus:border-cobalt focus:ring-4 focus:ring-cobalt/15";
const labelCls = "text-xs font-extrabold uppercase tracking-wider text-navy";

export default function Checkout() {
  const params = useSearchParams();
  const initialCourse = courses.find((c) => c.id === params.get("course")) ?? courses.find((c) => c.id === "xi-physics") ?? courses[0];

  const [step, setStep] = useState(0); // 0 course, 1 student, 2 payment, 3 done
  const [courseId, setCourseId] = useState(initialCourse.id);
  const [method, setMethod] = useState<Method>("phonepe");
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [txnId, setTxnId] = useState("");
  const [form, setForm] = useState({
    student: "", klass: initialCourse.klass, school: "", board: "ICSE",
    guardian: "", phone: "", email: "", mode: "Offline — Kumarpara centre",
    upiId: "", cardNumber: "", cardName: "", cardExpiry: "", cardCvv: "",
  });
  const [onboardDone, setOnboardDone] = useState<boolean[]>([false, false, false, false]);
  const topRef = useRef<HTMLDivElement>(null);

  const course = courses.find((c) => c.id === courseId) ?? courses[0];
  const total = course.fee + ADMISSION_FEE;
  const methodName = METHODS.find((m) => m.id === method)?.name ?? "UPI";

  useEffect(() => { topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }, [step]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const formatCard = (v: string) => v.replace(/\D/g, "").slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ");
  const formatExpiry = (v: string) => {
    const d = v.replace(/\D/g, "").slice(0, 4);
    return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
  };

  function validateStudent() {
    if (form.student.trim().length < 2) return "Please enter the student name.";
    if (!/^[6-9]\d{9}$/.test(form.phone.replace(/\D/g, "").slice(-10))) return "Please enter a valid 10-digit mobile number.";
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return "Please enter a valid email address.";
    return "";
  }
  function validatePayment() {
    if (method === "card") {
      if (form.cardNumber.replace(/\D/g, "").length < 16) return "Please enter the 16-digit card number.";
      if (form.cardName.trim().length < 2) return "Please enter the name on the card.";
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(form.cardExpiry)) return "Please enter card expiry as MM/YY.";
      if (!/^\d{3}$/.test(form.cardCvv)) return "Please enter the 3-digit CVV.";
    }
    if ((method === "phonepe" || method === "gpay" || method === "upi") && form.upiId && !/^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(form.upiId.trim()))
      return "Please enter a valid UPI ID (example: name@okhdfcbank), or leave it blank to use the QR.";
    return "";
  }

  function pay() {
    const err = validatePayment();
    if (err) return setError(err);
    setError("");
    setProcessing(true);
    window.setTimeout(() => {
      setTxnId("TEI" + Date.now().toString(36).toUpperCase().slice(-8));
      setProcessing(false);
      setStep(3);
    }, 1900);
  }

  const steps = ["Course Details", "Student Details", "Payment", "Welcome"];
  const whatsappText = `Hello Abir Sir, I previewed enrolment for ${form.student || "my child"} in ${course.title} at The Eminence Institute through the website demo checkout (${methodName}, indicative total ${inr(total)}, preview reference ${txnId}). Please confirm the final fee, batch timing and first class.`;

  return (
    <div ref={topRef} className="min-h-screen bg-mist">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-navy shadow-lg shadow-navy/20">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/" aria-label="The Eminence Institute home" className="inline-flex shrink-0 items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <span className="inline-flex rounded-2xl bg-white px-3 py-2"><img decoding="async" src="/eminence-logo-black-v2.svg" alt="The Eminence Institute" width={640} height={153} loading="eager" className="brand-logo h-11 w-auto max-w-[62vw] object-contain sm:h-12" /></span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-extrabold text-white ring-1 ring-white/15 sm:inline-flex">
              Preview · Demo Checkout
            </span>
            <Link href="/#courses" className="inline-flex min-h-[42px] items-center rounded-full px-4 text-sm font-extrabold text-white ring-1 ring-white/30 transition hover:bg-white/10">
              ← Back
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
        <p className="text-xs font-extrabold uppercase tracking-[0.25em] text-cobalt">Admission · Enroll Now</p>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-navy sm:text-4xl">
          {step === 3 ? "Welcome to The Eminence Institute 🎉" : "Complete your admission"}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
          {step === 3
            ? "Demo checkout complete — no real charge. Follow the onboarding steps below; Abir Sir will personally confirm admission, final fee and your batch."
            : "Read your course details carefully, add student details, then preview payment with PhonePe, Google Pay, UPI or card. This is a demo checkout — no real money is charged and nothing is stored."}
        </p>
        <p className="mt-3 inline-flex rounded-full bg-amberx/20 px-3.5 py-1.5 text-xs font-extrabold text-navy ring-1 ring-amberx/50">
          Demo checkout preview — no real money is charged, no card/UPI payment is processed, and nothing is stored. Final admission & fee confirmed by Abir Sir.
        </p>

        {/* Progress */}
        <ol className="mt-7 flex gap-1.5 sm:gap-2" aria-label="Checkout progress">
          {steps.map((label, i) => (
            <li key={label} className="flex-1">
              <div className={`h-2 rounded-full ${i <= step ? "bg-amberx" : "bg-border"}`} />
              <p className={`mt-2 text-[11px] font-extrabold uppercase tracking-wide sm:text-xs ${i === step ? "text-navy" : "text-muted"}`}>
                {i < step ? "✓ " : `${i + 1}. `}{label}
              </p>
            </li>
          ))}
        </ol>

        {error && (
          <p role="alert" className="mt-5 rounded-2xl bg-red-50 px-5 py-4 text-sm font-bold text-red-700 ring-1 ring-red-200">{error}</p>
        )}

        {step < 3 ? (
          <div className="mt-7 grid items-start gap-6 lg:grid-cols-[1.55fr_1fr]">
            {/* ---------- LEFT: step panels ---------- */}
            <div className="aesthetic-side bg-white p-5 shadow-xl shadow-navy/5 ring-1 ring-border sm:p-8">
              {step === 0 && (
                <section aria-label="Course details">
                  <h2 className="font-display text-xl font-extrabold text-navy sm:text-2xl">1. Your course</h2>
                  <p className="mt-1.5 text-sm text-muted">Please read the course details properly before the demo payment preview. Indicative fee shown; final fee confirmed by Abir Sir. You can change the course here.</p>

                  <label className={`${labelCls} mt-6 block`} htmlFor="course-select">Choose course</label>
                  <select id="course-select" className={inputCls} value={courseId} onChange={(e) => setCourseId(e.target.value)}>
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>{c.title} — {inr(c.fee)}/month</option>
                    ))}
                  </select>

                  <article className="mt-6 rounded-3xl bg-navy p-6 text-white">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full px-3 py-1 text-xs font-extrabold" style={{ background: course.accent, color: course.accent === "#F59E0B" ? "#0F172A" : "#fff" }}>{course.category}</span>
                      <span className="text-xs font-bold uppercase tracking-wider text-cyansoft">{course.klass} · {course.level}</span>
                    </div>
                    <h3 className="mt-4 font-display text-2xl font-extrabold leading-snug">{course.title}</h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-cyansoft">{course.description}</p>
                    <p className="mt-5 font-display text-3xl font-extrabold text-amberx">{inr(course.fee)}<span className="text-base font-bold text-cyansoft"> / month</span></p>
                  </article>

                  <h3 className="mt-7 font-display font-extrabold text-navy">What you will learn</h3>
                  <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                    {course.syllabus.map((s, i) => (
                      <li key={s} className="rounded-xl bg-mist px-4 py-3 text-sm font-semibold text-ink ring-1 ring-border">{i + 1}. {s}</li>
                    ))}
                  </ul>
                  <h3 className="mt-6 font-display font-extrabold text-navy">Learning outcomes</h3>
                  <ul className="mt-2.5 space-y-1.5 text-sm font-semibold text-ink">
                    {course.outcomes.map((o) => <li key={o}>✓ {o}</li>)}
                    <li>✓ Short notes, derivations & doubt-solving with Abir Sir</li>
                    <li>✓ Regular tests and revision cycles</li>
                  </ul>
                  <div className="mt-6 grid gap-3 text-sm sm:grid-cols-3">
                    {["Batch timing confirmed by Abir Sir", "Kumarpara centre · Near Auxilium Convent School", "Study material included"].map((t) => (
                      <p key={t} className="rounded-xl bg-amberx/15 px-4 py-3 font-bold text-ink ring-1 ring-amberx/40">{t}</p>
                    ))}
                  </div>
                </section>
              )}

              {step === 1 && (
                <section aria-label="Student details">
                  <h2 className="font-display text-xl font-extrabold text-navy sm:text-2xl">2. Student details</h2>
                  <p className="mt-1.5 text-sm text-muted">These details help Abir Sir place the student in the right batch.</p>
                  <div className="mt-6 grid gap-5 sm:grid-cols-2">
                    <div><label className={labelCls} htmlFor="student">Student name *</label><input id="student" className={inputCls} value={form.student} onChange={set("student")} placeholder="e.g. Ananya Das" autoComplete="name" /></div>
                    <div><label className={labelCls} htmlFor="klass">Class *</label>
                      <select id="klass" className={inputCls} value={form.klass} onChange={set("klass")}>
                        {["Class VII", "Class VIII", "Class IX", "Class X", "Class XI", "Class XII"].map((k) => <option key={k}>{k}</option>)}
                      </select></div>
                    <div><label className={labelCls} htmlFor="school">School name</label><input id="school" className={inputCls} value={form.school} onChange={set("school")} placeholder="e.g. Auxilium Convent School" /></div>
                    <div><label className={labelCls} htmlFor="board">Board / Target</label>
                      <select id="board" className={inputCls} value={form.board} onChange={set("board")}>
                        {["ICSE", "ISC", "CBSE", "JEE Main", "NEET"].map((b) => <option key={b}>{b}</option>)}
                      </select></div>
                    <div><label className={labelCls} htmlFor="guardian">Parent / Guardian name</label><input id="guardian" className={inputCls} value={form.guardian} onChange={set("guardian")} placeholder="Parent name" /></div>
                    <div><label className={labelCls} htmlFor="phone">Mobile number (WhatsApp) *</label><input id="phone" className={inputCls} value={form.phone} onChange={set("phone")} inputMode="tel" autoComplete="tel" placeholder="10-digit mobile" /></div>
                    <div><label className={labelCls} htmlFor="email">Email</label><input id="email" className={inputCls} value={form.email} onChange={set("email")} inputMode="email" autoComplete="email" placeholder="you@example.com" /></div>
                    <div><label className={labelCls} htmlFor="mode">Class mode</label>
                      <select id="mode" className={inputCls} value={form.mode} onChange={set("mode")}>
                        <option>Offline — Kumarpara centre</option>
                        <option>Online (ask Abir Sir)</option>
                        <option>Hybrid (ask Abir Sir)</option>
                      </select></div>
                  </div>
                </section>
              )}

              {step === 2 && (
                <section aria-label="Payment">
                  <h2 className="font-display text-xl font-extrabold text-navy sm:text-2xl">3. Payment</h2>
                  <p className="mt-1.5 text-sm text-muted">Choose a payment method to preview <strong className="text-ink">{inr(total)}</strong> for {form.student || "the student"} — {course.title}.</p>

                  <div className="mt-6 space-y-3" role="radiogroup" aria-label="Payment method">
                    {METHODS.map((m) => {
                      const Mark = m.mark;
                      const active = method === m.id;
                      return (
                        <label key={m.id} className={`flex min-h-[68px] cursor-pointer items-center gap-4 rounded-2xl border-2 px-4 py-3 transition sm:px-5 ${active ? "border-navy bg-mist shadow-md shadow-navy/10" : "border-border bg-white hover:border-cobalt/60"}`}>
                          <input type="radio" name="method" value={m.id} checked={active} onChange={() => { setMethod(m.id); setError(""); }} className="h-5 w-5 shrink-0 accent-[#0F172A]" />
                          <span className="min-w-0 flex-1">
                            <Mark />
                            <span className="mt-0.5 block truncate text-xs font-semibold text-muted">{m.sub}</span>
                          </span>
                          {active && <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-tealx text-sm font-extrabold text-white" aria-hidden="true">✓</span>}
                        </label>
                      );
                    })}
                  </div>

                  {/* Method panels */}
                  {(method === "phonepe" || method === "gpay" || method === "upi") && (
                    <div className="mt-6 rounded-3xl bg-mist p-5 ring-1 ring-border sm:p-6">
                      <div className="grid items-center gap-6 sm:grid-cols-2">
                        <DemoQr label={methodName} />
                        <div>
                          <h3 className="font-display font-extrabold text-navy">Pay with {methodName}</h3>
                          <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm font-semibold leading-relaxed text-ink">
                            <li>Open the {methodName} app on your phone.</li>
                            <li>Scan the QR code, or enter your UPI ID below.</li>
                            <li>Confirm {inr(total)} and enter your UPI PIN.</li>
                          </ol>
                          <label className={`${labelCls} mt-5 block`} htmlFor="upiId">Your UPI ID (optional)</label>
                          <input id="upiId" className={inputCls} value={form.upiId} onChange={set("upiId")} placeholder={method === "phonepe" ? "yourname@ybl" : method === "gpay" ? "yourname@okhdfcbank" : "yourname@paytm"} autoComplete="off" />
                          <p className="mt-2 text-xs font-semibold text-muted">In a live checkout, a payment request would be sent to this UPI ID. Demo only — nothing is sent.</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {method === "card" && (
                    <div className="mt-6 rounded-3xl bg-mist p-5 ring-1 ring-border sm:p-6">
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="font-display font-extrabold text-navy">Card details</h3>
                        <CardMarks />
                      </div>
                      <div className="mt-5 grid gap-5 sm:grid-cols-2">
                        <div className="sm:col-span-2"><label className={labelCls} htmlFor="cardNumber">Card number *</label>
                          <input id="cardNumber" className={inputCls} value={form.cardNumber} onChange={(e) => setForm((f) => ({ ...f, cardNumber: formatCard(e.target.value) }))} inputMode="numeric" autoComplete="cc-number" placeholder="1234 5678 9012 3456" /></div>
                        <div className="sm:col-span-2"><label className={labelCls} htmlFor="cardName">Name on card *</label>
                          <input id="cardName" className={inputCls} value={form.cardName} onChange={set("cardName")} autoComplete="cc-name" placeholder="As printed on card" /></div>
                        <div><label className={labelCls} htmlFor="cardExpiry">Expiry (MM/YY) *</label>
                          <input id="cardExpiry" className={inputCls} value={form.cardExpiry} onChange={(e) => setForm((f) => ({ ...f, cardExpiry: formatExpiry(e.target.value) }))} inputMode="numeric" autoComplete="cc-exp" placeholder="MM/YY" /></div>
                        <div><label className={labelCls} htmlFor="cardCvv">CVV *</label>
                          <input id="cardCvv" className={inputCls} value={form.cardCvv} onChange={(e) => setForm((f) => ({ ...f, cardCvv: e.target.value.replace(/\D/g, "").slice(0, 3) }))} inputMode="numeric" autoComplete="cc-csc" placeholder="123" type="password" /></div>
                      </div>
                      <p className="mt-3 text-xs font-semibold text-muted">Demo only — never enter a real card number here.</p>
                    </div>
                  )}

                  {method === "cash" && (
                    <div className="mt-6 rounded-3xl bg-mist p-5 ring-1 ring-border sm:p-6">
                      <h3 className="font-display font-extrabold text-navy">Pay cash at the institute</h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted">
                        Your seat will be reserved now. Please pay <strong className="text-ink">{inr(total)}</strong> in cash at
                        The Eminence Institute, 128 Nalta Mahajati Road, Kumarpara Bazar Rd, Kolkata 700028
                        (near Auxilium Convent School) before the first class.
                      </p>
                    </div>
                  )}
                </section>
              )}

              {/* Nav buttons */}
              <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:items-center">
                {step > 0 && (
                  <button type="button" disabled={processing} onClick={() => { setError(""); setStep(step - 1); }} className="min-h-[52px] rounded-full px-7 font-display font-extrabold text-navy ring-2 ring-navy/20 transition hover:ring-navy disabled:opacity-50">
                    ← Back
                  </button>
                )}
                {step === 0 && (
                  <button type="button" onClick={() => { setError(""); setStep(1); }} className="min-h-[54px] flex-1 rounded-full bg-amberx px-7 font-display text-base font-extrabold text-navy transition hover:brightness-110">
                    Continue — Student Details →
                  </button>
                )}
                {step === 1 && (
                  <button type="button" onClick={() => { const e = validateStudent(); if (e) return setError(e); setError(""); setStep(2); }} className="min-h-[54px] flex-1 rounded-full bg-amberx px-7 font-display text-base font-extrabold text-navy transition hover:brightness-110">
                    Continue to Payment · {inr(total)} →
                  </button>
                )}
                {step === 2 && (
                  <button type="button" disabled={processing} onClick={pay} className="min-h-[56px] flex-1 rounded-full bg-tealx px-7 font-display text-base font-extrabold text-white shadow-lg shadow-tealx/30 transition hover:brightness-110 disabled:opacity-70">
                    {processing
                      ? `Processing with ${methodName}…`
                      : method === "cash"
                        ? `Reserve My Seat · Pay ${inr(total)} at Institute`
                        : `Pay ${inr(total)} with ${methodName} →`}
                  </button>
                )}
              </div>
              {processing && (
                <p className="mt-4 flex items-center justify-center gap-2.5 text-sm font-bold text-muted" role="status">
                  <span className="h-5 w-5 animate-spin rounded-full border-[3px] border-border border-t-tealx" aria-hidden="true" />
                  Contacting {methodName}… please do not press back.
                </p>
              )}
            </div>

            {/* ---------- RIGHT: order summary ---------- */}
            <aside className="aesthetic-side bg-navy p-6 text-white lg:sticky lg:top-24" aria-label="Order summary">
              <h2 className="font-display text-lg font-extrabold">Order Summary</h2>
              <div className="mt-4 rounded-2xl bg-white/10 p-4 ring-1 ring-white/15">
                <p className="text-xs font-bold uppercase tracking-wider text-amberx">{course.category} · {course.klass}</p>
                <p className="mt-1.5 font-display font-extrabold leading-snug">{course.title}</p>
                <p className="mt-1 text-xs font-semibold text-cyansoft">{course.level} · Abir Sir</p>
              </div>
              <dl className="mt-5 space-y-3 text-sm font-semibold">
                <div className="flex justify-between gap-4"><dt className="text-cyansoft">Monthly course fee</dt><dd>{inr(course.fee)}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-cyansoft">One-time admission fee</dt><dd>{inr(ADMISSION_FEE)}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-cyansoft">Study material & notes</dt><dd className="text-tealx">Included</dd></div>
                <div className="flex justify-between gap-4 border-t border-white/15 pt-3.5 text-base">
                  <dt className="font-extrabold">Pay today</dt>
                  <dd className="font-display text-xl font-extrabold text-amberx">{inr(total)}</dd>
                </div>
                <p className="text-xs leading-relaxed text-cyansoft">Indicative preview total. Then {inr(course.fee)}/month from next month if admitted. Final fee and batch timing are confirmed personally by Abir Sir.</p>
              </dl>
              <ul className="mt-5 space-y-2 border-t border-white/15 pt-5 text-xs font-bold text-cyansoft">
                <li>🔒 Demo checkout preview — no real charge, nothing stored</li>
                <li>★ 4.8 · 63 Google reviews</li>
                <li>📍 Kumarpara, near Auxilium Convent School</li>
                <li>📞 Help: <a href="tel:+918240215962" className="text-white underline decoration-amberx decoration-2 underline-offset-4">+91 82402 15962</a></li>
              </ul>
              <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-white p-3.5">
                <PhonePeMark /><GooglePayMark /><UpiMark />
              </div>
            </aside>
          </div>
        ) : (
          /* ---------- SUCCESS + ONBOARDING ---------- */
          <div className="mt-7 grid items-start gap-6 lg:grid-cols-[1.55fr_1fr]">
            <div className="aesthetic-side bg-white p-6 text-center shadow-xl shadow-navy/5 ring-1 ring-border sm:p-10">
              <span className="mx-auto grid h-24 w-24 place-items-center rounded-full bg-tealx/15 text-6xl text-tealx ring-4 ring-tealx/25" aria-hidden="true">✓</span>
              <p className="mt-6 text-xs font-extrabold uppercase tracking-[0.25em] text-tealx">
                {method === "cash" ? "Seat Reserved Successfully" : "Payment Approved Successfully"}
              </p>
              <h2 className="mt-3 font-display text-3xl font-extrabold text-navy">
                {method === "cash" ? "Your seat is reserved! 🎉" : "Payment successful! 🎉"}
              </h2>
              <p className="mx-auto mt-3 max-w-lg leading-relaxed text-muted">
                {method === "cash" ? (
                  <>Welcome, <strong className="text-ink">{form.student}</strong>! Your seat in <strong className="text-ink">{course.title}</strong> is reserved. Please pay {inr(total)} in cash at the institute before your first class.</>
                ) : (
                  <>Thank you! <strong className="text-ink">{inr(total)}</strong> paid via <strong className="text-ink">{methodName}</strong> for <strong className="text-ink">{form.student}</strong> — {course.title}. This was a demo preview — please confirm admission and final fee with Abir Sir on WhatsApp.</>
                )}
              </p>

              <dl className="mx-auto mt-7 grid max-w-lg gap-3 text-left text-sm sm:grid-cols-2">
                {[
                  ["Transaction ID", txnId],
                  ["Payment method", methodName],
                  ["Amount", method === "cash" ? `${inr(total)} (pay at institute)` : `${inr(total)} · Paid`],
                  ["Course", course.title],
                  ["Student", `${form.student} · ${form.klass} · ${form.board}`],
                  ["Mode", form.mode],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-2xl bg-mist px-4 py-3 ring-1 ring-border">
                    <dt className="text-[11px] font-extrabold uppercase tracking-wider text-muted">{k}</dt>
                    <dd className="mt-1 font-bold leading-snug text-ink">{v}</dd>
                  </div>
                ))}
              </dl>

              <div className="mx-auto mt-7 grid max-w-lg gap-3 sm:grid-cols-2">
                <a href={`https://wa.me/918240215962?text=${encodeURIComponent(whatsappText)}`} target="_blank" rel="noreferrer" className="grid min-h-[52px] place-items-center rounded-full bg-tealx px-6 font-display font-extrabold text-white transition hover:brightness-110">
                  Confirm on WhatsApp →
                </a>
                <button type="button" onClick={() => window.print()} className="min-h-[52px] rounded-full px-6 font-display font-extrabold text-navy ring-2 ring-navy/20 transition hover:ring-navy">
                  Print / Save Receipt
                </button>
                <Link href="/" className="grid min-h-[52px] place-items-center rounded-full bg-amberx px-6 font-display font-extrabold text-navy transition hover:brightness-110">
                  Go to Home
                </Link>
                <button type="button" onClick={() => { setStep(0); setTxnId(""); setOnboardDone([false, false, false, false]); }} className="min-h-[52px] rounded-full px-6 font-display font-extrabold text-navy ring-2 ring-navy/20 transition hover:ring-navy">
                  Enroll in Another Course
                </button>
              </div>
              <p className="mt-5 text-xs font-semibold text-muted">Demo receipt — preview checkout only, no real money was charged and nothing was stored. Final admission & fee confirmed by Abir Sir.</p>
            </div>

            {/* Onboarding checklist */}
            <aside className="aesthetic-side bg-navy p-6 text-white lg:sticky lg:top-24" aria-label="Student onboarding">
              <h2 className="font-display text-lg font-extrabold">Your onboarding 🚀</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-cyansoft">Complete these steps before your first class with Abir Sir.</p>
              <ol className="mt-5 space-y-3">
                {[
                  ["Confirm on WhatsApp", "Send the ready message to +91 82402 15962 so Abir Sir confirms your batch timing."],
                  ["Note your batch timing", "Abir Sir will share your exact batch days and time on call/WhatsApp."],
                  ["Bring to first class", "Notebook, pen, school Physics/Chemistry book and your last exam paper."],
                  ["Visit the centre", "128 Nalta Mahajati Road, Kumarpara Bazar Rd, Kolkata 700028 — near Auxilium Convent School."],
                ].map(([title, text], i) => (
                  <li key={title}>
                    <label className={`flex cursor-pointer gap-3.5 rounded-2xl p-4 ring-1 transition ${onboardDone[i] ? "bg-tealx/20 ring-tealx/50" : "bg-white/10 ring-white/15 hover:bg-white/15"}`}>
                      <input
                        type="checkbox"
                        checked={onboardDone[i]}
                        onChange={() => setOnboardDone((d) => d.map((v, j) => (j === i ? !v : v)))}
                        className="mt-0.5 h-5 w-5 shrink-0 accent-[#0D9488]"
                        aria-label={`Mark done: ${title}`}
                      />
                      <span>
                        <span className={`block font-display text-sm font-extrabold ${onboardDone[i] ? "line-through opacity-70" : ""}`}>{i + 1}. {title}</span>
                        <span className="mt-1 block text-xs leading-relaxed text-cyansoft">{text}</span>
                      </span>
                    </label>
                  </li>
                ))}
              </ol>
              <p className="mt-5 rounded-2xl bg-amberx px-4 py-3.5 text-center font-display text-sm font-extrabold text-navy">
                {onboardDone.every(Boolean) ? "All set — see you in class! 🎓" : `${onboardDone.filter(Boolean).length} of 4 steps done`}
              </p>
              <a href="https://www.google.com/maps/dir/?api=1&destination=The+Eminence+Institute+128+Nalta+Mahajati+Road+Kumarpara+Bazar+Rd+Kolkata+700028" target="_blank" rel="noreferrer" className="mt-4 grid min-h-[48px] place-items-center rounded-full bg-white px-6 font-display text-sm font-extrabold text-navy transition hover:bg-mist">
                Get Directions on Google Maps →
              </a>
            </aside>
          </div>
        )}
      </main>

      <footer className="bg-navy pb-[max(2rem,env(safe-area-inset-bottom))] pt-10 text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <span className="inline-flex rounded-2xl bg-white px-3 py-2"><img decoding="async" src="/eminence-logo-black-v2.svg" alt="The Eminence Institute" width={640} height={153} loading="lazy" className="brand-logo h-11 w-auto max-w-[76vw] object-contain" /></span>
          <p className="text-xs font-semibold text-cyansoft">
            The Eminence Institute · Kumarpara, Kolkata 700028 · <a href="tel:+918240215962" className="text-white underline decoration-amberx decoration-2 underline-offset-4">+91 82402 15962</a>
            {" · "}<Link href="/privacy" className="underline-offset-4 hover:underline">Privacy Policy</Link>{" · "}<Link href="/terms" className="underline-offset-4 hover:underline">Terms</Link>
          </p>
          <Copyright className="w-full text-xs text-[#A1A1A6]" />
        </div>
      </footer>
    </div>
  );
}
