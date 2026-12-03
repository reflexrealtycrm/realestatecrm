"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useLeadsStore } from "@/components/LeadsProvider";
import { Topbar } from "@/components/Topbar";
import { formatDateTime, getInitials } from "@/lib/format";

export default function ActivitiesPage() {
  const { leads } = useLeadsStore();

  const activities = leads
    .flatMap((lead) =>
      lead.activities.map((act) => ({
        ...act,
        leadId: lead.id,
        leadName: lead.name,
      })),
    )
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  return (
    <div className="flex min-h-screen flex-col">
      <Topbar title="Activities" breadcrumb="Overview /" />

      <div className="mx-auto w-full max-w-4xl space-y-4 p-4 lg:p-6">
        <div>
          <h2 className="text-[17px] font-semibold text-zinc-900">
            Workspace Activity Timeline ({activities.length})
          </h2>
          <p className="text-[12px] text-zinc-500">
            Every stage drag-and-drop move, reasoning note, owner change, call, and field update.
          </p>
        </div>

        <div className="divide-y divide-[#eef0f3] rounded-lg border border-[#e5e7eb] bg-white">
          {activities.map((act) => (
            <div key={act.id} className="flex items-start justify-between gap-4 p-4 text-[12px]">
              <div className="flex items-start gap-3">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-zinc-900 text-[10px] font-semibold text-white">
                  {getInitials(act.actor)}
                </span>
                <div>
                  <p className="font-medium text-zinc-900">
                    {act.title}{" "}
                    <Link
                      href={`/leads?leadId=${encodeURIComponent(act.leadId)}`}
                      className="text-[#6d28d9] hover:underline"
                    >
                      ({act.leadName})
                    </Link>
                  </p>
                  {act.fromValue && act.toValue && (
                    <div className="mt-1 inline-flex items-center gap-2 rounded bg-[#f8f9fb] px-2 py-1 text-[11px] ring-1 ring-[#e5e7eb]">
                      <span>{act.fromValue}</span>
                      <ArrowRight className="size-3 text-[#6d28d9]" />
                      <span className="font-semibold text-zinc-900">{act.toValue}</span>
                    </div>
                  )}
                  {act.description && (
                    <p className="mt-1 text-zinc-600">{act.description}</p>
                  )}
                </div>
              </div>
              <span className="shrink-0 text-[11px] text-zinc-400">
                {formatDateTime(act.timestamp)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
