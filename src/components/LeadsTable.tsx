"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, ListFilter, Search } from "lucide-react";
import { LEAD_SOURCES, LEAD_STATUSES, leads, type LeadSource, type LeadStatus } from "@/lib/data";
import { formatDate, formatINRShort } from "@/lib/format";
import { StatusBadge } from "./StatusBadge";

type Props = {
  title: string;
  /** Show only the first N matching rows, plus a "View all" link. */
  limit?: number;
  initialQuery?: string;
  initialStatus?: LeadStatus | "all";
};

export function LeadsTable({ title, limit, initialQuery = "", initialStatus = "all" }: Props) {
  const [query, setQuery] = useState(initialQuery);
  const [status, setStatus] = useState<LeadStatus | "all">(initialStatus);
  const [source, setSource] = useState<LeadSource | "all">("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return leads.filter(
      (lead) =>
        (status === "all" || lead.status === status) &&
        (source === "all" || lead.source === source) &&
        (!q ||
          [lead.id, lead.client, lead.project, lead.phone, lead.agent].some((field) =>
            field.toLowerCase().includes(q),
          )),
    );
  }, [query, status, source]);

  const rows = limit ? filtered.slice(0, limit) : filtered;
  const allSelected = rows.length > 0 && rows.every((r) => selected.has(r.id));

  function toggleAll() {
    setSelected(allSelected ? new Set() : new Set(rows.map((r) => r.id)));
  }

  function toggleOne(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <section className="rounded-2xl border border-slate-200/70 bg-white p-3">
      <div className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 px-3 py-2.5">
        <h2 className="mr-auto text-base font-semibold text-slate-900">{title}</h2>

        <label className="relative">
          <span className="sr-only">Search leads</span>
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search"
            className="w-44 rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-2 text-xs focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 sm:w-56"
          />
        </label>

        <FilterSelect
          label="Status"
          value={status}
          onChange={(v) => setStatus(v as LeadStatus | "all")}
          allLabel="All Status"
          options={LEAD_STATUSES}
        />
        <FilterSelect
          label="Source"
          value={source}
          onChange={(v) => setSource(v as LeadSource | "all")}
          allLabel="All Sources"
          options={LEAD_SOURCES}
          icon
        />
      </div>

      <div className="mt-3 overflow-x-auto rounded-xl border border-slate-100">
        <table className="w-full min-w-[860px] text-left text-xs">
          <thead className="border-b border-slate-100 bg-slate-50/60 text-slate-500">
            <tr>
              <th scope="col" className="w-10 px-4 py-3">
                <input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label="Select all leads" className="accent-blue-600" />
              </th>
              <th scope="col" className="px-3 py-3 font-normal">Lead Id</th>
              <th scope="col" className="px-3 py-3 font-normal">Date</th>
              <th scope="col" className="px-3 py-3 font-normal">Client</th>
              <th scope="col" className="px-3 py-3 font-normal">Project</th>
              <th scope="col" className="px-3 py-3 font-normal">Source</th>
              <th scope="col" className="px-3 py-3 font-normal">Status</th>
              <th scope="col" className="px-3 py-3 font-normal">Property</th>
              <th scope="col" className="px-3 py-3 font-normal">Agent</th>
              <th scope="col" className="px-3 py-3 text-right font-normal">Budget</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {rows.map((lead) => (
              <tr key={lead.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    checked={selected.has(lead.id)}
                    onChange={() => toggleOne(lead.id)}
                    aria-label={`Select ${lead.client}`}
                    className="accent-blue-600"
                  />
                </td>
                <td className="px-3 py-3 font-medium text-slate-900">#{lead.id}</td>
                <td className="whitespace-nowrap px-3 py-3">{formatDate(lead.date)}</td>
                <td className="px-3 py-3">
                  <p className="text-slate-900">{lead.client}</p>
                  <p className="text-[11px] text-slate-400">{lead.phone}</p>
                </td>
                <td className="px-3 py-3">{lead.project}</td>
                <td className="whitespace-nowrap px-3 py-3">{lead.source}</td>
                <td className="px-3 py-3"><StatusBadge status={lead.status} /></td>
                <td className="px-3 py-3">{lead.property}</td>
                <td className="whitespace-nowrap px-3 py-3">{lead.agent}</td>
                <td className="whitespace-nowrap px-3 py-3 text-right font-medium text-slate-900">{formatINRShort(lead.budget)}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={10} className="px-4 py-10 text-center text-sm text-slate-500">
                  No leads match your search or filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between px-2 pt-3 text-xs text-slate-500">
        <span>
          Showing {rows.length} of {filtered.length} leads
          {selected.size > 0 && ` · ${selected.size} selected`}
        </span>
        {limit && (
          <Link href="/leads" className="font-medium text-blue-600 hover:text-blue-700">
            View all leads →
          </Link>
        )}
      </div>
    </section>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  allLabel,
  options,
  icon,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  allLabel: string;
  options: readonly string[];
  icon?: boolean;
}) {
  return (
    <label className="relative">
      <span className="sr-only">{label}</span>
      {icon && <ListFilter className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-500" aria-hidden />}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`appearance-none rounded-lg border border-slate-200 bg-white py-1.5 pr-7 text-xs text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${icon ? "pl-8" : "pl-3"}`}
      >
        <option value="all">{allLabel}</option>
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2 top-1/2 size-3.5 -translate-y-1/2 text-slate-500" aria-hidden />
    </label>
  );
}
