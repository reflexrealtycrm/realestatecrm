import { MoreHorizontal } from "lucide-react";
import { monthlyTarget } from "@/lib/data";
import { formatINRShort } from "@/lib/format";

const SEGMENTS = 18;

export function TargetGauge() {
  const { achieved, target } = monthlyTarget;
  const percent = Math.round((achieved / target) * 1000) / 10;
  const filled = Math.round((percent / 100) * SEGMENTS);

  return (
    <section className="flex flex-col rounded-2xl border border-slate-200/70 bg-white p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-slate-900">Target Overview</h2>
        <MoreHorizontal className="size-5 text-slate-400" aria-hidden />
      </div>

      <div className="relative mx-auto mt-6 w-full max-w-64">
        <svg viewBox="0 0 200 110" className="w-full" role="img" aria-label={`${percent}% of monthly target achieved`}>
          {Array.from({ length: SEGMENTS }, (_, i) => {
            // Spread segments evenly along a half circle, left (180°) to right (0°).
            const angle = 180 - (i + 0.5) * (180 / SEGMENTS);
            const on = i < filled;
            const lightness = 45 + (i / SEGMENTS) * 25;
            return (
              <rect
                key={i}
                x={100 - 4.5}
                y={100 - 92}
                width={9}
                height={30}
                rx={4.5}
                fill={on ? `hsl(221 83% ${lightness}%)` : "#e2e8f0"}
                transform={`rotate(${90 - angle} 100 100)`}
              />
            );
          })}
        </svg>
        <div className="absolute inset-x-0 bottom-0 text-center">
          <p className="text-2xl font-semibold text-slate-900">{percent}%</p>
          <p className="text-xs text-slate-500">Target achieved</p>
        </div>
      </div>

      <div className="mt-auto pt-6">
        <div className="flex items-end justify-between text-sm">
          <div>
            <p className="text-xs text-slate-500">Achieved</p>
            <p className="font-semibold text-slate-900">{formatINRShort(achieved)}</p>
          </div>
          <p className="text-xs text-slate-500">
            Target <span className="font-semibold text-slate-900">{formatINRShort(target)}</span>
          </p>
        </div>
        <div className="mt-2 h-2 rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-blue-600" style={{ width: `${percent}%` }} />
        </div>
      </div>
    </section>
  );
}
