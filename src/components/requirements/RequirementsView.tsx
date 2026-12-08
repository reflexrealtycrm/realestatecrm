"use client";

import { Fragment, useEffect, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, MoreHorizontal, Plus, Search } from "lucide-react";
import { ExportButton } from "@/components/ExportButton";
import { useLeadsStore } from "@/components/LeadsProvider";
import { formatDate } from "@/lib/format";
import { formatBudget, type RequirementListResponse, type RequirementRecord } from "@/lib/requirements";
import { closeRequirement, fetchRequirements, removeRequirement } from "./api";
import { RequirementFormModal } from "./RequirementFormModal";

const PAGE_SIZES = [10, 25, 50, 100];
const dash = <span className="text-slate-300">—</span>;

export function statusTone(status: string) {
  if (status === "Active") return "bg-emerald-50 text-emerald-700 ring-emerald-600/20";
  if (status === "Won") return "bg-blue-50 text-blue-700 ring-blue-600/20";
  if (status === "Dead") return "bg-red-50 text-red-700 ring-red-600/20";
  return "bg-slate-100 text-slate-600 ring-slate-500/20";
}

/** One-line summary: "Rent · 3 BHK Flat / Apartment · ₹1 L – ₹2 L /month". */
export function requirementSummary(r: RequirementRecord) {
  const beds = r.beds ? `${r.beds.replace(/,/g, "/")} BHK` : "";
  return [r.purpose, [beds, r.propertyType].filter(Boolean).join(" "), formatBudget(r)].filter(Boolean).join(" · ");
}

export function RequirementsView() {
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState({ purpose: "", category: "", status: "", assignedTo: "", beds: "" });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [data, setData] = useState<RequirementListResponse | null>(null);
  const [loadedKey, setLoadedKey] = useState("");
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [open, setOpen] = useState<string | null>(null);
  const [menu, setMenu] = useState<string | null>(null);
  const [form, setForm] = useState<{ mode: "add" } | { mode: "edit"; requirement: RequirementRecord } | null>(null);
  const [notice, setNotice] = useState("");
  const { isManager } = useLeadsStore();

  const flash = (message: string) => {
    setNotice(message);
    setTimeout(() => setNotice(""), 3000);
  };
  const replace = (saved: RequirementRecord) =>
    setData((prev) => prev && { ...prev, items: prev.items.map((r) => (r.id === saved.id ? saved : r)) });

  async function act(r: RequirementRecord, action: "Won" | "Dead" | "reopen" | "remove") {
    setMenu(null);
    if (action === "remove" && !window.confirm(`Remove the requirement for ${r.clientName || "this client"}?`)) return;
    try {
      if (action === "remove") {
        await removeRequirement(r.id);
        setReloadKey((k) => k + 1);
        flash("Requirement removed.");
      } else {
        replace(await closeRequirement(r.id, action === "reopen" ? null : action));
        flash(action === "reopen" ? "Requirement reopened." : `Requirement closed as ${action === "Won" ? "won" : "lost"}.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the requirement.");
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const requestKey = JSON.stringify([query, filters, page, pageSize, reloadKey]);
  const loading = loadedKey !== requestKey;

  useEffect(() => {
    const controller = new AbortController();
    fetchRequirements({ q: query, ...filters, page, pageSize }, controller.signal)
      .then((result) => {
        setData(result);
        setError("");
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setError(err instanceof Error ? err.message : "Could not load requirements.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadedKey(requestKey);
      });
    return () => controller.abort();
  }, [query, filters, page, pageSize, reloadKey, requestKey]);

  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const items = data?.items ?? [];
  const anyFilter = Object.values(filters).some(Boolean);

  const setFilter = (key: keyof typeof filters, value: string) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };
  const selectClass = (active: boolean) =>
    `h-9 max-w-[200px] rounded-lg border bg-white px-2 text-[12.5px] focus:border-blue-500 focus:outline-none ${active ? "border-blue-500 text-blue-700" : "border-slate-200 text-slate-600"}`;
  const pagerButton =
    "grid size-8 place-items-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:pointer-events-none disabled:opacity-40";

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-4 p-4 lg:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-[22px] font-semibold tracking-tight text-slate-900">Requirements</h2>
        <p className="mt-0.5 text-[13px] text-slate-500">
          {data ? `${total.toLocaleString("en-IN")} ${query || anyFilter ? "matching requirements" : "client requirements to buy or rent"}.` : "Loading requirements…"}
        </p>
      </div>
        <div className="flex items-center gap-2">
          {isManager && <ExportButton url="/api/requirements" params={{ q: query, ...filters }} />}
          <button
            type="button"
            onClick={() => setForm({ mode: "add" })}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-[13px] font-medium text-white shadow-xs hover:bg-blue-700"
          >
            <Plus className="size-4" aria-hidden />
            Add requirement
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-4 py-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search client, mobile, area, project…"
              aria-label="Search requirements"
              className="h-9 w-64 rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-3 focus:ring-blue-500/15 sm:w-80"
            />
          </div>
          <select value={filters.purpose} onChange={(e) => setFilter("purpose", e.target.value)} aria-label="Buy or rent" className={selectClass(Boolean(filters.purpose))}>
            <option value="">Buy / Rent: All</option>
            <option value="Buy">Buy</option>
            <option value="Rent">Rent</option>
          </select>
          <select value={filters.category} onChange={(e) => setFilter("category", e.target.value)} aria-label="Category" className={selectClass(Boolean(filters.category))}>
            <option value="">Category: All</option>
            <option value="Residential">Residential</option>
            <option value="Commercial">Commercial</option>
          </select>
          <select value={filters.beds} onChange={(e) => setFilter("beds", e.target.value)} aria-label="Bedrooms" className={selectClass(Boolean(filters.beds))}>
            <option value="">BHK: All</option>
            {["1", "2", "3", "4", "5", "6"].map((b) => <option key={b} value={b}>{b} BHK</option>)}
          </select>
          <select value={filters.status} onChange={(e) => setFilter("status", e.target.value)} aria-label="Status" className={selectClass(Boolean(filters.status))}>
            <option value="">Status: All</option>
            {data?.options.statuses.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
          <select value={filters.assignedTo} onChange={(e) => setFilter("assignedTo", e.target.value)} aria-label="Assigned to" className={selectClass(Boolean(filters.assignedTo))}>
            <option value="">Assigned to: All</option>
            {data?.options.assignees.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
          {anyFilter && (
            <button type="button" onClick={() => { setFilters({ purpose: "", category: "", status: "", assignedTo: "", beds: "" }); setPage(1); }} className="text-[12.5px] font-medium text-blue-600 hover:underline">
              Clear filters
            </button>
          )}
          <label className="ml-auto flex items-center gap-2 text-[12.5px] text-slate-500">
            Show
            <select
              value={pageSize}
              onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
              className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-[13px] text-slate-700 focus:border-blue-500 focus:outline-none"
            >
              {PAGE_SIZES.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
        </div>

        {(error || notice) && (
          <p role={error ? "alert" : "status"} className={`flex items-center justify-between px-4 py-2 text-[12.5px] ${error ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"}`}>
            {error || notice}
            {error && <button type="button" onClick={() => { setError(""); setReloadKey((k) => k + 1); }} className="font-medium underline">Retry</button>}
          </p>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] text-left text-[13px]">
            <thead className="bg-slate-50 text-[11.5px] font-medium uppercase tracking-wide text-slate-500">
              <tr>
                <th scope="col" className="px-4 py-3">Client</th>
                <th scope="col" className="px-4 py-3">Wants</th>
                <th scope="col" className="px-4 py-3">Areas</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3">Assigned to</th>
                <th scope="col" className="px-4 py-3">Created</th>
                <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className={`divide-y divide-slate-100 transition-opacity ${loading && data ? "opacity-50" : ""}`}>
              {!data && loading && Array.from({ length: 6 }, (_, i) => (
                <tr key={i}><td colSpan={7} className="px-4 py-3"><div className="h-8 animate-pulse rounded bg-slate-100" /></td></tr>
              ))}
              {data && items.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-16 text-center">
                    <p className="text-[14px] font-medium text-slate-900">No requirements found</p>
                    <p className="mt-1 text-[13px] text-slate-500">Try another search or filter.</p>
                  </td>
                </tr>
              )}
              {items.map((r) => (
                <Fragment key={r.id}>
                  <tr className="align-top transition-colors hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="max-w-[240px] truncate font-medium text-slate-900" title={r.clientName}>{r.clientName || "Unnamed client"}</p>
                      <p className="text-[11.5px] text-slate-400">
                        {r.mobile ? <a href={`tel:${r.mobile}`} className="hover:text-blue-600">{r.mobile}</a> : "No mobile"}
                        {r.contactCode && <span> · {r.contactCode}</span>}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-slate-800">{requirementSummary(r)}</p>
                      <p className="text-[11.5px] text-slate-400">{[r.category, r.enquiryCode].join(" · ")}</p>
                    </td>
                    <td className="max-w-[240px] px-4 py-3 text-slate-600">
                      <p className="line-clamp-2" title={r.areas}>{r.areas || r.locality || dash}</p>
                    </td>
                    <td className="px-4 py-3">
                      {r.status ? <span className={`inline-flex rounded-full px-2 py-0.5 text-[11.5px] font-medium ring-1 ring-inset ${statusTone(r.status)}`}>{r.status}</span> : dash}
                      {r.stage && <p className="mt-1 text-[11.5px] text-slate-400">{r.stage}</p>}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{r.assignedTo || dash}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-500">{formatDate(r.createdAt)}</td>
                    <td className="relative whitespace-nowrap px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setMenu(menu === r.id ? null : r.id)}
                        aria-haspopup="menu"
                        aria-expanded={menu === r.id}
                        aria-label={`Actions for ${r.clientName}`}
                        className="inline-grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                      >
                        <MoreHorizontal className="size-4" aria-hidden />
                      </button>
                      {menu === r.id && (
                        <>
                          <div className="fixed inset-0 z-10" onClick={() => setMenu(null)} aria-hidden />
                          <div role="menu" className="absolute right-12 top-2 z-20 w-44 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 text-left text-[12.5px] shadow-lg">
                            <button type="button" role="menuitem" onClick={() => { setMenu(null); setForm({ mode: "edit", requirement: r }); }} className="block w-full px-3 py-1.5 text-left text-slate-700 hover:bg-slate-50">Edit</button>
                            {r.status === "Won" || r.status === "Dead" ? (
                              <button type="button" role="menuitem" onClick={() => act(r, "reopen")} className="block w-full px-3 py-1.5 text-left text-slate-700 hover:bg-slate-50">Reopen</button>
                            ) : (
                              <>
                                <button type="button" role="menuitem" onClick={() => act(r, "Won")} className="block w-full px-3 py-1.5 text-left text-slate-700 hover:bg-slate-50">Close as won</button>
                                <button type="button" role="menuitem" onClick={() => act(r, "Dead")} className="block w-full px-3 py-1.5 text-left text-slate-700 hover:bg-slate-50">Close as lost</button>
                              </>
                            )}
                            {isManager && (
                              <button type="button" role="menuitem" onClick={() => act(r, "remove")} className="block w-full border-t border-slate-100 px-3 py-1.5 text-left text-red-600 hover:bg-red-50">Remove</button>
                            )}
                          </div>
                        </>
                      )}
                      {r.comments && (
                        <button
                          type="button"
                          onClick={() => setOpen(open === r.id ? null : r.id)}
                          aria-expanded={open === r.id}
                          aria-label={`${open === r.id ? "Hide" : "Show"} notes for ${r.clientName}`}
                          className="inline-grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        >
                          <ChevronDown className={`size-4 transition-transform ${open === r.id ? "rotate-180" : ""}`} aria-hidden />
                        </button>
                      )}
                    </td>
                  </tr>
                  {open === r.id && (
                    <tr className="bg-slate-50/70">
                      <td colSpan={7} className="whitespace-pre-line px-4 py-3 text-[12.5px] leading-relaxed text-slate-600">{r.comments}</td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 text-[12.5px] text-slate-500">
          <p aria-live="polite">
            Showing <span className="font-medium text-slate-800">{from.toLocaleString("en-IN")}–{to.toLocaleString("en-IN")}</span> of{" "}
            <span className="font-medium text-slate-800">{total.toLocaleString("en-IN")}</span>
          </p>
          <nav className="flex items-center gap-2" aria-label="Pagination">
            <button type="button" className={pagerButton} onClick={() => setPage(page - 1)} disabled={page <= 1} aria-label="Previous page"><ChevronLeft className="size-4" aria-hidden /></button>
            <span className="tabular-nums">Page {page.toLocaleString("en-IN")} of {pages.toLocaleString("en-IN")}</span>
            <button type="button" className={pagerButton} onClick={() => setPage(page + 1)} disabled={page >= pages} aria-label="Next page"><ChevronRight className="size-4" aria-hidden /></button>
          </nav>
        </div>
      </div>

      {form && (
        <RequirementFormModal
          initial={form.mode === "edit" ? form.requirement : undefined}
          onCancel={() => setForm(null)}
          onSaved={(saved) => {
            setForm(null);
            if (form.mode === "edit") replace(saved);
            else setReloadKey((k) => k + 1);
            flash(form.mode === "edit" ? "Requirement updated." : "Requirement added.");
          }}
        />
      )}
    </div>
  );
}
