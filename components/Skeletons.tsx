import { Skeleton } from "@astryxdesign/core/Skeleton";

/* Animated lazy-loading skeletons (31 Dec 2026).
   Real Astryx Skeleton components, staggered by index (Astryx pulses them
   in a wave; globals.css adds an immediate GPU shimmer sweep so motion is
   visible from the first frame, and kills it under prefers-reduced-motion).
   Shapes match the content they replace, so there is no layout shift when
   the real content lands. Pure CSS animation: no extra JS, no timers,
   nothing blocking the main thread — loading speed is preserved. */

const sk = "eminence-skeleton";

function Region({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div role="status" aria-busy="true" aria-label={label} className={className}>
      <span className="sr-only">{label}</span>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}

/** One card-shaped placeholder: title line, two text lines, pill button. */
function CardSkeleton({ index = 0 }: { index?: number }) {
  return (
    <div className="rounded-3xl bg-white p-6 ring-1 ring-[#D2D2D7]">
      <Skeleton className={sk} width="55%" height={20} index={index} />
      <Skeleton className={`${sk} mt-4`} width="92%" height={14} index={index + 1} />
      <Skeleton className={`${sk} mt-2`} width="74%" height={14} index={index + 2} />
      <Skeleton className={`${sk} mt-5`} width={132} height={40} radius="rounded" index={index + 3} />
    </div>
  );
}

/** List of card skeletons — dashboard tests, practice, admin sections. */
export function CardListSkeleton({ label = "Loading…", count = 2, className = "" }: { label?: string; count?: number; className?: string }) {
  return (
    <Region label={label} className={className}>
      <div className="grid gap-4">
        {Array.from({ length: count }, (_, i) => <CardSkeleton key={i} index={i * 4} />)}
      </div>
    </Region>
  );
}

/** Portal page skeleton (dashboard / admin / mock / score auth + data wait):
    hero band lines + card list, matching the Portal layout. */
export function PortalSkeleton({ label = "Loading…" }: { label?: string }) {
  return (
    <Region label={label}>
      <Skeleton className={sk} width="min(420px,80%)" height={34} index={0} />
      <Skeleton className={`${sk} mt-3`} width="min(560px,92%)" height={16} index={1} />
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <CardSkeleton index={2} />
        <CardSkeleton index={6} />
      </div>
    </Region>
  );
}

/** Dark simulation-box skeleton for lazy Physics Lab chunks (matter-js /
    all-labs). Same dark surface + height as the real sim, so no jump. */
export function LabSkeleton({ label = "Loading simulation…", tall = false }: { label?: string; tall?: boolean }) {
  return (
    <Region label={label}>
      <div className={`rounded-2xl bg-slate-950 p-5 ${tall ? "min-h-[320px]" : "min-h-[176px]"}`}>
        <Skeleton className={`${sk} eminence-skeleton-dark`} width="46%" height={18} index={0} />
        <Skeleton className={`${sk} eminence-skeleton-dark mt-5`} width="100%" height={tall ? 170 : 84} index={1} />
        <div className="mt-5 flex gap-3">
          <Skeleton className={`${sk} eminence-skeleton-dark`} width={110} height={36} radius="rounded" index={2} />
          <Skeleton className={`${sk} eminence-skeleton-dark`} width={110} height={36} radius="rounded" index={3} />
        </div>
      </div>
    </Region>
  );
}

/** Whole-route skeleton for app/loading.tsx: instant animated placeholder
    on client navigation while the next route chunk loads. */
export function PageSkeleton() {
  return (
    <Region label="Loading page…" className="min-h-[100dvh] bg-[#F5F5F7]">
      <div className="border-b border-[#D2D2D7] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3 sm:px-8">
          <Skeleton className={sk} width={176} height={44} index={0} />
          <Skeleton className={sk} width={120} height={40} radius="rounded" index={1} />
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
        <Skeleton className={sk} width="min(640px,92%)" height={44} index={2} />
        <Skeleton className={`${sk} mt-4`} width="min(520px,84%)" height={44} index={3} />
        <Skeleton className={`${sk} mt-6`} width="min(560px,90%)" height={18} index={4} />
        <Skeleton className={`${sk} mt-2`} width="min(440px,76%)" height={18} index={5} />
        <div className="mt-8 flex flex-wrap gap-3">
          <Skeleton className={sk} width={168} height={48} radius="rounded" index={6} />
          <Skeleton className={sk} width={168} height={48} radius="rounded" index={7} />
        </div>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <CardSkeleton index={8} />
          <CardSkeleton index={12} />
          <CardSkeleton index={16} />
        </div>
      </div>
    </Region>
  );
}
