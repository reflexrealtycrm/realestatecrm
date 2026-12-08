"use client";

import { useState } from "react";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { useLeadsStore } from "@/components/LeadsProvider";
import { whatsAppReminderUrl } from "@/components/leads/LeadSiteVisitsTab";
import { StageBadge } from "@/components/StatusBadge";
import { Topbar } from "@/components/Topbar";
import type { Lead, SiteVisit } from "@/lib/data";

type Row = { lead: Lead; visit: SiteVisit };

const STATUS_STYLE: Record<SiteVisit["status"], string> = {
  Scheduled: "bg-sky-50 text-sky-700",
  Completed: "bg-emerald-50 text-emerald-700",
  "No-show": "bg-amber-50 text-amber-700",
  Cancelled: "bg-zinc-100 text-zinc-600",
};

function localToday() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

export default function SiteVisitsPage() {
  const { leads, isManager, owners } = useLeadsStore();
  const [person, setPerson] = useState("All");
  const today = localToday();

  const rows: Row[] = leads
    .flatMap((lead) => (lead.siteVisits ?? []).map((visit) => ({ lead, visit })))
    .filter(({ visit }) => person === "All" || visit.assignee === person);
  const byTime = (a: Row, b: Row) =>
    `${a.visit.date} ${a.visit.time}`.localeCompare(`${b.visit.date} ${b.visit.time}`);

  const scheduled = rows.filter((r) => r.visit.status === "Scheduled");
  const sections: { title: string; hint: string; rows: Row[] }[] = [
    {
      title: "Needs outcome",
      hint: "Visit date has passed. Open the lead and mark it Completed, No-show or Cancelled.",
      rows: scheduled.filter((r) => r.visit.date < today).sort(byTime),
    },
    { title: "Today", hint: "", rows: scheduled.filter((r) => r.visit.date === today).sort(byTime) },
    { title: "Upcoming", hint: "", rows: scheduled.filter((r) => r.visit.date > today).sort(byTime) },
    {
      title: "Past visits",
      hint: "",
      rows: rows.filter((r) => r.visit.status !== "Scheduled").sort(byTime).reverse().slice(0, 50),
    },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <Topbar title="Site Visits" breadcrumb="Pipelines /" />

      <div className="space-y-4 p-4 lg:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[17px] font-semibold text-zinc-900">
              Site Visits ({scheduled.length} scheduled)
            </h2>
            <p className="text-[12px] text-zinc-500">
              Schedule visits from a lead&apos;s Visits tab. Click a visit to open the lead.
            </p>
          </div>
          {isManager && (
            <select
              aria-label="Filter by salesperson"
              value={person}
              onChange={(e) => setPerson(e.target.value)}
              className="rounded-md border border-[#e5e7eb] bg-white px-2 py-1.5 text-[12px] text-zinc-700"
            >
              <option value="All">All salespeople</option>
              {owners.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          )}
        </div>

        {rows.length === 0 && (
          <p className="rounded-lg border border-dashed border-[#e5e7eb] bg-white py-10 text-center text-[12.5px] text-zinc-400">
            No site visits yet. Open a lead and use the Visits tab to schedule one.
          </p>
        )}

        {sections.filter((section) => section.rows.length > 0).map((section) => (
          <section key={section.title} className="space-y-2">
            <div>
              <h3 className={`text-[13px] font-semibold ${section.title === "Needs outcome" ? "text-rose-700" : "text-zinc-900"}`}>
                {section.title} ({section.rows.length})
              </h3>
              {section.hint && <p className="text-[11.5px] text-zinc-500">{section.hint}</p>}
            </div>
            <div className="divide-y divide-[#eef0f3] rounded-lg border border-[#e5e7eb] bg-white">
              {section.rows.map(({ lead, visit }) => (
                <div key={visit.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[12.5px]">
                  <Link href={`/leads?leadId=${encodeURIComponent(lead.id)}`} className="min-w-0 flex-1 hover:underline">
                    <p className="font-medium text-zinc-900">
                      {visit.date} · {visit.time} — {lead.name}
                    </p>
                    <p className="truncate text-[11.5px] text-zinc-500">
                      {visit.project} · with {visit.assignee}
                      {visit.feedback ? ` · ${visit.feedback}` : ""}
                    </p>
                  </Link>
                  <div className="flex items-center gap-2">
                    <StageBadge stage={lead.stage} />
                    <span className={`rounded-full px-2 py-0.5 text-[10.5px] font-medium ${STATUS_STYLE[visit.status]}`}>
                      {visit.status}
                    </span>
                    {visit.status === "Scheduled" && visit.date >= today && (
                      <a
                        href={whatsAppReminderUrl(lead, visit)}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Send WhatsApp reminder to the client"
                        aria-label={`Send WhatsApp reminder to ${lead.name}`}
                        className="grid size-7 place-items-center rounded-md border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                      >
                        <MessageCircle className="size-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
