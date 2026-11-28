"use client";

import { useState } from "react";
import { ArrowUp } from "lucide-react";
import { monthlyBookings, yearlyBookings } from "@/lib/data";
import { formatINRShort } from "@/lib/format";

const CRORE = 10_000_000;
const TICKS = 4;

/** Rounds the axis top up to a clean number of crores (5, 10, 20, 40, 50...). */
function niceMax(maxValue: number): number {
  const rawStep = maxValue / CRORE / TICKS;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= rawStep) ?? rawStep;
  return step * TICKS * CRORE;
}

export function BookingsChart() {
  const [period, setPeriod] = useState<"monthly" | "yearly">("monthly");
  const [hovered, setHovered] = useState<number | null>(null);

  const data = period === "monthly" ? monthlyBookings : yearlyBookings;
  const max = niceMax(Math.max(...data.map((d) => d.value)));
  const peakIndex = data.reduce((best, d, i) => (d.value > data[best].value ? i : best), 0);
  const active = hovered ?? peakIndex;
  const total = data.reduce((sum, d) => sum + d.value, 0);

  return (
    <section className="rounded-2xl border border-slate-200/70 bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Booking Insights</h2>
          <p className="mt-3 flex items-center gap-2">
            <span className="text-3xl font-semibold tracking-tight text-slate-900">{formatINRShort(total)}</span>
            <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-50 px-1.5 py-0.5 text-xs font-medium text-emerald-600">
              <ArrowUp className="size-3" aria-hidden />
              4.9%
            </span>
          </p>
        </div>
        <div className="flex flex-col items-end gap-3">
          <div className="inline-flex rounded-full bg-slate-100 p-1 text-xs" role="group" aria-label="Chart period">
            {(["monthly", "yearly"] as const).map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={period === p}
                onClick={() => {
                  setPeriod(p);
                  setHovered(null);
                }}
                className={`rounded-full px-3 py-1 font-medium capitalize transition-colors ${
                  period === p ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
          <p className="flex items-center gap-1.5 text-xs text-slate-500">
            <span className="size-2 rounded-full bg-blue-600" /> Booking value
          </p>
        </div>
      </div>

      <div className="mt-6 flex gap-3">
        {/* Y axis */}
        <div className="flex h-52 flex-col justify-between pb-6 text-right text-xs text-slate-400">
          {Array.from({ length: TICKS + 1 }, (_, i) => (
            <span key={i} className="leading-none">
              {Number(((max / CRORE) * (TICKS - i)) / TICKS)} Cr
            </span>
          ))}
        </div>

        {/* Bars */}
        <div className="relative flex-1">
          <div className="pointer-events-none absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between">
            {Array.from({ length: TICKS + 1 }, (_, i) => (
              <div key={i} className="border-t border-dashed border-slate-200" />
            ))}
          </div>
          <div className="relative flex h-52 items-end gap-2 sm:gap-3" onMouseLeave={() => setHovered(null)}>
            {data.map((d, i) => {
              const isActive = i === active;
              return (
                <div key={d.label} className="flex h-full flex-1 flex-col items-center justify-end">
                  <button
                    type="button"
                    aria-label={`${d.label}: ${formatINRShort(d.value)}`}
                    onMouseEnter={() => setHovered(i)}
                    onFocus={() => setHovered(i)}
                    onBlur={() => setHovered(null)}
                    className="relative w-full max-w-9 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                    style={{ height: `calc((100% - 1.5rem) * ${d.value / max})` }}
                  >
                    <span
                      className={`absolute inset-0 rounded-full ${isActive ? "bg-gradient-to-t from-blue-600 to-blue-400" : ""}`}
                      style={
                        isActive
                          ? undefined
                          : { background: "repeating-linear-gradient(135deg, #e2e8f0 0 4px, #f8fafc 4px 8px)" }
                      }
                    />
                    {isActive && (
                      <span className="absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-blue-600 px-2 py-0.5 text-[11px] font-medium text-white shadow">
                        {formatINRShort(d.value)}
                      </span>
                    )}
                  </button>
                  <span className="mt-2 h-4 text-xs text-slate-500">{d.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
