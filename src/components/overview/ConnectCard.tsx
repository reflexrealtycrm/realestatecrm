import { Plus } from "lucide-react";

export function ConnectCard({ className = "" }: { className?: string }) {
  return (
    <section
      className={`relative flex flex-col overflow-hidden rounded-[26px] p-4 text-white shadow-[0_24px_50px_-28px_rgba(255,61,127,0.6)] ${className}`}
      style={{
        background:
          "radial-gradient(60% 55% at 50% 50%, #ff3d7f 0%, #ff6fa0 40%, #f8b3c8 75%, #f6cbd8 100%)",
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-[13px] leading-snug text-white/90">
          Connect
          <br />
          99acres
        </h2>
        <span
          className="grid size-8 shrink-0 place-items-center rounded-full bg-white/40 text-white backdrop-blur"
          title="Portal connections are coming soon"
        >
          <Plus className="size-4" strokeWidth={1.5} aria-hidden />
        </span>
      </div>

      {/* concentric target */}
      <div className="relative mx-auto my-4 grid size-[76px] place-items-center rounded-full border border-white/50" aria-hidden>
        <div className="grid size-12 place-items-center rounded-full border border-white/70">
          <div className="grid size-6 place-items-center rounded-full bg-white/90">
            <div className="size-2.5 rounded-full bg-[#ff3d7f]" />
          </div>
        </div>
      </div>

      {/* "signal" waves made of arcs */}
      <div className="mt-auto flex items-center justify-center gap-1 text-white/80" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <span key={`l${i}`} className="h-3 w-1.5 rounded-l-full border-l border-current" style={{ opacity: 0.4 + i * 0.15 }} />
        ))}
        <span className="mx-1 size-2.5 rounded-full border border-current" />
        {[3, 2, 1, 0].map((i) => (
          <span key={`r${i}`} className="h-3 w-1.5 rounded-r-full border-r border-current" style={{ opacity: 0.4 + i * 0.15 }} />
        ))}
      </div>
      <p className="mt-2 text-center text-[10px] text-white/80">Coming soon</p>
    </section>
  );
}
