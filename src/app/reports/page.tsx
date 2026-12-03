"use client";

import Link from "next/link";
import { BarChart3 } from "lucide-react";
import { useLeadsStore } from "@/components/LeadsProvider";
import { Topbar } from "@/components/Topbar";
import { LEAD_SOURCES, LEAD_STAGES, OWNERS, STAGE_META } from "@/lib/data";
import { formatINRShort } from "@/lib/format";

export default function ReportsPage() {
  const { leads } = useLeadsStore();

  const totalLeads = Math.max(1, leads.length);
  const totalPipelineValue = leads.reduce((s, l) => s + l.budgetAmount, 0);
  const bookedLeads = leads.filter((l) => l.stage === "Booked");
  const conversionRate = ((bookedLeads.length / totalLeads) * 100).toFixed(1);

  const byStage = LEAD_STAGES.map((stage) => {
    const items = leads.filter((l) => l.stage === stage);
    return {
      stage,
      count: items.length,
      pct: Math.round((items.length / totalLeads) * 100),
      value: items.reduce((s, l) => s + l.budgetAmount, 0),
    };
  });

  const bySource = LEAD_SOURCES.map((source) => {
    const items = leads.filter((l) => l.source === source);
    return {
      source,
      count: items.length,
      qualified: items.filter((l) =>
        [
          "Qualified",
          "Site Visit Scheduled",
          "Site Visit Completed",
          "Negotiation",
          "Booked",
        ].includes(l.stage),
      ).length,
      value: items.reduce((s, l) => s + l.budgetAmount, 0),
    };
  }).sort((a, b) => b.count - a.count);

  const byOwner = OWNERS.map((owner) => {
    const items = leads.filter((l) => l.owner === owner);
    return {
      owner,
      total: items.length,
      overdue: items.filter((l) => l.followUpState === "Overdue").length,
      notesCount: items.reduce((s, l) => s + l.notes.length, 0),
      value: items.reduce((s, l) => s + l.budgetAmount, 0),
    };
  }).sort((a, b) => b.total - a.total);

  return (
    <div className="flex min-h-screen flex-col">
      <Topbar title="Reports" breadcrumb="Overview /" />

      <div className="space-y-5 p-4 lg:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-[17px] font-semibold text-zinc-900">
              <BarChart3 className="size-4.5 text-[#6d28d9]" />
              Sales &amp; Pipeline Reports
            </h2>
            <p className="text-[12px] text-zinc-500">
              {leads.length} total leads · {formatINRShort(totalPipelineValue)} total value · {conversionRate}% booked rate
            </p>
          </div>
          <Link
            href="/leads"
            className="rounded-md bg-[#6d28d9] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#5b21b6]"
          >
            Inspect Pipeline
          </Link>
        </div>

        {/* Stage Conversion Funnel */}
        <section className="rounded-xl border border-[#e5e7eb] bg-white p-4">
          <h3 className="mb-3 text-[13.5px] font-semibold text-zinc-900">
            Stage Distribution
          </h3>
          <div className="space-y-2.5">
            {byStage.map((row) => {
              const meta = STAGE_META[row.stage];
              return (
                <div key={row.stage} className="space-y-1 text-[12px]">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-medium text-zinc-800">
                      <span className={`size-2 rounded-full ${meta.dotColor}`} />
                      {row.stage}
                    </span>
                    <span className="text-zinc-500">
                      {row.count} leads ({row.pct}%) · {formatINRShort(row.value)}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-zinc-100">
                    <div
                      className={`h-full rounded-full ${meta.dotColor}`}
                      style={{ width: `${Math.max(4, row.pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {/* Source Performance */}
          <section className="rounded-xl border border-[#e5e7eb] bg-white p-4">
            <h3 className="mb-3 text-[13.5px] font-semibold text-zinc-900">
              Leads by Source
            </h3>
            <table className="w-full text-left text-[12px]">
              <thead className="border-b border-[#e5e7eb] text-[11px] text-zinc-500">
                <tr>
                  <th className="py-2">Source</th>
                  <th className="py-2 text-right">Leads</th>
                  <th className="py-2 text-right">Qualified+</th>
                  <th className="py-2 text-right">Pipeline Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef0f3]">
                {bySource.map((s) => (
                  <tr key={s.source}>
                    <td className="py-2 font-medium text-zinc-900">{s.source}</td>
                    <td className="py-2 text-right text-zinc-700">{s.count}</td>
                    <td className="py-2 text-right text-emerald-700">{s.qualified}</td>
                    <td className="py-2 text-right font-medium text-zinc-900">
                      {formatINRShort(s.value)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* Team Leaderboard */}
          <section className="rounded-xl border border-[#e5e7eb] bg-white p-4">
            <h3 className="mb-3 text-[13.5px] font-semibold text-zinc-900">
              Owner Activity &amp; Pipeline
            </h3>
            <table className="w-full text-left text-[12px]">
              <thead className="border-b border-[#e5e7eb] text-[11px] text-zinc-500">
                <tr>
                  <th className="py-2">Owner</th>
                  <th className="py-2 text-right">Leads</th>
                  <th className="py-2 text-right">Notes</th>
                  <th className="py-2 text-right">Overdue</th>
                  <th className="py-2 text-right">Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef0f3]">
                {byOwner.map((o) => (
                  <tr key={o.owner}>
                    <td className="py-2 font-medium text-zinc-900">{o.owner}</td>
                    <td className="py-2 text-right text-zinc-700">{o.total}</td>
                    <td className="py-2 text-right text-[#6d28d9]">{o.notesCount}</td>
                    <td className="py-2 text-right text-rose-600">{o.overdue}</td>
                    <td className="py-2 text-right font-medium text-zinc-900">
                      {formatINRShort(o.value)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      </div>
    </div>
  );
}
