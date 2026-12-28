"use client";
export function Slider({ label, value, min, max, step = 1, unit, onChange }: {
  label: string; value: number; min: number; max: number; step?: number; unit: string; onChange: (v: number) => void;
}) {
  return (
    <label className="block text-sm font-medium text-slate-700">
      <span className="flex justify-between"><span>{label}</span><span className="font-mono text-slate-900">{value}{unit}</span></span>
      <input type="range" aria-label={label} className="mt-1 h-11 w-full accent-[#0071E3]" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}
export function Readout({ items }: { items: [string, string][] }) {
  return (
    <dl className="grid grid-cols-3 gap-2 text-center">
      {items.map(([k, v]) => (
        <div key={k} className="rounded-xl bg-slate-950 px-2 py-2.5">
          <dt className="text-[11px] font-semibold uppercase tracking-wide text-sky-300">{k}</dt>
          <dd className="mt-0.5 font-mono text-[15px] font-bold text-amber-300">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
