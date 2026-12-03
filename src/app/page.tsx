"use client";

import Link from "next/link";
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  GitBranch,
  Layers,
  StickyNote,
} from "lucide-react";
import { useLeadsStore } from "@/components/LeadsProvider";
import { StageBadge } from "@/components/StatusBadge";
import { Topbar } from "@/components/Topbar";
import { formatDateTime, formatINRShort } from "@/lib/format";

export default function DashboardPage() {
  const { leads, overdueLeadsCount } = useLeadsStore();

  const openLeads = leads.filter((l) => l.recordStatus === "Open");
  const todaysLeads = openLeads.filter((l) => l.followUpState === "Today");
  const bookedLeads = leads.filter((l) => l.stage === "Booked");
  const pipelineValue = openLeads.reduce((sum, l) => sum + l.budgetAmount, 0);

  const recentNotes = leads
    .flatMap((lead) =>
      lead.notes.map((note) => ({
        ...note,
        leadId: lead.id,
        leadName: lead.name,
        project: lead.projectsInterestedIn,
      })),
    )
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 6);

  return (
    <div className="flex min-h-screen flex-col">
      <Topbar title="Dashboard" breadcrumb="Overview /" />

      <div className="space-y-4 p-4 lg:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[17px] font-semibold tracking-tight text-zinc-900">
            Sales Overview
          </h2>
          <Link
            href="/leads"
            className="inline-flex items-center gap-1.5 rounded-md bg-[#6d28d9] px-3.5 py-2 text-[12px] font-medium text-white shadow-xs hover:bg-[#5b21b6]"
          >
            <GitBranch className="size-3.5" />
            Open Leads Pipeline
          </Link>
        </div>

        {/* Essential KPI Row */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            label="Open Leads"
            value={String(openLeads.length)}
            sub={`${formatINRShort(pipelineValue)} active pipeline`}
            icon={Layers}
            tone="purple"
            href="/leads"
          />
          <KpiCard
            label="Today's Follow-ups"
            value={String(todaysLeads.length)}
            sub="Scheduled for today"
            icon={CalendarClock}
            tone="amber"
            href="/leads"
          />
          <KpiCard
            label="Overdue"
            value={String(overdueLeadsCount)}
            sub="Needs immediate follow-up"
            icon={AlertCircle}
            tone="rose"
            href="/leads?filter=overdue"
          />
          <KpiCard
            label="Booked"
            value={String(bookedLeads.length)}
            sub="Closed won units"
            icon={CheckCircle2}
            tone="emerald"
            href="/leads?stage=Booked"
          />
        </div>

        {/* Two Core Actionable Panels */}
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <section className="rounded-xl border border-[#e5e7eb] bg-white p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-[13.5px] font-semibold text-zinc-900">
                Today&apos;s Work Leads
              </h3>
              <Link
                href="/leads"
                className="text-[11.5px] font-medium text-[#6d28d9] hover:underline"
              >
                View all
              </Link>
            </div>
            <ul className="divide-y divide-[#eef0f3]">
              {openLeads.slice(0, 7).map((lead) => (
                <li key={lead.id}>
                  <Link
                    href={`/leads?leadId=${encodeURIComponent(lead.id)}`}
                    className="flex items-center justify-between gap-2 py-2.5 text-[12px] hover:bg-zinc-50"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-zinc-900">
                        {lead.name}
                      </p>
                      <p className="truncate text-[11px] text-zinc-500">
                        {lead.projectsInterestedIn} · {lead.owner}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <StageBadge stage={lead.stage} />
                      <span
                        className={`text-[10px] font-medium ${
                          lead.followUpState === "Overdue"
                            ? "text-rose-600"
                            : lead.followUpState === "Today"
                              ? "text-emerald-600"
                              : "text-zinc-400"
                        }`}
                      >
                        {lead.followUpLabel}
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-xl border border-[#e5e7eb] bg-white p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-[13.5px] font-semibold text-zinc-900">
                <StickyNote className="size-4 text-[#6d28d9]" />
                Recent Lead Notes &amp; Reasons
              </h3>
              <Link
                href="/notes"
                className="text-[11.5px] font-medium text-[#6d28d9] hover:underline"
              >
                All notes
              </Link>
            </div>
            <ul className="space-y-2.5">
              {recentNotes.map((note) => (
                <li
                  key={note.id}
                  className="rounded-lg border border-[#eef0f3] bg-[#f8f9fb] p-2.5 text-[11.5px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={`/leads?leadId=${encodeURIComponent(note.leadId)}`}
                      className="font-semibold text-[#5b21b6] hover:underline"
                    >
                      {note.leadName}
                    </Link>
                    <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-medium text-zinc-600 ring-1 ring-zinc-200">
                      {note.category}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-zinc-700">{note.content}</p>
                  <p className="mt-1 text-[10px] text-zinc-400">
                    {note.author} · {formatDateTime(note.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

function KpiCard({
  label,
  value,
  sub,
  icon: Icon,
  tone,
  href,
}: {
  label: string;
  value: string;
  sub: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: "purple" | "rose" | "amber" | "emerald";
  href: string;
}) {
  const toneCls = {
    purple: "bg-[#ede9fe] text-[#6d28d9]",
    rose: "bg-rose-50 text-rose-600",
    amber: "bg-amber-50 text-amber-600",
    emerald: "bg-emerald-50 text-emerald-600",
  }[tone];

  return (
    <Link
      href={href}
      className="flex items-start justify-between rounded-xl border border-[#e5e7eb] bg-white p-4 transition-shadow hover:shadow-sm"
    >
      <div>
        <p className="text-[11.5px] font-medium text-zinc-500">{label}</p>
        <p className="mt-1 text-[24px] font-bold tracking-tight text-zinc-900">
          {value}
        </p>
        <p className="mt-0.5 text-[11px] text-zinc-400">{sub}</p>
      </div>
      <span className={`grid size-9 place-items-center rounded-lg ${toneCls}`}>
        <Icon className="size-4.5" />
      </span>
    </Link>
  );
}
