"use client";

import { useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Pencil,
  StickyNote,
  X,
} from "lucide-react";
import { LEAD_STAGES, type Lead, type LeadStage } from "@/lib/data";
import { formatDateTime, getInitials } from "@/lib/format";
import { useLeadsStore } from "../LeadsProvider";
import { StageBadge } from "../StatusBadge";

type Props = {
  leads: Lead[];
  selectedLeadId: string | null;
  compactSplit: boolean;
  onSelectLead: (lead: Lead) => void;
  onUpdatePhone: (leadId: string, phone: string) => void;
  onBulkMoveStage: (leadIds: string[], toStage: LeadStage, reason: string) => void;
  onBulkUpdateOwner: (leadIds: string[], owner: string) => void;
};

export function LeadsTableView({
  leads,
  selectedLeadId,
  compactSplit,
  onSelectLead,
  onUpdatePhone,
  onBulkMoveStage,
  onBulkUpdateOwner,
}: Props) {
  const { owners, isManager } = useLeadsStore();
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());
  const [editingPhoneId, setEditingPhoneId] = useState<string | null>(null);
  const [phoneDraft, setPhoneDraft] = useState("");
  const [pageSize, setPageSize] = useState(25);
  const [page, setPage] = useState(1);

  const [bulkStage, setBulkStage] = useState<LeadStage>("Qualified");
  const [bulkReason, setBulkReason] = useState("");
  const [showBulkStageForm, setShowBulkStageForm] = useState(false);

  const totalPages = Math.max(1, Math.ceil(leads.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const pageRows = leads.slice(startIndex, startIndex + pageSize);

  const allChecked =
    pageRows.length > 0 && pageRows.every((r) => checkedIds.has(r.id));

  function toggleAll() {
    if (allChecked) {
      setCheckedIds(new Set());
    } else {
      setCheckedIds(new Set(pageRows.map((r) => r.id)));
    }
  }

  function toggleOne(id: string) {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function startPhoneEdit(e: React.MouseEvent, lead: Lead) {
    e.stopPropagation();
    setEditingPhoneId(lead.id);
    setPhoneDraft(lead.phone);
  }

  function commitPhoneEdit(e: React.MouseEvent | React.FormEvent, leadId: string) {
    e.stopPropagation();
    e.preventDefault();
    if (phoneDraft.trim()) {
      onUpdatePhone(leadId, phoneDraft.trim());
    }
    setEditingPhoneId(null);
  }

  const selectedArray = Array.from(checkedIds).filter((id) =>
    leads.some((l) => l.id === id),
  );

  return (
    <div className="flex h-full flex-col rounded-lg border border-[#e5e7eb] bg-white">
      {/* Bulk Actions Bar when checkboxes selected */}
      {selectedArray.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b border-[#e5e7eb] bg-[#f5f3ff] px-3 py-2 text-xs">
          <span className="font-semibold text-[#5b21b6]">
            {selectedArray.length} selected
          </span>

          {!showBulkStageForm ? (
            <button
              type="button"
              onClick={() => setShowBulkStageForm(true)}
              className="rounded-md bg-[#6d28d9] px-2.5 py-1 text-[11.5px] font-medium text-white hover:bg-[#5b21b6]"
            >
              Change Stage (with Reason)
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              <select
                value={bulkStage}
                onChange={(e) => setBulkStage(e.target.value as LeadStage)}
                className="rounded-md border border-[#c4b5fd] bg-white px-2 py-1 text-[11.5px] text-zinc-800"
              >
                {LEAD_STAGES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={bulkReason}
                onChange={(e) => setBulkReason(e.target.value)}
                placeholder="Reason for stage move..."
                className="w-48 rounded-md border border-[#c4b5fd] bg-white px-2 py-1 text-[11.5px] text-zinc-800"
              />
              <button
                type="button"
                onClick={() => {
                  onBulkMoveStage(selectedArray, bulkStage, bulkReason);
                  setShowBulkStageForm(false);
                  setBulkReason("");
                  setCheckedIds(new Set());
                }}
                className="rounded-md bg-[#6d28d9] px-2.5 py-1 text-[11.5px] font-medium text-white"
              >
                Apply
              </button>
              <button
                type="button"
                onClick={() => setShowBulkStageForm(false)}
                className="rounded p-1 text-zinc-500 hover:bg-zinc-200"
              >
                <X className="size-3.5" />
              </button>
            </div>
          )}

          {isManager && (
          <select
            aria-label="Bulk assign owner"
            defaultValue=""
            onChange={(e) => {
              if (!e.target.value) return;
              onBulkUpdateOwner(selectedArray, e.target.value);
              setCheckedIds(new Set());
              e.target.value = "";
            }}
            className="rounded-md border border-[#e5e7eb] bg-white px-2 py-1 text-[11.5px] text-zinc-700"
          >
            <option value="" disabled>
              Reassign Owner...
            </option>
            {owners.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
          )}

          <button
            type="button"
            onClick={() => setCheckedIds(new Set())}
            className="ml-auto text-[11.5px] text-zinc-500 hover:text-zinc-900"
          >
            Clear
          </button>
        </div>
      )}

      {/* Table Wrapper */}
      <div className="erino-scroll flex-1 overflow-auto">
        <table
          className={`w-full border-collapse text-left text-[12px] ${
            compactSplit ? "min-w-[680px]" : "min-w-[1080px]"
          }`}
        >
          <thead className="sticky top-0 z-10 border-b border-[#e5e7eb] bg-[#f8f9fb] text-[11.5px] font-medium text-zinc-600">
            <tr>
              <th scope="col" className="w-10 px-3 py-2.5">
                <input
                  type="checkbox"
                  checked={allChecked}
                  onChange={toggleAll}
                  aria-label="Select all visible leads"
                  className="size-3.5 rounded border-zinc-300 accent-[#6d28d9]"
                />
              </th>
              <th scope="col" className="px-3 py-2.5">
                Leads
              </th>
              <th scope="col" className="px-3 py-2.5">
                Phone Number
              </th>
              <th scope="col" className="px-3 py-2.5">
                Email
              </th>
              <th scope="col" className="px-3 py-2.5">
                Source
              </th>
              {!compactSplit && (
                <>
                  <th scope="col" className="px-3 py-2.5">
                    Owner
                  </th>
                  <th scope="col" className="px-3 py-2.5">
                    Stage
                  </th>
                  <th scope="col" className="px-3 py-2.5">
                    Created At
                  </th>
                  <th scope="col" className="px-3 py-2.5">
                    Budget Range
                  </th>
                  <th scope="col" className="px-3 py-2.5">
                    Buying Timeline
                  </th>
                </>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#eef0f3] text-zinc-700">
            {pageRows.map((lead) => {
              const isSelected = selectedLeadId === lead.id;
              const isEditingPhone = editingPhoneId === lead.id;
              return (
                <tr
                  key={lead.id}
                  onClick={() => onSelectLead(lead)}
                  className={`group cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-[#ede9fe]/70"
                      : "hover:bg-[#f8f9fb]"
                  }`}
                >
                  <td
                    className="px-3 py-2.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <input
                      type="checkbox"
                      checked={checkedIds.has(lead.id)}
                      onChange={() => toggleOne(lead.id)}
                      aria-label={`Select ${lead.name}`}
                      className="size-3.5 rounded border-zinc-300 accent-[#6d28d9]"
                    />
                  </td>

                  {/* Leads Name + Avatar + Notes Indicator */}
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-zinc-200 text-[10px] font-semibold text-zinc-700">
                        {getInitials(lead.name)}
                      </span>
                      <div className="min-w-0">
                        <span className="block truncate font-medium text-zinc-900">
                          {lead.name}
                        </span>
                        {compactSplit && (
                          <span className="block truncate text-[10.5px] text-zinc-400">
                            {lead.stage}
                          </span>
                        )}
                      </div>
                      {(lead.notes.length > 0 || lead.extraInfo.length > 0) && (
                        <span
                          title={`${lead.notes.length} note(s), ${lead.extraInfo.length} extra field(s)`}
                          className="ml-1 inline-flex items-center gap-0.5 rounded bg-[#f3f0ff] px-1.5 py-0.5 text-[10px] font-medium text-[#6d28d9]"
                        >
                          <StickyNote className="size-2.5" />
                          {lead.notes.length + lead.extraInfo.length}
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Phone Number with inline pencil edit */}
                  <td
                    className="whitespace-nowrap px-3 py-2.5"
                    onClick={(e) => isEditingPhone && e.stopPropagation()}
                  >
                    {isEditingPhone ? (
                      <form
                        onSubmit={(e) => commitPhoneEdit(e, lead.id)}
                        className="flex items-center gap-1"
                      >
                        <input
                          type="text"
                          value={phoneDraft}
                          onChange={(e) => setPhoneDraft(e.target.value)}
                          autoFocus
                          className="w-28 rounded border border-[#6d28d9] px-1.5 py-0.5 text-[11.5px] text-zinc-900 focus:outline-none"
                        />
                        <button
                          type="submit"
                          aria-label="Save phone"
                          className="rounded bg-[#6d28d9] p-0.5 text-white"
                        >
                          <Check className="size-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingPhoneId(null);
                          }}
                          aria-label="Cancel phone edit"
                          className="rounded p-0.5 text-zinc-400 hover:bg-zinc-200"
                        >
                          <X className="size-3" />
                        </button>
                      </form>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <span>{lead.phone || <span className="text-zinc-300">—</span>}</span>
                        <button
                          type="button"
                          onClick={(e) => startPhoneEdit(e, lead)}
                          aria-label={`Edit phone for ${lead.name}`}
                          className="rounded p-1 text-zinc-400 opacity-0 transition-opacity hover:bg-zinc-200/70 hover:text-zinc-800 group-hover:opacity-100"
                        >
                          <Pencil className="size-3" />
                        </button>
                      </div>
                    )}
                  </td>

                  <td className="max-w-[180px] truncate px-3 py-2.5 text-zinc-600">
                    {lead.email}
                  </td>

                  <td className="whitespace-nowrap px-3 py-2.5 text-zinc-800">
                    {lead.source}
                    {lead.subSource && <span className="block text-[10.5px] text-zinc-400">{lead.subSource}</span>}
                  </td>

                  {!compactSplit && (
                    <>
                      <td className="whitespace-nowrap px-3 py-2.5">
                        <div className="flex items-center gap-1.5">
                          <span className="grid size-5 place-items-center rounded-full bg-zinc-800 text-[9px] font-semibold text-white">
                            {getInitials(lead.owner)}
                          </span>
                          <span className="text-zinc-800">{lead.owner}</span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5">
                        <StageBadge stage={lead.stage} />
                        {lead.statusReason && <span className="mt-0.5 block text-[10.5px] text-zinc-500">{lead.statusReason}</span>}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-zinc-500">
                        {formatDateTime(lead.createdAt)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-zinc-700">
                        {lead.budgetRange || "—"}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-zinc-700">
                        {lead.buyingTimeline || "—"}
                      </td>
                    </>
                  )}
                </tr>
              );
            })}

            {pageRows.length === 0 && (
              <tr>
                <td
                  colSpan={compactSplit ? 5 : 10}
                  className="px-4 py-12 text-center text-xs text-zinc-400"
                >
                  No leads match the active filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer matching Erino Image 3 */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e5e7eb] px-3.5 py-2 text-[11.5px] text-zinc-500">
        <span>
          Showing {leads.length === 0 ? 0 : startIndex + 1} to{" "}
          {Math.min(startIndex + pageRows.length, leads.length)} of{" "}
          {leads.length} records
        </span>

        <div className="flex items-center gap-3">
          <label className="flex items-center gap-1.5">
            <span>Show:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="rounded border border-[#e5e7eb] bg-white px-1.5 py-0.5 text-[11.5px] text-zinc-700"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </label>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Previous page"
              className="rounded border border-[#e5e7eb] p-1 text-zinc-600 hover:bg-zinc-50 disabled:opacity-40"
            >
              <ChevronLeft className="size-3.5" />
            </button>
            <span className="px-1.5 text-zinc-700">
              Page {safePage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              aria-label="Next page"
              className="rounded border border-[#e5e7eb] p-1 text-zinc-600 hover:bg-zinc-50 disabled:opacity-40"
            >
              <ChevronRight className="size-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
