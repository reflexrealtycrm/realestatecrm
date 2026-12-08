"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { ExportButton } from "@/components/ExportButton";
import { useLeadsStore } from "@/components/LeadsProvider";
import type { Lead } from "@/lib/data";
import { formatDate, getInitials } from "@/lib/format";
import { contactName, type ContactListResponse, type ContactRecord } from "@/lib/contacts";
import { fetchContacts, removeContact } from "./api";
import { ContactFormModal } from "./ContactFormModal";

const PAGE_SIZES = [10, 25, 50, 100];

function pageWindow(page: number, pages: number): (number | null)[] {
  const sorted = [...new Set([1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages))].sort((a, b) => a - b);
  const out: (number | null)[] = [];
  sorted.forEach((n, i) => {
    if (i > 0 && n - sorted[i - 1] > 1) out.push(null);
    out.push(n);
  });
  return out;
}

const dash = <span className="text-slate-300">—</span>;
type FormState = { mode: "add" } | { mode: "edit"; contact: ContactRecord } | null;

export function ContactsView() {
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [source, setSource] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [data, setData] = useState<ContactListResponse | null>(null);
  const [loadedKey, setLoadedKey] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [form, setForm] = useState<FormState>(null);
  const [goTo, setGoTo] = useState("");
  const { leads, isManager } = useLeadsStore();

  // Leads linked to each contact (by client code); sales staff only see their own leads here.
  const leadsByContact = useMemo(() => {
    const map = new Map<string, Lead[]>();
    for (const lead of leads) {
      if (!lead.contactCode) continue;
      map.set(lead.contactCode, [...(map.get(lead.contactCode) ?? []), lead]);
    }
    return map;
  }, [leads]);

  async function remove(c: ContactRecord) {
    if (!window.confirm(`Remove ${contactName(c)} from Contacts?`)) return;
    try {
      await removeContact(c.id);
      setReloadKey((k) => k + 1);
      setNotice("Contact removed.");
      setTimeout(() => setNotice(""), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove the contact.");
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const requestKey = JSON.stringify([query, assignedTo, source, page, pageSize, reloadKey]);
  const loading = loadedKey !== requestKey;

  useEffect(() => {
    const controller = new AbortController();
    fetchContacts({ q: query, assignedTo, source, page, pageSize }, controller.signal)
      .then((result) => {
        setData(result);
        setError("");
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setError(err instanceof Error ? err.message : "Could not load contacts.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadedKey(requestKey);
      });
    return () => controller.abort();
  }, [query, assignedTo, source, page, pageSize, reloadKey, requestKey]);

  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const items = data?.items ?? [];
  const filtered = Boolean(query || assignedTo || source);

  function jump(e: React.FormEvent) {
    e.preventDefault();
    const n = Number.parseInt(goTo, 10);
    if (n >= 1 && n <= pages) setPage(n);
    setGoTo("");
  }

  const pagerButton =
    "grid size-8 place-items-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:pointer-events-none disabled:opacity-40";
  const selectClass = (active: boolean) =>
    `h-9 max-w-[200px] rounded-lg border bg-white px-2 text-[12.5px] focus:border-blue-500 focus:outline-none ${active ? "border-blue-500 text-blue-700" : "border-slate-200 text-slate-600"}`;

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-4 p-4 lg:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[22px] font-semibold tracking-tight text-slate-900">Contacts</h2>
          <p className="mt-0.5 text-[13px] text-slate-500">
            {data ? `${total.toLocaleString("en-IN")} ${filtered ? "matching contacts" : "contacts in your client list"}.` : "Loading contacts…"}
          </p>
        </div>
        <div className="flex items-center gap-2">
        {isManager && <ExportButton url="/api/contacts" params={{ q: query, assignedTo, source }} />}
        <button
          type="button"
          onClick={() => setForm({ mode: "add" })}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-[13px] font-medium text-white shadow-xs hover:bg-blue-700"
        >
          <Plus className="size-4" aria-hidden />
          Add contact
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
              placeholder="Search name, mobile, email, company…"
              aria-label="Search contacts"
              className="h-9 w-64 rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-3 focus:ring-blue-500/15 sm:w-80"
            />
          </div>
          <select value={assignedTo} onChange={(e) => { setAssignedTo(e.target.value); setPage(1); }} aria-label="Assigned to" className={selectClass(Boolean(assignedTo))}>
            <option value="">Assigned to: All</option>
            {data?.options.assignees.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
          <select value={source} onChange={(e) => { setSource(e.target.value); setPage(1); }} aria-label="Source channel" className={selectClass(Boolean(source))}>
            <option value="">Source: All</option>
            {data?.options.sources.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
          {(assignedTo || source) && (
            <button type="button" onClick={() => { setAssignedTo(""); setSource(""); setPage(1); }} className="text-[12.5px] font-medium text-blue-600 hover:underline">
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
          <table className="w-full min-w-[960px] text-left text-[13px]">
            <thead className="bg-slate-50 text-[11.5px] font-medium uppercase tracking-wide text-slate-500">
              <tr>
                <th scope="col" className="px-4 py-3">Client</th>
                <th scope="col" className="px-4 py-3">Mobile</th>
                <th scope="col" className="px-4 py-3">Email</th>
                <th scope="col" className="px-4 py-3">Leads</th>
                <th scope="col" className="px-4 py-3">Source</th>
                <th scope="col" className="px-4 py-3">Assigned to</th>
                <th scope="col" className="px-4 py-3">Created</th>
                <th scope="col" className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className={`divide-y divide-slate-100 transition-opacity ${loading && data ? "opacity-50" : ""}`}>
              {!data && loading && Array.from({ length: 6 }, (_, i) => (
                <tr key={i}><td colSpan={8} className="px-4 py-3"><div className="h-8 animate-pulse rounded bg-slate-100" /></td></tr>
              ))}
              {data && items.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-16 text-center">
                    <p className="text-[14px] font-medium text-slate-900">No contacts found</p>
                    <p className="mt-1 text-[13px] text-slate-500">{filtered ? "Try another search or filter." : "Add your first contact."}</p>
                  </td>
                </tr>
              )}
              {items.map((c) => (
                <tr key={c.id} className="transition-colors hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-slate-100 text-[11px] font-semibold text-slate-600">
                        {getInitials(contactName(c))}
                      </span>
                      <div className="min-w-0">
                        <p className="max-w-[260px] truncate font-medium text-slate-900" title={contactName(c)}>{contactName(c)}</p>
                        <p className="max-w-[260px] truncate text-[11.5px] text-slate-400">{[c.clientCode, c.company].filter(Boolean).join(" · ")}</p>
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                    {c.mobile ? <a href={`tel:${c.mobile}`} className="hover:text-blue-600">{c.mobile}</a> : dash}
                    {c.altMobile && <p className="text-[11.5px] text-slate-400">{c.altMobile}</p>}
                  </td>
                  <td className="max-w-[220px] truncate px-4 py-3 text-slate-600">{c.email || dash}</td>
                  <td className="px-4 py-3">
                    {leadsByContact.get(c.clientCode)?.length ? (
                      <ul className="space-y-0.5">
                        {leadsByContact.get(c.clientCode)!.slice(0, 3).map((l) => (
                          <li key={l.id}>
                            <Link href={`/leads?leadId=${encodeURIComponent(l.id)}`} className="text-[12.5px] font-medium text-blue-600 hover:underline">
                              {l.name}
                            </Link>
                            <span className="text-[11px] text-slate-400"> · {l.stage}</span>
                          </li>
                        ))}
                        {leadsByContact.get(c.clientCode)!.length > 3 && (
                          <li className="text-[11px] text-slate-400">+{leadsByContact.get(c.clientCode)!.length - 3} more</li>
                        )}
                      </ul>
                    ) : dash}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{c.sourceChannel || dash}</td>
                  <td className="px-4 py-3 text-slate-600">{c.assignedTo || dash}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-500">{formatDate(c.createdAt)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setForm({ mode: "edit", contact: c })}
                      aria-label={`Edit ${contactName(c)}`}
                      className="inline-grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                    >
                      <Pencil className="size-4" aria-hidden />
                    </button>
                    {isManager && (
                      <button
                        type="button"
                        onClick={() => remove(c)}
                        aria-label={`Remove ${contactName(c)}`}
                        className="inline-grid size-8 place-items-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="size-4" aria-hidden />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 text-[12.5px] text-slate-500">
          <p aria-live="polite">
            Showing <span className="font-medium text-slate-800">{from.toLocaleString("en-IN")}–{to.toLocaleString("en-IN")}</span> of{" "}
            <span className="font-medium text-slate-800">{total.toLocaleString("en-IN")}</span>
          </p>
          <nav className="flex items-center gap-1" aria-label="Pagination">
            <button type="button" className={pagerButton} onClick={() => setPage(1)} disabled={page <= 1} aria-label="First page"><ChevronsLeft className="size-4" aria-hidden /></button>
            <button type="button" className={pagerButton} onClick={() => setPage(page - 1)} disabled={page <= 1} aria-label="Previous page"><ChevronLeft className="size-4" aria-hidden /></button>
            {pageWindow(page, pages).map((n, i) =>
              n === null ? (
                <span key={`gap-${i}`} className="px-1">…</span>
              ) : (
                <button
                  key={n}
                  type="button"
                  onClick={() => setPage(n)}
                  aria-current={n === page ? "page" : undefined}
                  className={`h-8 min-w-8 rounded-lg px-2 text-[12.5px] font-medium tabular-nums ${n === page ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`}
                >
                  {n.toLocaleString("en-IN")}
                </button>
              ),
            )}
            <button type="button" className={pagerButton} onClick={() => setPage(page + 1)} disabled={page >= pages} aria-label="Next page"><ChevronRight className="size-4" aria-hidden /></button>
            <button type="button" className={pagerButton} onClick={() => setPage(pages)} disabled={page >= pages} aria-label="Last page"><ChevronsRight className="size-4" aria-hidden /></button>
            <form onSubmit={jump} className="ml-2 flex items-center gap-1.5">
              <label htmlFor="contacts-go-to">Go to</label>
              <input id="contacts-go-to" type="number" min={1} max={pages} value={goTo} onChange={(e) => setGoTo(e.target.value)} placeholder="Page"
                className="h-8 w-16 rounded-lg border border-slate-200 px-2 text-[12.5px] focus:border-blue-500 focus:outline-none" />
            </form>
          </nav>
        </div>
      </div>

      {form && (
        <ContactFormModal
          initial={form.mode === "edit" ? form.contact : undefined}
          onCancel={() => setForm(null)}
          onSaved={(saved) => {
            setForm(null);
            if (form.mode === "edit") {
              setData((prev) => prev && { ...prev, items: prev.items.map((c) => (c.id === saved.id ? saved : c)) });
            } else {
              setReloadKey((k) => k + 1);
            }
            setNotice(form.mode === "edit" ? "Contact updated." : "Contact added.");
            setTimeout(() => setNotice(""), 3000);
          }}
        />
      )}
    </div>
  );
}
