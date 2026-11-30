"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarCheck,
  CheckCircle2,
  FolderOpen,
  Handshake,
  PhoneCall,
  Sparkles,
  UserPlus,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { LEAD_STATUSES, leads, type LeadStatus } from "@/lib/data";

const statusIcons: Record<LeadStatus, LucideIcon> = {
  New: UserPlus,
  Contacted: PhoneCall,
  "Site Visit": CalendarCheck,
  Negotiation: Handshake,
  Booked: CheckCircle2,
  Lost: XCircle,
};

const statusCounts = LEAD_STATUSES.map((status) => ({
  status,
  count: leads.filter((l) => l.status === status).length,
}));

export function Logo() {
  return <span className="text-[15px] font-semibold lowercase tracking-tight text-zinc-900">propdesk</span>;
}

// "Leads" sits at the start of the overview stats row, so the sidebar only carries Overview.
const tabs = [{ label: "Overview", href: "/" }];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="sticky top-4 hidden h-[calc(100vh-2rem)] w-64 shrink-0 flex-col px-2 lg:flex">
      {/* Same height as the date line above the greeting, so "Overview" lines up with "Good morning". */}
      <div className="flex h-[18px] items-center">
        <Logo />
      </div>

      <nav aria-label="Main menu" className="mt-1 flex items-baseline gap-4">
        {tabs.map((tab) => {
          const active = pathname === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={`text-[36px] leading-tight tracking-[-0.035em] transition-colors ${
                active ? "text-zinc-900" : "text-zinc-400 hover:text-zinc-600"
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>

      <ul className="mt-6 space-y-2" aria-label="Leads by status">
        <li>
          <Link
            href="/leads"
            className={`flex items-center gap-2.5 rounded-full px-4 py-2.5 text-[13px] transition-colors ${
              pathname === "/leads"
                ? "bg-white text-zinc-900 shadow-[0_6px_18px_-8px_rgba(0,0,0,0.18)]"
                : "bg-white/70 text-zinc-700 hover:bg-white"
            }`}
          >
            <FolderOpen className="size-4" strokeWidth={1.5} aria-hidden />
            <span className="flex-1">All leads</span>
            <span className="text-[11px] text-zinc-400">{leads.length}</span>
          </Link>
        </li>
        {statusCounts.map(({ status, count }) => {
          const Icon = statusIcons[status];
          return (
            <li key={status}>
              <Link
                href={`/leads?status=${encodeURIComponent(status)}`}
                className="flex items-center gap-2.5 rounded-2xl bg-[#f1f1f3] px-4 py-3 text-[13px] text-zinc-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] transition-colors hover:bg-white"
              >
                <Icon className="size-4 text-zinc-500" strokeWidth={1.5} aria-hidden />
                <span className="flex-1">{status}</span>
                <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10px] text-zinc-500">{count} leads</span>
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="mt-auto mb-2 rounded-[22px] bg-[#f1f1f3] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
        <span className="inline-block rounded-full bg-[#d9f536] px-2.5 py-0.5 text-[10px] font-medium text-zinc-900">
          Coming soon
        </span>
        <p className="mt-3 flex items-center gap-1.5 text-[13px] text-zinc-900">
          <Sparkles className="size-3.5" strokeWidth={1.5} aria-hidden />
          PropDesk AI
        </p>
        <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
          Lead scoring and smart follow-up suggestions for your team.
        </p>
      </div>
    </aside>
  );
}
