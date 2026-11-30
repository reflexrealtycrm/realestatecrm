import { topProperties, type PropertyTone } from "@/lib/data";
import { formatINRShort } from "@/lib/format";
import { SectionHeader } from "./Card";

// Glossy sphere colours: highlight, mid, shade.
const spheres: Record<PropertyTone, [string, string, string]> = {
  green: ["#e9fbe3", "#5fcf68", "#1f7a32"],
  blue: ["#eef4ff", "#7ea6f5", "#3456b8"],
  orange: ["#fff1e6", "#f59a4a", "#b4471c"],
};

function Sphere({ tone }: { tone: PropertyTone }) {
  const [hi, mid, shade] = spheres[tone];
  return (
    <div className="relative mx-auto mt-3 size-16" aria-hidden>
      <div
        className="size-16 rounded-full"
        style={{ background: `radial-gradient(circle at 34% 28%, #fff 0%, ${hi} 12%, ${mid} 48%, ${shade} 100%)` }}
      />
      <div className="absolute -bottom-2 left-1/2 h-2 w-12 -translate-x-1/2 rounded-full bg-black/15 blur-sm" />
    </div>
  );
}

export function TopProperties({ className = "" }: { className?: string }) {
  return (
    <section className={className}>
      <SectionHeader title="Top properties for you" subtitle="Units buyers are asking about this week." href="/leads" />
      <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {topProperties.map((p) => (
          <li
            key={p.title}
            className="flex flex-col rounded-[22px] bg-[#f7f7f8] p-4 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_18px_40px_-24px_rgba(0,0,0,0.18)]"
          >
            <span
              className={`self-start rounded-full px-2 py-0.5 text-[10px] ${
                p.highlight ? "bg-[#d9f536] text-zinc-900" : "bg-white text-zinc-500"
              }`}
            >
              {p.tag}
            </span>
            <Sphere tone={p.tone} />
            <p className="mt-5 truncate text-[11px] text-zinc-500">{p.title}</p>
            <p className="text-[10px] text-zinc-400">{p.location}</p>
            <p className="mt-2 text-[16px] tracking-[-0.02em] text-zinc-900">{formatINRShort(p.price)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
