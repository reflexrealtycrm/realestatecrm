"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Pin, Search, StickyNote } from "lucide-react";
import { useLeadsStore } from "@/components/LeadsProvider";
import { StageBadge } from "@/components/StatusBadge";
import { Topbar } from "@/components/Topbar";
import { formatDateTime } from "@/lib/format";

export default function NotesPage() {
  const { leads } = useLeadsStore();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");

  const allNotes = leads
    .flatMap((lead) =>
      lead.notes.map((note) => ({
        ...note,
        leadId: lead.id,
        leadName: lead.name,
        leadStage: lead.stage,
        project: lead.projectsInterestedIn,
      })),
    )
    .filter((n) => {
      if (categoryFilter !== "All" && n.category !== categoryFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          n.leadName.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          n.project.toLowerCase().includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return (
    <div className="flex min-h-screen flex-col">
      <Topbar title="Notes & Extra Info" breadcrumb="Overview /" />

      <div className="space-y-4 p-4 lg:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[17px] font-semibold text-zinc-900">
              All Lead Notes ({allNotes.length})
            </h2>
            <p className="text-[12px] text-zinc-500">
              Includes stage move reasoning notes and extra info attached across all leads.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-md border border-[#e5e7eb] bg-white px-2.5 py-1.5 text-xs text-zinc-700"
            >
              <option value="All">All Categories</option>
              <option value="Stage Move Reason">Stage Move Reason</option>
              <option value="Call Summary">Call Summary</option>
              <option value="Site Visit">Site Visit</option>
              <option value="General">General</option>
              <option value="Extra Info">Extra Info</option>
            </select>

            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-zinc-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search notes or lead..."
                className="rounded-md border border-[#e5e7eb] bg-white py-1.5 pl-8 pr-3 text-xs text-zinc-900"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {allNotes.map((note) => (
            <article
              key={note.id}
              className="rounded-lg border border-[#e5e7eb] bg-white p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <Link
                    href={`/leads?leadId=${encodeURIComponent(note.leadId)}`}
                    className="text-[13.5px] font-semibold text-[#5b21b6] hover:underline"
                  >
                    {note.leadName}
                  </Link>
                  <p className="text-[11px] text-zinc-500">{note.project}</p>
                </div>
                <StageBadge stage={note.leadStage} />
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded bg-zinc-100 px-1.5 py-0.5 text-[10.5px] font-medium text-zinc-700">
                  <StickyNote className="size-3" />
                  {note.category}
                </span>
                {note.stageTransition && (
                  <span className="inline-flex items-center gap-1 rounded bg-[#f3f0ff] px-1.5 py-0.5 text-[10.5px] font-medium text-[#5b21b6]">
                    {note.stageTransition.from}
                    <ArrowRight className="size-2.5" />
                    {note.stageTransition.to}
                  </span>
                )}
                {note.pinned && (
                  <span className="inline-flex items-center gap-0.5 text-[10.5px] font-medium text-[#6d28d9]">
                    <Pin className="size-3" /> Pinned
                  </span>
                )}
              </div>

              <p className="mt-2 text-[12.5px] leading-relaxed text-zinc-800">
                {note.content}
              </p>

              {note.extraInfo && note.extraInfo.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-zinc-100 pt-2">
                  {note.extraInfo.map((ex, i) => (
                    <span
                      key={i}
                      className="rounded border border-[#e5e7eb] bg-[#f8f9fb] px-2 py-0.5 text-[11px]"
                    >
                      <span className="text-zinc-500">{ex.label}: </span>
                      <span className="font-medium text-zinc-900">{ex.value}</span>
                    </span>
                  ))}
                </div>
              )}

              <p className="mt-2.5 text-[11px] text-zinc-400">
                {note.author} · {formatDateTime(note.createdAt)}
              </p>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
