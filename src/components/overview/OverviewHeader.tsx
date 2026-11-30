import Link from "next/link";
import { Search, UserRound } from "lucide-react";
import { DotNumber } from "../DotNumber";
import { MobileNav } from "../MobileNav";
import { leads } from "@/lib/data";
import { ActivityTimeline } from "./ActivityTimeline";
import { Greeting } from "./Greeting";

const count = (status: string) => leads.filter((l) => l.status === status).length;

const stats = [
  { value: leads.length, tag: "Total", lime: true },
  { value: count("Site Visit"), tag: "Site visits", lime: false },
  { value: count("Booked"), tag: "Booked", lime: false },
  { value: count("Lost"), tag: "Lost", lime: false },
];

export function OverviewHeader({ className = "" }: { className?: string }) {
  return (
    <div className={`flex min-w-0 flex-col ${className}`}>
      <MobileNav className="mb-5 lg:hidden" />

      <div className="flex flex-wrap items-start justify-between gap-4">
        <Greeting name="Admin" />
        <div className="flex items-center gap-2">
          {/* Plain GET form: searching opens the leads page with ?q= */}
          <form action="/leads" role="search" className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-zinc-400" strokeWidth={1.5} aria-hidden />
            <input
              type="search"
              name="q"
              aria-label="Search leads"
              placeholder="Search leads"
              className="w-44 rounded-full bg-white/80 py-2 pl-9 pr-3 text-[12px] text-zinc-900 shadow-[0_4px_12px_-6px_rgba(0,0,0,0.2)] placeholder:text-zinc-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-zinc-900/5 sm:w-56"
            />
          </form>
          <Link
            href="/leads"
            aria-label="Open all leads"
            className="grid size-9 place-items-center rounded-full bg-white/80 text-zinc-700 shadow-[0_4px_12px_-6px_rgba(0,0,0,0.2)] hover:bg-white"
          >
            <UserRound className="size-4" strokeWidth={1.5} aria-hidden />
          </Link>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-x-10 gap-y-4">
        <Link
          href="/leads"
          className="text-[24px] tracking-[-0.03em] text-zinc-400 transition-colors hover:text-zinc-900"
        >
          Leads
        </Link>
        <dl className="contents">
          {stats.map((s) => (
            <div key={s.tag} className="flex items-center gap-2.5">
              <dt className="order-2">
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] ${
                    s.lime ? "bg-[#d9f536] text-zinc-900" : "bg-white/80 text-zinc-500"
                  }`}
                >
                  {s.tag}
                </span>
              </dt>
              <dd className="order-1 text-zinc-800">
                <DotNumber value={s.value} className="h-7" />
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <ActivityTimeline className="mt-6" />
    </div>
  );
}
