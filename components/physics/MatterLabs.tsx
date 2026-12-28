"use client";
import { useEffect, useRef, useState } from "react";
import Matter from "matter-js";
import { Readout, Slider } from "./ui";

/* Budget-Android guardrails: pixel ratio capped at 1.5, 200px boundary
   walls, runner paused off-screen via IntersectionObserver, full cleanup. */
function useMatter(setup: (engine: Matter.Engine, W: number, H: number) => { draw: (ctx: CanvasRenderingContext2D) => void; tick?: () => void },
  deps: unknown[]) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current; if (!canvas) return;
    const W = 360, H = 200, dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = W * dpr; canvas.height = H * dpr;
    const ctx = canvas.getContext("2d"); if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const engine = Matter.Engine.create();
    const walls = [
      Matter.Bodies.rectangle(W / 2, H + 100, W + 400, 200, { isStatic: true }),
      Matter.Bodies.rectangle(-100, H / 2, 200, H + 400, { isStatic: true }),
      Matter.Bodies.rectangle(W + 100, H / 2, 200, H + 400, { isStatic: true }),
      Matter.Bodies.rectangle(W / 2, -100, W + 400, 200, { isStatic: true }),
    ];
    Matter.Composite.add(engine.world, walls);
    const { draw, tick } = setup(engine, W, H);
    const runner = Matter.Runner.create();
    let raf = 0, running = false;
    const loop = () => { tick?.(); ctx.clearRect(0, 0, W, H); ctx.fillStyle = "#020617"; ctx.fillRect(0, 0, W, H); draw(ctx); raf = requestAnimationFrame(loop); };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !running) { running = true; Matter.Runner.run(runner, engine); loop(); }
      else if (!e.isIntersecting && running) { running = false; Matter.Runner.stop(runner); cancelAnimationFrame(raf); }
    }, { threshold: 0.05 });
    io.observe(canvas);
    return () => { io.disconnect(); Matter.Runner.stop(runner); cancelAnimationFrame(raf); Matter.Composite.clear(engine.world, false); Matter.Engine.clear(engine); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
}
const label = (ctx: CanvasRenderingContext2D, t: string, x: number, y: number, c = "#BAE6FD") => {
  ctx.fillStyle = c; ctx.font = "13px ui-monospace, monospace"; ctx.fillText(t, x, y);
};

export function NewtonLab() {
  const [F, setF] = useState(30); const [m, setM] = useState(5); const [mu, setMu] = useState(0.2);
  const state = useRef({ F, m, mu }); state.current = { F, m, mu };
  const a = Math.max(0, (F - mu * m * 9.8) / m);
  const ref = useMatter((engine, W, H) => {
    engine.gravity.y = 1;
    const ground = Matter.Bodies.rectangle(W / 2, H - 18, W, 12, { isStatic: true, friction: 0.4 });
    const block = Matter.Bodies.rectangle(60, H - 52, 56, 56, { friction: 0.05, frictionAir: 0.01, restitution: 0 });
    Matter.Composite.add(engine.world, [ground, block]);
    return {
      tick: () => {
        const s = state.current;
        Matter.Body.setMass(block, s.m);
        const net = Math.max(0, s.F - s.mu * s.m * 9.8);
        // Scale N -> matter force so motion is visible but controllable.
        Matter.Body.applyForce(block, block.position, { x: net * 0.00035, y: 0 });
        if (block.position.x > W - 34) Matter.Body.setPosition(block, { x: 44, y: H - 52 }), Matter.Body.setVelocity(block, { x: 0, y: 0 });
      },
      draw: (ctx) => {
        ctx.fillStyle = "#334155"; ctx.fillRect(0, H - 24, W, 6);
        const s = state.current;
        ctx.save(); ctx.translate(block.position.x, block.position.y); ctx.rotate(block.angle);
        ctx.fillStyle = "#F59E0B"; ctx.fillRect(-28, -28, 56, 56);
        ctx.fillStyle = "#0F172A"; ctx.font = "bold 14px sans-serif"; ctx.textAlign = "center"; ctx.fillText(`${s.m} kg`, 0, 5); ctx.restore();
        ctx.strokeStyle = "#38BDF8"; ctx.lineWidth = 4; ctx.beginPath();
        ctx.moveTo(block.position.x + 30, block.position.y - 10);
        ctx.lineTo(block.position.x + 30 + Math.min(90, s.F * 1.6), block.position.y - 10); ctx.stroke();
        label(ctx, `F = ${s.F} N →`, 16, 28); label(ctx, `friction μmg = ${(s.mu * s.m * 9.8).toFixed(1)} N`, 16, 48, "#FCA5A5");
      },
    };
  }, []);
  return (
    <div className="space-y-4">
      <canvas ref={ref} style={{ width: "100%", aspectRatio: "360/200" }} className="touch-none rounded-2xl bg-slate-950" role="img" aria-label="Block pushed by a force against friction" />
      <Readout items={[["Net force", `${Math.max(0, F - mu * m * 9.8).toFixed(1)} N`], ["Acceleration a", `${a.toFixed(2)} m/s²`], ["State", a > 0 ? "Moving" : "At rest"]]} />
      <div className="grid gap-1 sm:grid-cols-3 sm:gap-4">
        <Slider label="Force F" value={F} min={0} max={80} unit=" N" onChange={setF} />
        <Slider label="Mass m" value={m} min={1} max={15} unit=" kg" onChange={setM} />
        <Slider label="Friction μ" value={mu} min={0} max={0.8} step={0.05} unit="" onChange={setMu} />
      </div>
    </div>
  );
}

export function PendulumLab() {
  const [L, setL] = useState(1); const [g, setG] = useState(9.8);
  const state = useRef({ L, g }); state.current = { L, g };
  const T = 2 * Math.PI * Math.sqrt(L / g);
  const ref = useMatter((engine, W, H) => {
    const anchor = { x: W / 2, y: 26 };
    const len = () => 70 + state.current.L * 55;
    const bob = Matter.Bodies.circle(anchor.x + 90, anchor.y + len() * 0.72, 20, { frictionAir: 0.008, restitution: 0.2 });
    const rod = Matter.Constraint.create({ pointA: anchor, bodyB: bob, length: len(), stiffness: 1, damping: 0 });
    Matter.Composite.add(engine.world, [bob, rod]);
    const canvas = () => document.querySelector<HTMLCanvasElement>("canvas[data-pendulum]");
    let dragging = false;
    const pos = (e: PointerEvent) => {
      const c = canvas(); if (!c) return null; const r = c.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
    };
    const down = (e: PointerEvent) => { const p = pos(e); if (p && Math.hypot(p.x - bob.position.x, p.y - bob.position.y) < 44) { dragging = true; Matter.Body.setVelocity(bob, { x: 0, y: 0 }); } };
    const move = (e: PointerEvent) => { if (!dragging) return; const p = pos(e); if (p) { Matter.Body.setPosition(bob, p); Matter.Body.setVelocity(bob, { x: 0, y: 0 }); } };
    const up = () => { dragging = false; };
    const c = canvas();
    c?.addEventListener("pointerdown", down); c?.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return {
      tick: () => { engine.gravity.y = state.current.g / 9.8; rod.length = len(); },
      draw: (ctx) => {
        ctx.strokeStyle = "#38BDF8"; ctx.lineWidth = 3; ctx.beginPath();
        ctx.moveTo(anchor.x, anchor.y); ctx.lineTo(bob.position.x, bob.position.y); ctx.stroke();
        ctx.fillStyle = "#F8FAFC"; ctx.beginPath(); ctx.arc(anchor.x, anchor.y, 6, 0, 7); ctx.fill();
        ctx.fillStyle = "#F59E0B"; ctx.beginPath(); ctx.arc(bob.position.x, bob.position.y, 20, 0, 7); ctx.fill();
        ctx.strokeStyle = "#0F172A"; ctx.lineWidth = 3; ctx.stroke();
        label(ctx, "Drag the bob, then release", 16, 28);
        label(ctx, `L = ${state.current.L.toFixed(2)} m · g = ${state.current.g} m/s²`, 16, H - 14, "#FCD34D");
      },
    };
  }, []);
  return (
    <div className="space-y-4">
      <canvas ref={ref} data-pendulum="1" style={{ width: "100%", aspectRatio: "360/200" }} className="touch-none rounded-2xl bg-slate-950" role="img" aria-label="Draggable pendulum bob" />
      <Readout items={[["Period T", `${T.toFixed(2)} s`], ["Frequency", `${(1 / T).toFixed(2)} Hz`], ["Length L", `${L.toFixed(2)} m`]]} />
      <div className="grid gap-1 sm:grid-cols-2 sm:gap-4">
        <Slider label="Length L" value={L} min={0.4} max={1.8} step={0.05} unit=" m" onChange={setL} />
        <Slider label="Gravity g" value={g} min={1.6} max={20} step={0.1} unit=" m/s²" onChange={setG} />
      </div>
    </div>
  );
}
