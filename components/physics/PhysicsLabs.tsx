"use client";
import { useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { motion } from "motion/react";
import { TAP_FEEDBACK } from "@/lib/physics-ui";
import { Readout, Slider } from "./ui";
import { ProjectileLab } from "./ProjectileLab";
export { ProjectileLab };
export { Readout, Slider };

const NewtonLab = dynamic(() => import("./MatterLabs").then((m) => m.NewtonLab), { ssr: false, loading: () => <LabLoading /> });
const PendulumLab = dynamic(() => import("./MatterLabs").then((m) => m.PendulumLab), { ssr: false, loading: () => <LabLoading /> });
function LabLoading() { return <div className="flex h-44 items-center justify-center rounded-2xl bg-slate-950 text-sm text-sky-200">Loading simulation…</div>; }

export function LabCard({ title, formula, children }: { title: string; formula: string; children: React.ReactNode }) {
  return (
    <motion.article whileTap={TAP_FEEDBACK} className="touch-pan-y rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-xl font-bold tracking-tight text-slate-900">{title}</h3>
      <p className="mt-1 font-mono text-[13px] text-slate-500">{formula}</p>
      <div className="mt-4 space-y-4">{children}</div>
    </motion.article>
  );
}

export function OpticsLab() {
  const [f, setF] = useState(40); const [obj, setObj] = useState(80); // object distance cm, convex lens
  const v = 1 / (1 / f - 1 / obj); const m = -v / obj;
  const lensX = 200, scale = 1.5, objX = lensX - obj * scale * 0.8, imgX = lensX + Math.min(v, 160) * scale * 0.8;
  const imgH = Math.max(-70, Math.min(70, 46 * m));
  const svgRef = useRef<SVGSVGElement>(null);
  function drag(e: React.PointerEvent) {
    const r = svgRef.current?.getBoundingClientRect(); if (!r) return;
    const x = ((e.clientX - r.left) / r.width) * 360;
    setObj(Math.round(Math.min(130, Math.max(f + 8, (lensX - x) / (scale * 0.8)))));
  }
  return (
    <div className="space-y-4">
      <svg ref={svgRef} viewBox="0 0 360 200" className="touch-none w-full rounded-2xl bg-slate-950" role="img"
        aria-label="Convex lens ray diagram. Drag the object arrow."
        onPointerDown={(e) => { (e.target as Element).setPointerCapture?.(e.pointerId); drag(e); }}
        onPointerMove={(e) => { if (e.buttons) drag(e); }}>
        <line x1="14" y1="112" x2="346" y2="112" stroke="#334155" strokeWidth="2" />
        <path d={`M${lensX} 28 Q ${lensX + 18} 112 ${lensX} 196 Q ${lensX - 18} 112 ${lensX} 28`} fill="rgba(56,189,248,.18)" stroke="#38BDF8" strokeWidth="2.5" />
        <line x1={objX} y1="112" x2={objX} y2="66" stroke="#F59E0B" strokeWidth="4" strokeLinecap="round" />
        <polygon points={`${objX - 7},72 ${objX + 7},72 ${objX},56`} fill="#F59E0B" />
        <line x1={objX} y1="66" x2={lensX} y2="66" stroke="#F8FAFC" strokeWidth="1.8" />
        <line x1={lensX} y1="66" x2={imgX} y2={112 - imgH} stroke="#F8FAFC" strokeWidth="1.8" />
        <line x1={objX} y1="66" x2={imgX} y2={112 - imgH} stroke="#7DD3FC" strokeWidth="1.8" strokeDasharray="5 4" />
        <line x1={imgX} y1="112" x2={imgX} y2={112 - imgH} stroke="#34D399" strokeWidth="4" strokeLinecap="round" />
        <text x="18" y="30" fill="#BAE6FD" fontSize="13" fontFamily="ui-monospace,monospace">object u = −{obj} cm · f = +{f} cm</text>
      </svg>
      <Readout items={[["Image v", `${v.toFixed(1)} cm`], ["Magnification", `${m.toFixed(2)}×`], ["Nature", m < 0 ? "Real, inverted" : "Virtual"]]} />
      <div className="grid gap-1 sm:grid-cols-2 sm:gap-4">
        <Slider label="Focal length f" value={f} min={20} max={60} unit=" cm" onChange={(x) => { setF(x); if (obj <= x + 8) setObj(x + 20); }} />
        <Slider label="Object distance" value={obj} min={f + 8} max={130} unit=" cm" onChange={setObj} />
      </div>
    </div>
  );
}

export function CircuitsLab() {
  const [mode, setMode] = useState<"series" | "parallel">("series");
  const [V, setV] = useState(12); const [r1, setR1] = useState(4); const [r2, setR2] = useState(8);
  const req = mode === "series" ? r1 + r2 : (r1 * r2) / (r1 + r2);
  const I = V / req, P = V * I;
  const dur = Math.max(0.35, 2.4 - I * 0.45);
  return (
    <div className="space-y-4">
      <div className="flex gap-2" role="tablist" aria-label="Circuit type">
        {(["series", "parallel"] as const).map((t) => (
          <button key={t} role="tab" aria-selected={mode === t} onClick={() => setMode(t)}
            className={`relative min-h-[44px] flex-1 rounded-full px-4 font-semibold capitalize ${mode === t ? "text-white" : "bg-slate-100 text-slate-700"}`}>
            {mode === t && <motion.span layoutId="circuit-tab" className="absolute inset-0 rounded-full bg-[#0071E3]" />}
            <span className="relative">{t}</span>
          </button>
        ))}
      </div>
      <svg viewBox="0 0 360 190" className="touch-none w-full rounded-2xl bg-slate-950" role="img" aria-label={`${mode} circuit diagram`}>
        <style>{`@keyframes dashmove{to{stroke-dashoffset:-28}} .current{stroke-dasharray:7 7;animation:dashmove ${dur}s linear infinite} @media (prefers-reduced-motion:reduce){.current{animation:none}}`}</style>
        {mode === "series" ? <>
          <rect x="52" y="42" width="256" height="106" rx="14" fill="none" stroke="#334155" strokeWidth="3" />
          <rect x="52" y="42" width="256" height="106" rx="14" fill="none" stroke="#38BDF8" strokeWidth="3" className="current" />
          <rect x="118" y="30" width="52" height="24" rx="5" fill="#F59E0B" /><rect x="222" y="30" width="52" height="24" rx="5" fill="#34D399" />
          <text x="126" y="47" fontSize="13" fontWeight="700" fill="#0F172A">R₁ {r1}Ω</text>
          <text x="230" y="47" fontSize="13" fontWeight="700" fill="#0F172A">R₂ {r2}Ω</text>
        </> : <>
          <path d="M52 148 V58 H308 V148 M52 95 H308" fill="none" stroke="#334155" strokeWidth="3" />
          <path d="M52 148 V58 H308 V148 M52 95 H308" fill="none" stroke="#38BDF8" strokeWidth="3" className="current" />
          <rect x="154" y="46" width="52" height="24" rx="5" fill="#F59E0B" /><rect x="154" y="83" width="52" height="24" rx="5" fill="#34D399" />
          <text x="162" y="63" fontSize="13" fontWeight="700" fill="#0F172A">R₁ {r1}Ω</text>
          <text x="162" y="100" fontSize="13" fontWeight="700" fill="#0F172A">R₂ {r2}Ω</text>
        </>}
        <circle cx="52" cy="148" r="17" fill="#F8FAFC" /><text x="38" y="153" fontSize="12" fontWeight="800" fill="#0F172A">{V}V</text>
        <text x="218" y="176" fill="#BAE6FD" fontSize="13" fontFamily="ui-monospace,monospace">I = {I.toFixed(2)} A</text>
      </svg>
      <Readout items={[["R_eq", `${req.toFixed(2)} Ω`], ["Current I", `${I.toFixed(2)} A`], ["Power P", `${P.toFixed(1)} W`]]} />
      <div className="grid gap-1 sm:grid-cols-3 sm:gap-4">
        <Slider label="Voltage V" value={V} min={3} max={24} unit=" V" onChange={setV} />
        <Slider label="R₁" value={r1} min={1} max={20} unit=" Ω" onChange={setR1} />
        <Slider label="R₂" value={r2} min={1} max={20} unit=" Ω" onChange={setR2} />
      </div>
    </div>
  );
}

export function AllLabs() {
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <LabCard title="Projectile Motion" formula="R = u² sin(2θ) / g · H = u² sin²θ / (2g) · T = 2u sinθ / g"><ProjectileLab /></LabCard>
      <LabCard title="Newton's Laws" formula="a = (F − μmg) / m"><NewtonLab /></LabCard>
      <LabCard title="Pendulum / SHM" formula="T = 2π√(L / g)"><PendulumLab /></LabCard>
      <LabCard title="Optics — Convex Lens" formula="1/v − 1/u = 1/f"><OpticsLab /></LabCard>
      <LabCard title="Electric Circuits" formula="I = V / R_eq · P = VI"><CircuitsLab /></LabCard>
    </div>
  );
}
