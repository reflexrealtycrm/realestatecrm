import { TrendingUp } from "lucide-react";

const COLUMNS = 46;
const GREY = "#c7c7cc";
const COLORS = [GREY, GREY, "#5bc46a", GREY, "#8db4f0", GREY, "#f28ba0", "#f5a25b"];
/** Column where the month changes. */
const MONTH_BREAK = 30;

// Deterministic "activity" so server and browser render the same dots.
const columns = Array.from({ length: COLUMNS }, (_, i) => {
  const dots = ((i * 7) % 3) + 1;
  return Array.from({ length: dots }, (_, j) => COLORS[(i * 5 + j * 3) % COLORS.length]);
});

export function ActivityTimeline({ className = "" }: { className?: string }) {
  return (
    <div className={`relative ${className}`}>
      <div className="flex h-[72px] items-center gap-[6px] overflow-hidden rounded-full bg-[#f1f1f3] px-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
        {columns.map((dots, i) => (
          <div key={i} className="relative flex flex-1 flex-col items-center justify-center gap-[3px]">
            {i === MONTH_BREAK ? (
              <span className="h-7 w-px rotate-12 bg-zinc-400" />
            ) : (
              dots.map((color, j) => (
                <span key={j} className="size-[5px] rounded-full" style={{ backgroundColor: color }} />
              ))
            )}
          </div>
        ))}
      </div>
      <span className="absolute bottom-2 left-8 text-[10px] text-zinc-500">November</span>
      <span
        className="absolute bottom-2 text-[10px] text-zinc-500"
        style={{ left: `calc(${(MONTH_BREAK / COLUMNS) * 100}% + 8px)` }}
      >
        December
      </span>

      {/* Frosted glass highlight pill */}
      <div className="absolute left-[18%] top-1/2 flex -translate-y-1/2 items-center gap-3 rounded-full border border-white/80 bg-white/55 px-5 py-2 shadow-[0_14px_30px_-14px_rgba(0,0,0,0.3)] backdrop-blur-md">
        <div>
          <p className="flex items-center gap-1.5 text-[13px] text-zinc-900">
            <TrendingUp className="size-3.5" strokeWidth={1.5} aria-hidden />
            Bookings improving
          </p>
          <p className="text-[11px] text-zinc-400">+3.2% last 30 days</p>
        </div>
        <span className="flex h-5 items-end gap-[2px]" aria-hidden>
          {[10, 16, 8, 20, 12].map((h, i) => (
            <span
              key={i}
              className="w-[2px] rounded-full"
              style={{ height: h, background: "linear-gradient(180deg, #f28ba0, #8db4f0, #f5d76e)" }}
            />
          ))}
        </span>
      </div>
    </div>
  );
}
