"use client";

import {
  Building2,
  Mail,
  Phone,
  Plus,
  StickyNote,
} from "lucide-react";
import { LEAD_STAGES, STAGE_META, type Lead, type LeadStage } from "@/lib/data";

type Props = {
  leads: Lead[];
  selectedLeadId: string | null;
  onSelectLead: (lead: Lead) => void;
  onRequestStageMove: (lead: Lead, toStage: LeadStage) => void;
};

export function LeadsSerialView({
  leads,
  selectedLeadId,
  onSelectLead,
  onRequestStageMove,
}: Props) {
  return (
    <div className="overflow-hidden rounded-lg border border-[#e5e7eb] bg-white">
      <div className="flex items-center justify-between border-b border-[#e5e7eb] bg-[#f8f9fb] px-4 py-2 text-[11px] font-medium text-zinc-500">
        <span>Serial List View (1 – {leads.length})</span>
        <span>Click any line to view or add Notes &amp; Extra Info</span>
      </div>

      <ol className="divide-y divide-[#eef0f3]">
        {leads.map((lead, idx) => {
          const serial = idx + 1;
          const isSelected = selectedLeadId === lead.id;
          const meta = STAGE_META[lead.stage];
          const latestNote = lead.notes[0];

          return (
            <li
              key={lead.id}
              onClick={() => onSelectLead(lead)}
              className={`group flex cursor-pointer flex-col gap-2 px-4 py-3 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                isSelected ? "bg-[#ede9fe]/65" : "hover:bg-[#f8f9fb]"
              }`}
            >
              {/* Left: Serial Number + Lead Identity + Contact */}
              <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
                <span className="grid size-7 shrink-0 place-items-center rounded-md border border-[#e5e7eb] bg-[#f8f9fb] text-[12px] font-bold text-zinc-700 group-hover:border-[#c4b5fd] group-hover:bg-[#f3f0ff] group-hover:text-[#5b21b6]">
                  {serial}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[13px] font-semibold text-zinc-900">
                      {lead.name}
                    </span>
                    <span className="text-[11px] text-zinc-400">#{lead.id}</span>
                    <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium text-zinc-600">
                      {lead.source}
                    </span>
                    {lead.followUpState === "Overdue" && (
                      <span className="rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-rose-600">
                        {lead.followUpLabel}
                      </span>
                    )}
                    {lead.followUpState === "Today" && (
                      <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                        Today Follow-up
                      </span>
                    )}
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-zinc-600">
                    <span className="inline-flex items-center gap-1">
                      <Phone className="size-3 text-zinc-400" />
                      {lead.phone}
                    </span>
                    <span className="inline-flex items-center gap-1 truncate">
                      <Mail className="size-3 text-zinc-400" />
                      {lead.email}
                    </span>
                    <span className="inline-flex items-center gap-1 truncate">
                      <Building2 className="size-3 text-zinc-400" />
                      {[lead.projectsInterestedIn, lead.requirementType, lead.budgetRange].filter(Boolean).join(" · ") || lead.source}
                    </span>
                  </div>

                  {latestNote && (
                    <p className="mt-1 line-clamp-1 text-[11px] text-zinc-500">
                      <span className="font-medium text-[#5b21b6]">Latest note:</span>{" "}
                      {latestNote.content}
                    </p>
                  )}
                </div>
              </div>

              {/* Right: Notes/Extra counts + Owner + Inline Stage Selector */}
              <div
                className="flex flex-wrap items-center gap-2 pl-10 sm:shrink-0 sm:pl-0"
                onClick={(e) => e.stopPropagation()}
              >
                {lead.notes.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onSelectLead(lead)}
                    className="inline-flex items-center gap-1 rounded bg-[#f3f0ff] px-2 py-1 text-[10.5px] font-medium text-[#5b21b6] hover:bg-[#ede9fe]"
                  >
                    <StickyNote className="size-3" />
                    {lead.notes.length}
                  </button>
                )}

                {lead.extraInfo.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onSelectLead(lead)}
                    className="inline-flex items-center gap-0.5 rounded bg-zinc-100 px-2 py-1 text-[10.5px] font-medium text-zinc-700 hover:bg-zinc-200"
                  >
                    <Plus className="size-3" />
                    {lead.extraInfo.length} info
                  </button>
                )}

                <span className="hidden text-[11px] text-zinc-500 md:inline">
                  {lead.owner}
                </span>

                <select
                  aria-label={`Change stage for ${lead.name}`}
                  value={lead.stage}
                  onChange={(e) => {
                    const next = e.target.value as LeadStage;
                    if (next !== lead.stage) onRequestStageMove(lead, next);
                  }}
                  className={`rounded-md px-2 py-1 text-[11px] font-semibold focus:outline-none focus:ring-2 focus:ring-[#6d28d9]/25 ${meta.pillBg} ${meta.pillText}`}
                >
                  {LEAD_STAGES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </li>
          );
        })}

        {leads.length === 0 && (
          <li className="px-4 py-12 text-center text-xs text-zinc-400">
            No leads match your search or filters.
          </li>
        )}
      </ol>
    </div>
  );
}
