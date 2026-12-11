"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Pencil, RotateCcw, Trash2, UserPlus, X } from "lucide-react";
import { useLeadsStore } from "@/components/LeadsProvider";
import { formatDateTime, formatINR, formatINRShort, getInitials } from "@/lib/format";
import { propertyStatusOptions, describeLocation, describeType, formatArea, type PropertyRecord } from "@/lib/properties";
import { updateProperty } from "./api";
import { CategoryIcon, StatusBadge } from "./PropertyVisuals";

export function PropertyDrawer({ property: p, canDelete, onClose, onEdit, onDelete, onRestore, onChanged }: {
  property: PropertyRecord;
  canDelete: boolean;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onRestore: () => void;
  onChanged: (updated: PropertyRecord, countsChanged: boolean) => void;
}) {
  const { leads } = useLeadsStore();
  const [leadToAdd, setLeadToAdd] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const deleted = p.deletedAt !== null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function patch(body: Record<string, unknown>, countsChanged: boolean) {
    setBusy(true);
    setError("");
    try {
      onChanged(await updateProperty(p.id, body), countsChanged);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }

  const interested = p.interestedLeadIds.map((id) => leads.find((l) => l.id === id) ?? { id, name: id, stage: "Not visible to you", owner: "" });
  const available = leads.filter((l) => !p.interestedLeadIds.includes(l.id));
  const unit = p.plotAreaUnit || "Sq. Ft.";
  const perUnit = p.price && p.areaSqft ? Math.round(p.price / p.areaSqft) : 0;
  const dash = (v: string | number | null | undefined) => (v === null || v === undefined || v === "" ? "—" : String(v));

  // Grouped like the add/edit form. "wide" rows take the full width.
  const groups: { title: string; rows: [string, string, boolean?][] }[] = [
    { title: "Basic info", rows: [
      ["Property ID", p.propertyCode], ["Property for", dash(p.propertyFor)],
      ["Project name", dash(p.project)], ["Assigned to", dash(p.assignedTo)],
    ] },
    { title: "Size & layout", rows: [
      ["Total bedrooms", dash(p.bhk)], ["Total bathrooms", dash(p.bathrooms)],
      ["Saleable / built-up", formatArea(p.areaSqft, unit)], ["Carpet area", formatArea(p.carpetAreaSqft, unit)],
      ["Terrace area", formatArea(p.terraceArea, unit)], ["Building / plot", dash(p.building)],
      ["Wing", dash(p.wing)], ["Unit no.", dash(p.unitNumber)],
      ["Floor", dash(p.floorNumber)], ["No. of floors", dash(p.totalFloors)],
      ["Facing", dash(p.facing)], ["Furnishings", dash(p.furnishing)],
      ["Parking", dash(p.parking)], ["Car parkings", dash(p.carParkings)],
    ] },
    { title: "Price", rows: [
      ["Expected price", p.price ? formatINR(p.price) : "—"], ["Expected rent", p.expectedRent ? `${formatINRShort(p.expectedRent)} / month` : "—"],
      ["Price per unit", perUnit ? `₹${perUnit.toLocaleString("en-IN")} / ${unit}` : "—"], ["GST", dash(p.gst)],
    ] },
    { title: "Location", rows: [
      ["Street", dash(p.street)], ["Landmark", dash(p.landmark)],
      ["Locality / street", dash(p.locality)], ["Area", dash(p.areaName)],
      ["City", dash(p.city)], ["State", dash(p.state)], ["Country", dash(p.country)],
      ...(p.location ? [["Full address", p.location, true] as [string, string, boolean]] : []),
    ] },
    { title: "Owner & broker", rows: [
      ["Owner ID", dash(p.ownerId)], ["Owner name", dash(p.ownerName)], ["Owner mobile", dash(p.ownerMobile)],
      ["Owner email", dash(p.ownerEmail), true], ["Source channel", dash(p.sourceChannel)],
      ["Broker ID", dash(p.brokerId)], ["Broker email", dash(p.brokerEmail)], ["Broker name", dash(p.brokerFirstName)], ["Broker mobile", dash(p.brokerMobile)],
    ] },
    { title: "Record", rows: [
      ["Created", `${formatDateTime(p.createdAt)}${p.createdBy ? ` · ${p.createdBy}` : ""}`, true],
      ["Last updated", `${formatDateTime(p.updatedAt)}${p.updatedBy ? ` · ${p.updatedBy}` : ""}`, true],
    ] },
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
          <span className="font-mono text-[12px] text-slate-500">{p.propertyCode}</span>
          <div className="flex items-center gap-1">
            {!deleted && (
              <button type="button" onClick={onEdit} className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[12.5px] font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900">
                <Pencil className="size-3.5" aria-hidden />
                Edit
              </button>
            )}
            <button type="button" onClick={onClose} aria-label="Close" className="grid size-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700">
              <X className="size-4" aria-hidden />
            </button>
          </div>
        </div>

        <div className="erino-scroll flex-1 space-y-6 overflow-y-auto p-5">
          <div className="flex items-start gap-3">
            <CategoryIcon category={p.category} className="size-11" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                {deleted ? <span className="text-[11px] font-medium text-red-600">Deleted</span> : <StatusBadge status={p.status} />}
              </div>
              <h2 id="property-drawer-title" className="mt-1 text-[17px] font-semibold tracking-tight text-slate-900">
                {p.title || describeType(p)}
              </h2>
              {p.title && <p className="text-[12.5px] text-slate-500">{describeType(p)}</p>}
              <p className="text-[12.5px] text-slate-500">{describeLocation(p) || "No location"}</p>
              <p className="mt-1 text-[20px] font-semibold tracking-tight text-slate-900">{p.price ? formatINR(p.price) : "Price on request"}</p>
            </div>
          </div>

          {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-[12.5px] text-red-700">{error}</p>}

          {!deleted && (
            <section aria-labelledby="pd-status">
              <h3 id="pd-status" className="mb-2 text-[12px] font-medium uppercase tracking-wide text-slate-400">Status</h3>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1" role="group" aria-label="Change status">
                {propertyStatusOptions(p.propertyFor ?? "").map((s) => (
                  <button
                    key={s}
                    type="button"
                    disabled={busy}
                    aria-pressed={p.status === s}
                    onClick={() => p.status !== s && patch({ status: s }, true)}
                    className={`rounded-md px-2 py-1.5 text-[12.5px] font-medium transition-colors ${
                      p.status === s ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </section>
          )}

          {groups.map((g) => (
            <section key={g.title} aria-label={g.title}>
              <h3 className="mb-2 text-[12px] font-medium uppercase tracking-wide text-slate-400">{g.title}</h3>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl border border-slate-200 p-4">
                {g.rows.map(([label, value, wide]) => (
                  <div key={label} className={wide ? "col-span-2" : "min-w-0"}>
                    <dt className="text-[11.5px] text-slate-400">{label}</dt>
                    <dd className="break-words text-[13px] font-medium text-slate-800">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}

          {(p.internalComments || p.description) && (
            <section aria-label="Comments" className="space-y-2">
              <h3 className="text-[12px] font-medium uppercase tracking-wide text-slate-400">Comments</h3>
              {p.internalComments && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3">
                  <p className="text-[11px] font-medium text-amber-700">Internal (private)</p>
                  <p className="mt-1 whitespace-pre-line text-[13px] text-slate-700">{p.internalComments}</p>
                </div>
              )}
              {p.description && (
                <div className="rounded-xl border border-slate-200 p-3">
                  <p className="text-[11px] font-medium text-slate-500">External (public)</p>
                  <p className="mt-1 whitespace-pre-line text-[13px] text-slate-700">{p.description}</p>
                </div>
              )}
            </section>
          )}

          <section aria-labelledby="pd-leads">
            <h3 id="pd-leads" className="mb-2 text-[12px] font-medium uppercase tracking-wide text-slate-400">
              Interested leads · {interested.length}
            </h3>
            {interested.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-200 px-3 py-4 text-center text-[12.5px] text-slate-500">No leads linked yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {interested.map((lead) => (
                  <li key={lead.id} className="flex items-center gap-3 px-3 py-2.5">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-blue-50 text-[11px] font-semibold text-blue-700">{getInitials(lead.name)}</span>
                    <div className="min-w-0 flex-1">
                      <Link href={`/leads?leadId=${encodeURIComponent(lead.id)}`} className="block truncate text-[13px] font-medium text-slate-900 hover:text-blue-600">{lead.name}</Link>
                      <p className="truncate text-[11.5px] text-slate-400">{[lead.stage, lead.owner].filter(Boolean).join(" · ")}</p>
                    </div>
                    {!deleted && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => patch({ interestedLeadIds: p.interestedLeadIds.filter((id) => id !== lead.id) }, false)}
                        aria-label={`Unlink ${lead.name}`}
                        className="grid size-7 place-items-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      >
                        <X className="size-3.5" aria-hidden />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {!deleted && available.length > 0 && (
              <form
                className="mt-2 flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!leadToAdd) return;
                  void patch({ interestedLeadIds: [...p.interestedLeadIds, leadToAdd] }, false);
                  setLeadToAdd("");
                }}
              >
                <select
                  aria-label="Lead to link"
                  value={leadToAdd}
                  onChange={(e) => setLeadToAdd(e.target.value)}
                  className="h-9 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-[13px] text-slate-700 focus:border-blue-500 focus:outline-none"
                >
                  <option value="">Choose a lead…</option>
                  {available.map((l) => <option key={l.id} value={l.id}>{l.name} · {l.id}</option>)}
                </select>
                <button type="submit" disabled={!leadToAdd || busy} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-[13px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                  <UserPlus className="size-4" aria-hidden />
                  Link
                </button>
              </form>
            )}
          </section>
        </div>

        {canDelete && (
          <div className="border-t border-slate-200 px-5 py-3">
            {deleted ? (
              <button type="button" onClick={onRestore} className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-[12.5px] font-medium text-blue-600 hover:bg-blue-50">
                <RotateCcw className="size-3.5" aria-hidden />
                Restore property
              </button>
            ) : (
              <button type="button" onClick={onDelete} className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-[12.5px] font-medium text-red-600 hover:bg-red-50">
                <Trash2 className="size-3.5" aria-hidden />
                Delete property
              </button>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
