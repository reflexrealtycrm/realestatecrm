"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Pencil, Trash2, UserPlus, X } from "lucide-react";
import { useLeadsStore } from "@/components/LeadsProvider";
import { formatDate, formatINR, getInitials } from "@/lib/format";
import {
  PROPERTY_STATUSES,
  STATUS_STYLES,
  describeSize,
  pricePerSqft,
  type Property,
} from "@/lib/properties";
import { PropertyThumb, StatusBadge } from "./PropertyVisuals";

export function PropertyDrawer({ property: p, onClose, onEdit, onDelete, onUpdate }: {
  property: Property;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onUpdate: (change: (p: Property) => Property) => void;
}) {
  const { leads } = useLeadsStore();
  const [leadToAdd, setLeadToAdd] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const interested = p.interestedLeadIds
    .map((id) => leads.find((l) => l.id === id))
    .filter((l) => l !== undefined);
  const available = leads.filter((l) => !p.interestedLeadIds.includes(l.id));

  const details = [
    ["Project", p.project],
    ["Location", p.location || "—"],
    [p.type === "Plot" ? "Plot" : "Unit", p.unit || "—"],
    ["Size", describeSize(p)],
    ...(p.type === "Plot" ? [] : [["Floor", p.floor || "—"]]),
    ["Facing", p.facing || "—"],
    ["Price / sq ft", pricePerSqft(p) ? `₹${pricePerSqft(p).toLocaleString("en-IN")}` : "—"],
    ["Last updated", formatDate(p.updatedAt)],
  ];

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-slate-900/30 backdrop-blur-[1px]" onMouseDown={onClose}>
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="property-drawer-title"
        onMouseDown={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-[460px] flex-col bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
          <span className="font-mono text-[12px] text-slate-500">{p.code}</span>
          <div className="flex items-center gap-1">
            <button type="button" onClick={onEdit} className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[12.5px] font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900">
              <Pencil className="size-3.5" aria-hidden />
              Edit
            </button>
            <button type="button" onClick={onClose} aria-label="Close" className="grid size-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700">
              <X className="size-4" aria-hidden />
            </button>
          </div>
        </div>

        <div className="erino-scroll flex-1 overflow-y-auto">
          <PropertyThumb type={p.type} className="h-44 w-full" iconClassName="size-14" />

          <div className="space-y-6 p-5">
            <div>
              <div className="flex items-center gap-2">
                <StatusBadge status={p.status} />
                <span className="text-[12px] text-slate-400">{p.type}</span>
              </div>
              <h2 id="property-drawer-title" className="mt-2 text-[19px] font-semibold tracking-tight text-slate-900">{p.title}</h2>
              <p className="mt-1 text-[22px] font-semibold tracking-tight text-slate-900">{formatINR(p.price)}</p>
            </div>

            <section aria-labelledby="pd-status">
              <h3 id="pd-status" className="mb-2 text-[12px] font-medium uppercase tracking-wide text-slate-400">Status</h3>
              <div className="grid grid-cols-4 gap-1 rounded-lg bg-slate-100 p-1" role="group" aria-label="Change status">
                {PROPERTY_STATUSES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={p.status === s}
                    onClick={() => onUpdate((prev) => ({ ...prev, status: s }))}
                    className={`flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-[12px] font-medium transition-colors ${
                      p.status === s ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <span className={`size-1.5 rounded-full ${STATUS_STYLES[s].dot}`} aria-hidden />
                    {s}
                  </button>
                ))}
              </div>
            </section>

            <section aria-labelledby="pd-details">
              <h3 id="pd-details" className="mb-2 text-[12px] font-medium uppercase tracking-wide text-slate-400">Details</h3>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl border border-slate-200 p-4">
                {details.map(([label, value]) => (
                  <div key={label} className="min-w-0">
                    <dt className="text-[11.5px] text-slate-400">{label}</dt>
                    <dd className="truncate text-[13px] font-medium text-slate-800" title={value}>{value}</dd>
                  </div>
                ))}
              </dl>
            </section>

            {(p.amenities.length > 0 || p.description) && (
              <section aria-labelledby="pd-about">
                <h3 id="pd-about" className="mb-2 text-[12px] font-medium uppercase tracking-wide text-slate-400">About</h3>
                {p.description && <p className="text-[13px] leading-relaxed text-slate-600">{p.description}</p>}
                {p.amenities.length > 0 && (
                  <ul className="mt-3 flex flex-wrap gap-1.5">
                    {p.amenities.map((a) => (
                      <li key={a} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[12px] text-slate-600">{a}</li>
                    ))}
                  </ul>
                )}
              </section>
            )}

            <section aria-labelledby="pd-leads">
              <h3 id="pd-leads" className="mb-2 text-[12px] font-medium uppercase tracking-wide text-slate-400">
                Interested leads · {interested.length}
              </h3>
              {interested.length === 0 ? (
                <p className="rounded-lg border border-dashed border-slate-200 px-3 py-4 text-center text-[12.5px] text-slate-500">
                  No leads linked to this unit yet.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {interested.map((lead) => (
                    <li key={lead.id} className="flex items-center gap-3 px-3 py-2.5">
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-blue-50 text-[11px] font-semibold text-blue-700">
                        {getInitials(lead.name)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <Link href={`/leads?leadId=${encodeURIComponent(lead.id)}`} className="block truncate text-[13px] font-medium text-slate-900 hover:text-blue-600">
                          {lead.name}
                        </Link>
                        <p className="truncate text-[11.5px] text-slate-400">{lead.stage} · {lead.owner}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onUpdate((prev) => ({ ...prev, interestedLeadIds: prev.interestedLeadIds.filter((id) => id !== lead.id) }))}
                        aria-label={`Unlink ${lead.name}`}
                        className="grid size-7 place-items-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      >
                        <X className="size-3.5" aria-hidden />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {available.length > 0 && (
                <form
                  className="mt-2 flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!leadToAdd) return;
                    onUpdate((prev) => ({ ...prev, interestedLeadIds: [...prev.interestedLeadIds, leadToAdd] }));
                    setLeadToAdd("");
                  }}
                >
                  <select
                    aria-label="Lead to link"
                    value={leadToAdd}
                    onChange={(e) => setLeadToAdd(e.target.value)}
                    className="h-9 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-[13px] text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-3 focus:ring-blue-500/15"
                  >
                    <option value="">Choose a lead…</option>
                    {available.map((l) => <option key={l.id} value={l.id}>{l.name} · {l.id}</option>)}
                  </select>
                  <button
                    type="submit"
                    disabled={!leadToAdd}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-[13px] font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <UserPlus className="size-4" aria-hidden />
                    Link
                  </button>
                </form>
              )}
            </section>
          </div>
        </div>

        <div className="border-t border-slate-200 px-5 py-3">
          {confirmDelete ? (
            <div className="flex items-center justify-between gap-3">
              <p className="text-[12.5px] text-slate-600">Delete this property? This can&apos;t be undone.</p>
              <div className="flex gap-2">
                <button type="button" onClick={() => setConfirmDelete(false)} className="h-8 rounded-lg border border-slate-200 px-3 text-[12.5px] font-medium text-slate-700 hover:bg-slate-50">
                  Cancel
                </button>
                <button type="button" onClick={onDelete} className="h-8 rounded-lg bg-red-600 px-3 text-[12.5px] font-medium text-white hover:bg-red-700">
                  Delete
                </button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirmDelete(true)} className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-[12.5px] font-medium text-red-600 hover:bg-red-50">
              <Trash2 className="size-3.5" aria-hidden />
              Delete property
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}
