"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { LayoutGrid, List, MapPin, Plus, Search, Users } from "lucide-react";
import { useCrmCollection } from "@/components/crm-storage";
import { formatINRShort } from "@/lib/format";
import {
  PROPERTY_STATUSES,
  PROPERTY_TYPES,
  describeSize,
  initialProperties,
  type Property,
  type PropertyStatus,
  type PropertyType,
} from "@/lib/properties";
import { PropertyDrawer } from "./PropertyDrawer";
import { PropertyFormModal } from "./PropertyFormModal";
import { PropertyThumb, StatusBadge } from "./PropertyVisuals";

const PRICE_RANGES = [
  { label: "Any price", min: 0, max: Infinity },
  { label: "Under ₹50 L", min: 0, max: 5_000_000 },
  { label: "₹50 L – ₹1 Cr", min: 5_000_000, max: 10_000_000 },
  { label: "₹1 Cr – ₹2 Cr", min: 10_000_000, max: 20_000_000 },
  { label: "Above ₹2 Cr", min: 20_000_000, max: Infinity },
] as const;

const SORTS = {
  recent: { label: "Recently updated", compare: (a: Property, b: Property) => b.updatedAt.localeCompare(a.updatedAt) },
  priceAsc: { label: "Price: low to high", compare: (a: Property, b: Property) => a.price - b.price },
  priceDesc: { label: "Price: high to low", compare: (a: Property, b: Property) => b.price - a.price },
  area: { label: "Largest area", compare: (a: Property, b: Property) => b.areaSqft - a.areaSqft },
} as const;
type SortKey = keyof typeof SORTS;

const selectClass =
  "h-9 rounded-lg border border-slate-200 bg-white px-3 text-[13px] text-slate-700 shadow-xs focus:border-blue-500 focus:outline-none focus:ring-3 focus:ring-blue-500/15";

type FormState = { mode: "add" } | { mode: "edit"; property: Property } | null;

export function PropertiesView() {
  const params = useSearchParams();
  const [properties, setProperties] = useCrmCollection<Property>("properties", initialProperties);
  const [query, setQuery] = useState("");
  const [type, setType] = useState<PropertyType | "All">("All");
  const [status, setStatus] = useState<PropertyStatus | "All">("All");
  const [priceIndex, setPriceIndex] = useState(0);
  const [sort, setSort] = useState<SortKey>("recent");
  const [view, setView] = useState<"grid" | "table">("grid");
  const [selectedId, setSelectedId] = useState<string | null>(() => params.get("property"));
  const [form, setForm] = useState<FormState>(null);

  const counts = useMemo(() => {
    const byStatus = Object.fromEntries(PROPERTY_STATUSES.map((s) => [s, 0])) as Record<PropertyStatus, number>;
    let availableValue = 0;
    for (const p of properties) {
      byStatus[p.status] += 1;
      if (p.status === "Available") availableValue += p.price;
    }
    return { byStatus, availableValue };
  }, [properties]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const range = PRICE_RANGES[priceIndex];
    return properties
      .filter((p) => type === "All" || p.type === type)
      .filter((p) => status === "All" || p.status === status)
      .filter((p) => p.price >= range.min && p.price < range.max)
      .filter((p) =>
        !q || [p.title, p.code, p.project, p.location, p.unit].some((v) => v.toLowerCase().includes(q)),
      )
      .sort(SORTS[sort].compare);
  }, [properties, query, type, status, priceIndex, sort]);

  const filtersActive = query !== "" || type !== "All" || status !== "All" || priceIndex !== 0;
  const selected = properties.find((p) => p.id === selectedId) ?? null;

  function clearFilters() {
    setQuery("");
    setType("All");
    setStatus("All");
    setPriceIndex(0);
  }

  function saveProperty(property: Property) {
    setProperties((prev) =>
      prev.some((p) => p.id === property.id)
        ? prev.map((p) => (p.id === property.id ? property : p))
        : [property, ...prev],
    );
    setForm(null);
  }

  function updateProperty(id: string, change: (p: Property) => Property) {
    const today = new Date().toISOString().slice(0, 10);
    setProperties((prev) => prev.map((p) => (p.id === id ? { ...change(p), updatedAt: today } : p)));
  }

  function deleteProperty(id: string) {
    setProperties((prev) => prev.filter((p) => p.id !== id));
    setSelectedId(null);
  }

  const stats = [
    { label: "Total units", value: properties.length.toString(), onClick: () => setStatus("All"), active: status === "All" },
    ...PROPERTY_STATUSES.map((s) => ({
      label: s,
      value: counts.byStatus[s].toString(),
      onClick: () => setStatus(s),
      active: status === s,
    })),
  ];

  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-5 p-4 lg:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-[22px] font-semibold tracking-tight text-slate-900">Property inventory</h2>
          <p className="mt-1 text-[13px] text-slate-500">
            All units across your projects. Available stock worth{" "}
            <span className="font-medium text-slate-700">{formatINRShort(counts.availableValue)}</span>.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setForm({ mode: "add" })}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-[13px] font-medium text-white shadow-xs transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <Plus className="size-4" aria-hidden />
          Add property
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map((s) => (
          <button
            key={s.label}
            type="button"
            onClick={s.onClick}
            aria-pressed={s.active}
            className={`rounded-xl border bg-white p-4 text-left shadow-xs transition-colors ${
              s.active ? "border-blue-500 ring-3 ring-blue-500/10" : "border-slate-200 hover:border-slate-300"
            }`}
          >
            <p className="text-[12px] font-medium text-slate-500">{s.label}</p>
            <p className="mt-1 text-[24px] font-semibold tracking-tight text-slate-900 tabular-nums">{s.value}</p>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-2.5 shadow-xs">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, code, project or location"
            aria-label="Search properties"
            className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-3 focus:ring-blue-500/15"
          />
        </div>
        <select aria-label="Property type" value={type} onChange={(e) => setType(e.target.value as PropertyType | "All")} className={selectClass}>
          <option value="All">All types</option>
          {PROPERTY_TYPES.map((t) => <option key={t}>{t}</option>)}
        </select>
        <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value as PropertyStatus | "All")} className={selectClass}>
          <option value="All">All statuses</option>
          {PROPERTY_STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select aria-label="Price range" value={priceIndex} onChange={(e) => setPriceIndex(Number(e.target.value))} className={selectClass}>
          {PRICE_RANGES.map((r, i) => <option key={r.label} value={i}>{r.label}</option>)}
        </select>
        <select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className={selectClass}>
          {Object.entries(SORTS).map(([key, s]) => <option key={key} value={key}>{s.label}</option>)}
        </select>
        <div className="flex rounded-lg border border-slate-200 p-0.5" role="group" aria-label="View">
          {([["grid", LayoutGrid], ["table", List]] as const).map(([v, Icon]) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              aria-pressed={view === v}
              aria-label={v === "grid" ? "Grid view" : "Table view"}
              className={`grid size-8 place-items-center rounded-md transition-colors ${
                view === v ? "bg-slate-100 text-slate-900" : "text-slate-400 hover:text-slate-700"
              }`}
            >
              <Icon className="size-4" aria-hidden />
            </button>
          ))}
        </div>
      </div>

      <p className="text-[12px] text-slate-500" aria-live="polite">
        Showing {filtered.length} of {properties.length} units
        {filtersActive && (
          <button type="button" onClick={clearFilters} className="ml-2 font-medium text-blue-600 hover:text-blue-700">
            Clear filters
          </button>
        )}
      </p>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <p className="text-[14px] font-medium text-slate-900">
            {properties.length === 0 ? "No properties yet" : "No units match these filters"}
          </p>
          <p className="mt-1 text-[13px] text-slate-500">
            {properties.length === 0
              ? "Add your first unit, or load a few sample units to explore."
              : "Try a different search or clear the filters."}
          </p>
          <div className="mt-5 flex justify-center gap-2">
            {properties.length === 0 ? (
              <>
                <button type="button" onClick={() => setForm({ mode: "add" })} className="h-9 rounded-lg bg-blue-600 px-3.5 text-[13px] font-medium text-white hover:bg-blue-700">
                  Add property
                </button>
                <button type="button" onClick={() => setProperties(() => initialProperties)} className="h-9 rounded-lg border border-slate-200 bg-white px-3.5 text-[13px] font-medium text-slate-700 hover:bg-slate-50">
                  Load sample units
                </button>
              </>
            ) : (
              <button type="button" onClick={clearFilters} className="h-9 rounded-lg border border-slate-200 bg-white px-3.5 text-[13px] font-medium text-slate-700 hover:bg-slate-50">
                Clear filters
              </button>
            )}
          </div>
        </div>
      ) : view === "grid" ? (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {filtered.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => setSelectedId(p.id)}
                className="group flex h-full w-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white text-left shadow-xs transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                <div className="relative">
                  <PropertyThumb type={p.type} className="h-36 w-full" />
                  <div className="absolute left-3 top-3"><StatusBadge status={p.status} /></div>
                  <span className="absolute right-3 top-3 rounded-md bg-white/90 px-1.5 py-0.5 font-mono text-[10.5px] text-slate-600">
                    {p.code}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <p className="text-[11.5px] font-medium uppercase tracking-wide text-slate-400">{p.type}</p>
                  <h3 className="mt-0.5 truncate text-[14.5px] font-semibold text-slate-900">{p.title}</h3>
                  <p className="mt-1 flex items-center gap-1 truncate text-[12.5px] text-slate-500">
                    <MapPin className="size-3.5 shrink-0" aria-hidden />
                    {p.project}
                  </p>
                  <p className="mt-2 text-[12.5px] text-slate-600">{describeSize(p)}</p>
                  <div className="min-h-4 flex-1" />
                  <div className="flex items-end justify-between border-t border-slate-100 pt-3">
                    <p className="text-[17px] font-semibold tracking-tight text-slate-900">{formatINRShort(p.price)}</p>
                    {p.interestedLeadIds.length > 0 && (
                      <span className="inline-flex items-center gap-1 text-[12px] text-slate-500">
                        <Users className="size-3.5" aria-hidden />
                        {p.interestedLeadIds.length} interested
                      </span>
                    )}
                  </div>
                </div>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full min-w-[820px] text-left text-[13px]">
            <thead className="border-b border-slate-200 bg-slate-50/70 text-[11.5px] font-medium uppercase tracking-wide text-slate-500">
              <tr>
                <th scope="col" className="px-4 py-3">Property</th>
                <th scope="col" className="px-4 py-3">Project</th>
                <th scope="col" className="px-4 py-3">Size</th>
                <th scope="col" className="px-4 py-3 text-right">Price</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3 text-right">Leads</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((p) => (
                <tr key={p.id} onClick={() => setSelectedId(p.id)} className="cursor-pointer transition-colors hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <PropertyThumb type={p.type} className="size-10 shrink-0 rounded-lg" iconClassName="size-5" />
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setSelectedId(p.id); }}
                          className="block truncate font-medium text-slate-900 hover:text-blue-600"
                        >
                          {p.title}
                        </button>
                        <p className="font-mono text-[11px] text-slate-400">{p.code} · {p.type}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    <p className="truncate">{p.project}</p>
                    <p className="text-[11.5px] text-slate-400">{p.unit}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{describeSize(p)}</td>
                  <td className="px-4 py-3 text-right font-medium tabular-nums text-slate-900">{formatINRShort(p.price)}</td>
                  <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                  <td className="px-4 py-3 text-right tabular-nums text-slate-600">{p.interestedLeadIds.length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <PropertyDrawer
          property={selected}
          onClose={() => setSelectedId(null)}
          onEdit={() => setForm({ mode: "edit", property: selected })}
          onDelete={() => deleteProperty(selected.id)}
          onUpdate={(change) => updateProperty(selected.id, change)}
        />
      )}

      {form && (
        <PropertyFormModal
          initial={form.mode === "edit" ? form.property : undefined}
          onCancel={() => setForm(null)}
          onSave={saveProperty}
        />
      )}
    </div>
  );
}
