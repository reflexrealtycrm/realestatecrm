import Link from "next/link";
import { Building2, Home, Trees } from "lucide-react";
import { DotNumber } from "../DotNumber";
import { leads } from "@/lib/data";
import { formatINRShort } from "@/lib/format";
import { SectionHeader } from "./Card";

const icons = [Building2, Home, Trees];

// Top 3 projects by number of leads, from the sample data.
const projects = Object.entries(
  leads.reduce<Record<string, typeof leads>>((acc, lead) => {
    (acc[lead.project] ??= []).push(lead);
    return acc;
  }, {}),
)
  .map(([name, items]) => ({
    name: name.split(",")[0],
    fullName: name,
    leads: items.length,
    booked: items.filter((l) => l.status === "Booked").length,
    avgBudget: items.reduce((sum, l) => sum + l.budget, 0) / items.length,
  }))
  .sort((a, b) => b.leads - a.leads)
  .slice(0, 3);

function MiniChart({ variant }: { variant: number }) {
  if (variant === 0) {
    return (
      <div className="flex h-6 items-end gap-[3px]" aria-hidden>
        {Array.from({ length: 22 }, (_, i) => (
          <span key={i} className="w-px bg-zinc-400" style={{ height: 6 + ((i * 7) % 5) * 3, opacity: i > 15 ? 1 : 0.45 }} />
        ))}
      </div>
    );
  }
  if (variant === 1) {
    return (
      <svg viewBox="0 0 120 24" className="h-6 w-full" aria-hidden>
        <path d="M0 14 C15 4, 25 4, 35 12 S55 22, 70 12 S95 2, 108 10" fill="none" stroke="#3f3f46" strokeWidth={1.2} />
        <path d="M108 10 l6 3 l-6 3 z" fill="#3f3f46" />
      </svg>
    );
  }
  return (
    <div className="flex h-6 items-end gap-[5px]" aria-hidden>
      {Array.from({ length: 16 }, (_, i) => (
        <span key={i} className="flex flex-col gap-[3px]">
          {Array.from({ length: 1 + ((i * 5) % 3) }, (_, j) => (
            <span key={j} className="size-[3px] rounded-full bg-zinc-500" style={{ opacity: i > 10 ? 1 : 0.4 }} />
          ))}
        </span>
      ))}
    </div>
  );
}

export function ProjectsSection({ className = "" }: { className?: string }) {
  return (
    <section className={className}>
      <SectionHeader title="Projects" subtitle="A snapshot of how each project is selling." href="/leads" />
      <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {projects.map((p, i) => {
          const Icon = icons[i % icons.length];
          return (
            <li key={p.fullName}>
              <Link
                href={`/leads?q=${encodeURIComponent(p.name)}`}
                className="flex h-full flex-col rounded-[22px] bg-[#f7f7f8] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_18px_40px_-24px_rgba(0,0,0,0.18)] transition-transform hover:-translate-y-0.5"
              >
                <div className="flex items-center gap-2">
                  <span className="grid size-7 place-items-center rounded-full bg-white text-zinc-600">
                    <Icon className="size-3.5" strokeWidth={1.5} aria-hidden />
                  </span>
                  <span className="truncate text-[11px] text-zinc-500">{p.name}</span>
                </div>
                <p className="mt-5 flex items-end gap-1.5 text-zinc-800">
                  <DotNumber value={p.leads} className="h-6" />
                  <span className="text-[10px] text-zinc-500">leads</span>
                </p>
                <p className="mt-1 text-[10px] text-zinc-400">
                  {p.booked} booked · avg {formatINRShort(p.avgBudget)}
                </p>
                <div className="mt-4">
                  <MiniChart variant={i} />
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
