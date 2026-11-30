import { DotNumber } from "../DotNumber";

// Layered blurred-looking gradients (radial "blobs" over a base wash).
const backgrounds = {
  green:
    "radial-gradient(110% 80% at 50% 110%, #238a30 0%, #3fae45 45%, rgba(63,174,69,0) 80%), linear-gradient(180deg, #f6be8c 0%, #d6d97c 18%, #86cc5c 40%, #45b649 68%, #2b9636 100%)",
  orange:
    "radial-gradient(55% 65% at 50% 55%, #ff6a00 0%, #ff8a2a 35%, rgba(255,150,80,0.55) 62%, rgba(255,150,80,0) 85%), linear-gradient(135deg, #c9d5e2 0%, #e9d3c3 50%, #cdd7e3 100%)",
};

/** Dotted "bar chart" footer: dots lit up to each column's height; one stretch is brighter. */
function DotBars() {
  const cols = 44;
  const rows = 5;
  const heights = Array.from({ length: cols }, (_, i) => 1 + ((i * 7 + (i % 5) * 3) % rows));
  return (
    <svg viewBox={`0 0 ${cols * 8} ${rows * 8}`} className="h-8 w-full" preserveAspectRatio="none" aria-hidden>
      {heights.flatMap((h, c) =>
        Array.from({ length: h }, (_, r) => (
          <circle
            key={`${c}-${r}`}
            cx={c * 8 + 4}
            cy={(rows - 1 - r) * 8 + 4}
            r={1.6}
            fill="white"
            fillOpacity={c >= 24 && c <= 31 ? 1 : 0.4}
          />
        )),
      )}
    </svg>
  );
}

/** Ruler of thin ticks with one tall highlighted tick. */
function Ruler() {
  const ticks = 56;
  const marker = 34;
  return (
    <div className="flex h-8 items-end justify-between" aria-hidden>
      {Array.from({ length: ticks }, (_, i) => (
        <span
          key={i}
          className="w-px rounded-full bg-white"
          style={{
            height: i === marker ? 30 : i % 5 === 0 ? 16 : 9,
            opacity: i === marker ? 1 : 0.45,
            width: i === marker ? 2 : 1,
          }}
        />
      ))}
    </div>
  );
}

export function ScoreCard({
  title,
  value,
  note,
  tone,
  className = "",
}: {
  title: string;
  value: number;
  note: string;
  tone: keyof typeof backgrounds;
  className?: string;
}) {
  return (
    <section
      className={`relative flex min-h-[230px] flex-col items-center overflow-hidden rounded-[26px] p-5 text-center text-white shadow-[0_24px_50px_-28px_rgba(0,0,0,0.35)] ${className}`}
      style={{ background: backgrounds[tone] }}
    >
      <h2 className="text-[12px] text-white/85">{title}</h2>
      <div className="mt-auto pt-6">
        <DotNumber value={value} color="white" className="mx-auto h-[52px] drop-shadow-[0_2px_8px_rgba(0,0,0,0.12)]" />
        <p className="mt-2 text-[11px] italic text-white/90">{note}</p>
      </div>
      <div className="mt-auto w-full pt-5">{tone === "green" ? <DotBars /> : <Ruler />}</div>
    </section>
  );
}
