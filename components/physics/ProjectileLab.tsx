"use client";
import { useMemo, useRef, useState } from "react";
import { Readout, Slider } from "./ui";

export function ProjectileLab({ compact = false }: { compact?: boolean }) {
  const [u, setU] = useState(28); const [deg, setDeg] = useState(45); const [g, setG] = useState(9.8);
  const svgRef = useRef<SVGSVGElement>(null);
  const th = (deg * Math.PI) / 180;
  const R = (u * u * Math.sin(2 * th)) / g, H = (u * u * Math.sin(th) ** 2) / (2 * g), T = (2 * u * Math.sin(th)) / g;
  const path = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 40; i++) {
      const t = (T * i) / 40, x = u * Math.cos(th) * t, y = u * Math.sin(th) * t - 0.5 * g * t * t;
      pts.push(`${i ? "L" : "M"}${(28 + (x / Math.max(R, 1)) * 290).toFixed(1)} ${(168 - (y / Math.max(H, 1)) * 118).toFixed(1)}`);
    }
    return pts.join(" ");
  }, [u, th, g, R, H, T]);
  const vx = 28 + Math.cos(th) * u * 2.2, vy = 168 - Math.sin(th) * u * 2.2;
  function drag(e: React.PointerEvent) {
    const r = svgRef.current?.getBoundingClientRect(); if (!r) return;
    const x = ((e.clientX - r.left) / r.width) * 360 - 28, y = 168 - ((e.clientY - r.top) / r.height) * 200;
    setDeg(Math.round(Math.min(80, Math.max(10, (Math.atan2(Math.max(y, 4), Math.max(x, 4)) * 180) / Math.PI))));
    setU(Math.round(Math.min(45, Math.max(10, Math.hypot(x, y) / 2.2))));
  }
  return (
    <div className="space-y-4">
      <svg ref={svgRef} viewBox="0 0 360 200" className="touch-none w-full rounded-2xl bg-slate-950" role="img"
        aria-label="Projectile trajectory. Drag the amber launch arrow to change speed and angle."
        onPointerDown={(e) => { (e.target as Element).setPointerCapture?.(e.pointerId); drag(e); }}
        onPointerMove={(e) => { if (e.buttons) drag(e); }}>
        <line x1="28" y1="168" x2="336" y2="168" stroke="#334155" strokeWidth="2" />
        <path d={path} fill="none" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" />
        <line x1="28" y1="168" x2={vx} y2={vy} stroke="#F59E0B" strokeWidth="4" strokeLinecap="round" />
        <circle cx={vx} cy={vy} r="11" fill="#F59E0B" stroke="#0F172A" strokeWidth="3" />
        <circle cx="28" cy="168" r="6" fill="#F8FAFC" />
        <text x="36" y="34" fill="#BAE6FD" fontSize="13" fontFamily="ui-monospace,monospace">v = {u} m/s · θ = {deg}°</text>
      </svg>
      <Readout items={[["Range R", `${R.toFixed(1)} m`], ["Height H", `${H.toFixed(1)} m`], ["Time T", `${T.toFixed(2)} s`]]} />
      {!compact && <div className="grid gap-1 sm:grid-cols-3 sm:gap-4">
        <Slider label="Speed u" value={u} min={10} max={45} unit=" m/s" onChange={setU} />
        <Slider label="Angle θ" value={deg} min={10} max={80} unit="°" onChange={setDeg} />
        <Slider label="Gravity g" value={g} min={1.6} max={20} step={0.1} unit=" m/s²" onChange={setG} />
      </div>}
      <p className="text-sm text-slate-500">Drag the amber arrow, then watch R, H and T change live.</p>
    </div>
  );
}

