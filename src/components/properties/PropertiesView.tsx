"use client";

import { ExportButton } from "@/components/ExportButton";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Columns3,
  Eye,
  Filter,
  LayoutGrid,
  Table2,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
import { useLeadsStore } from "@/components/LeadsProvider";
import {
  describeLocation,
  describeType,
  formatArea,
  FURNISHINGS,
  PAGE_SIZES,
  PROPERTY_CATEGORIES,
  PROPERTY_FOR,
  type PropertyCategory,
  type PropertyListResponse,
  type PropertyRecord,
  type PropertyView,
} from "@/lib/properties";
import { deleteProperty, fetchProperties, updateProperty } from "./api";
import { PropertyDrawer } from "./PropertyDrawer";
import { PropertyFormModal } from "./PropertyFormModal";
import { formatINRShort } from "@/lib/format";
import { CategoryIcon, StatusBadge } from "./PropertyVisuals";
import { DEFAULT_COLUMN_IDS, PROPERTY_COLUMNS } from "./columns";

const COLUMNS_KEY = "propdesk.propertyColumns";

// Column choice lives in localStorage; read it through an external store so SSR and hydration agree.
function subscribeColumns(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}
const readColumns = () => window.localStorage.getItem(COLUMNS_KEY);
const readColumnsServer = () => null;

function saveColumns(ids: string[]) {
  window.localStorage.setItem(COLUMNS_KEY, JSON.stringify(ids));
  window.dispatchEvent(new StorageEvent("storage", { key: COLUMNS_KEY }));
}

type Filters = { propertyFor: string; city: string; assignedTo: string; furnishing: string };
const NO_FILTERS: Filters = { propertyFor: "", city: "", assignedTo: "", furnishing: "" };

const VIEW_TABS: { view: PropertyView; label: string }[] = [
  { view: "all", label: "All" },
  { view: "active", label: "Active" },
  { view: "inactive", label: "Inactive" },
  { view: "sold", label: "Sold" },
  { view: "rented", label: "Rented" },
  { view: "deleted", label: "Deleted" },
];

type FormState = { mode: "add" } | { mode: "edit"; property: PropertyRecord } | null;

/** Page numbers to show around the current page, with gaps as null. */
function pageWindow(page: number, pages: number): (number | null)[] {
  const set = new Set([1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages));
  const sorted = [...set].sort((a, b) => a - b);
  const out: (number | null)[] = [];
  sorted.forEach((n, i) => {
    if (i > 0 && n - sorted[i - 1] > 1) out.push(null);
    out.push(n);
  });
  return out;
}

export function PropertiesView() {
  const params = useSearchParams();
  const { isManager } = useLeadsStore();
  const [view, setView] = useState<PropertyView>("all");
  const [layout, setLayout] = useState<"table" | "cards">("table");
  const [sort, setSort] = useState<"recent" | "priceAsc" | "priceDesc">("recent");
  const [category, setCategory] = useState<PropertyCategory | "all">("all");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [data, setData] = useState<PropertyListResponse | null>(null);
  const [loadedKey, setLoadedKey] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(() => params.get("property"));
  // Record opened from a link or row; the page's copy wins when it is on screen.
  const [detail, setDetail] = useState<PropertyRecord | null>(null);
  const [form, setForm] = useState<FormState>(null);
  const [goTo, setGoTo] = useState("");
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const hasFilters = category !== "all" || Object.values(filters).some(Boolean);
  const [columnsOpen, setColumnsOpen] = useState(false);
  const storedColumns = useSyncExternalStore(subscribeColumns, readColumns, readColumnsServer);
  const visibleIds = useMemo(() => {
    try {
      const parsed: unknown = storedColumns ? JSON.parse(storedColumns) : null;
      if (Array.isArray(parsed)) return new Set(parsed.filter((v): v is string => typeof v === "string"));
    } catch { /* fall back to defaults */ }
    return new Set(DEFAULT_COLUMN_IDS);
  }, [storedColumns]);
  const columns = PROPERTY_COLUMNS.filter((c) => visibleIds.has(c.id));

  function toggleColumn(id: string) {
    const next = new Set(visibleIds);
    if (next.has(id)) next.delete(id); else next.add(id);
    saveColumns(PROPERTY_COLUMNS.map((c) => c.id).filter((c) => next.has(c)));
  }

  function setFilter(key: keyof Filters, value: string) {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  }

  // Debounce typing so we don't query on every keystroke.
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const requestKey = JSON.stringify([view, category, query, page, pageSize, sort, filters, reloadKey]);
  const loading = loadedKey !== requestKey;

  useEffect(() => {
    const controller = new AbortController();
    fetchProperties({ view, category, q: query, page, pageSize, sort, ...filters }, controller.signal)
      .then((result) => {
        setData(result);
        setError("");
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Could not load properties.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadedKey(requestKey);
      });
    return () => controller.abort();
  }, [view, category, query, page, pageSize, sort, filters, reloadKey, requestKey]);

  const onPage = selectedId ? data?.items.find((p) => p.id === selectedId) : undefined;
  const selected = selectedId ? (onPage ?? (detail?.id === selectedId ? detail : null)) : null;

  // A property opened from a link (e.g. a lead's linked properties) may not be on this page.
  useEffect(() => {
    if (!selectedId || !data || onPage || detail?.id === selectedId) return;
    let cancelled = false;
    fetchProperties({ view: "all", q: "", page: 1, pageSize: 1, id: selectedId })
      .then((result) => { if (!cancelled && result.items[0]) setDetail(result.items[0]); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [selectedId, data, onPage, detail]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  function flash(message: string) {
    setNotice(message);
    setTimeout(() => setNotice(""), 3000);
  }

  function replaceInPage(updated: PropertyRecord) {
    setData((prev) => prev && { ...prev, items: prev.items.map((p) => (p.id === updated.id ? updated : p)) });
    setDetail((d) => (d?.id === updated.id ? updated : d));
  }

  async function runAction(action: () => Promise<unknown>, success: string) {
    try {
      await action();
      flash(success);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    }
  }

  async function toggleActive(p: PropertyRecord) {
    const status = p.status === "Active" ? "Inactive" : "Active";
    await runAction(async () => {
      replaceInPage(await updateProperty(p.id, { status }));
      reload(); // counts change
    }, `Marked ${status.toLowerCase()}.`);
  }

  async function remove(p: PropertyRecord) {
    if (!window.confirm("Move this property to Deleted? A manager can restore it later.")) return;
    await runAction(async () => {
      await deleteProperty(p.id);
      closeDrawer();
      reload();
    }, "Property deleted.");
  }

  async function restore(p: PropertyRecord) {
    await runAction(async () => {
      await updateProperty(p.id, { restore: true });
      closeDrawer();
      reload();
    }, "Property restored.");
  }

  function openDrawer(p: PropertyRecord) {
    setDetail(p);
    setSelectedId(p.id);
  }

  function closeDrawer() {
    setSelectedId(null);
  }

  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const items = data?.items ?? [];

  function jump(e: React.FormEvent) {
    e.preventDefault();
    const n = Number.parseInt(goTo, 10);
    if (n >= 1 && n <= pages) setPage(n);
    setGoTo("");
  }

  const pagerButton =
    "grid size-8 place-items-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:pointer-events-none disabled:opacity-40";
  const actionButton =
    "grid size-8 place-items-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900";

  function propertyActions(p: PropertyRecord) {
    return (
      <div className="flex justify-end gap-0.5">
        <button type="button" onClick={() => openDrawer(p)} aria-label="View property" title="View" className={actionButton}>
          <Eye className="size-4" aria-hidden />
        </button>
        {view === "deleted" ? (
          <button type="button" onClick={() => restore(p)} aria-label="Restore property" title="Restore" className={actionButton}>
            <RotateCcw className="size-4" aria-hidden />
          </button>
        ) : (
          <>
            <button type="button" onClick={() => setForm({ mode: "edit", property: p })} aria-label="Edit property" title="Edit" className={actionButton}>
              <Pencil className="size-4" aria-hidden />
            </button>
            {isManager && (
              <button type="button" onClick={() => remove(p)} aria-label="Delete property" title="Delete" className={`${actionButton} hover:bg-red-50 hover:text-red-600`}>
                <Trash2 className="size-4" aria-hidden />
              </button>
            )}
          </>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-3 px-4 pb-4 pt-1 lg:px-6 lg:pb-6">
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 px-3 pt-2" role="tablist" aria-label="Property status">
          {VIEW_TABS.filter((t) => t.view !== "deleted" || isManager).map((t) => {
            const active = view === t.view;
            return (
              <button
                key={t.view}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => { setView(t.view); setPage(1); }}
                className={`-mb-px inline-flex items-center gap-2 border-b-2 px-3 py-2.5 text-[13px] font-medium transition-colors ${
                  active ? "border-blue-600 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                {t.label}
                <span className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums ${active ? "bg-blue-50 text-blue-700" : "bg-slate-100 text-slate-500"}`}>
                  {data ? data.counts.views[t.view].toLocaleString("en-IN") : "…"}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-4 py-3">
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search location, unit, project…"
                aria-label="Search properties"
                className="h-9 w-64 rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-3 focus:ring-blue-500/15 sm:w-80"
              />
            </div>
            <label className="flex items-center gap-2 text-[12.5px] text-slate-500">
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
          <select aria-label="Sort properties" value={sort}
            onChange={(e) => {
              const next = e.target.value;
              setSort(next === "priceAsc" || next === "priceDesc" ? next : "recent");
              setPage(1);
            }}
            className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-[13px] text-slate-700">
            <option value="recent">Recently added</option>
            <option value="priceAsc">Price: low to high</option>
            <option value="priceDesc">Price: high to low</option>
          </select>
          <div role="group" aria-label="Property layout" className="flex rounded-lg border border-slate-200 p-0.5">
            {([["table", "Table", Table2], ["cards", "Cards", LayoutGrid]] as const).map(([mode, label, Icon]) => (
              <button key={mode} type="button" aria-pressed={layout === mode} onClick={() => setLayout(mode)}
                className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[12.5px] font-medium ${layout === mode ? "bg-blue-50 text-blue-700" : "text-slate-600 hover:bg-slate-50"}`}>
                <Icon className="size-4" aria-hidden />{label}
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-expanded={filtersOpen}
            aria-controls="property-filters"
            onClick={() => setFiltersOpen((open) => !open)}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-[12.5px] font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${filtersOpen || hasFilters ? "border-blue-200 bg-blue-50 text-blue-700" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"}`}
          >
            <Filter className="size-4" aria-hidden />
            Filter{hasFilters ? " (active)" : ""}
          </button>
          <div className="relative">
            <button
              type="button"
              aria-expanded={columnsOpen}
              onClick={() => setColumnsOpen((o) => !o)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-[12.5px] font-medium text-slate-600 hover:border-slate-300"
            >
              <Columns3 className="size-4" aria-hidden />
              Manage columns
            </button>
            {columnsOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setColumnsOpen(false)} aria-hidden />
                <div className="absolute right-0 z-20 mt-1 max-h-80 w-56 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1.5 shadow-lg">
                  {PROPERTY_COLUMNS.map((c) => (
                    <label key={c.id} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-[12.5px] text-slate-700 hover:bg-slate-50">
                      <input type="checkbox" checked={visibleIds.has(c.id)} onChange={() => toggleColumn(c.id)} className="accent-blue-600" />
                      {c.label}
                    </label>
                  ))}
                  <button type="button" onClick={() => saveColumns(DEFAULT_COLUMN_IDS)} className="mt-1 w-full rounded-md px-2 py-1.5 text-left text-[12.5px] font-medium text-blue-600 hover:bg-blue-50">
                    Reset to default
                  </button>
                </div>
              </>
            )}
          </div>
          {isManager && <ExportButton url="/api/properties" params={{ view, category, q: query, sort, ...filters }} />}
          <button
            type="button"
            onClick={() => setForm({ mode: "add" })}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-red-600 px-3.5 text-[13px] font-medium text-white shadow-xs hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
          >
            <Plus className="size-4" aria-hidden />
            Add property
          </button>
        </div>

        <div id="property-filters" hidden={!filtersOpen}>
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-4 py-2.5">
            {(["all", ...PROPERTY_CATEGORIES] as const).map((c) => {
              const active = category === c;
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={active}
                  onClick={() => { setCategory(c); setPage(1); }}
                  className={`rounded-full border px-3 py-1 text-[12.5px] font-medium transition-colors ${
                    active ? "border-blue-600 bg-blue-600 text-white" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                  }`}
                >
                  {c === "all" ? "All" : c} ({data ? data.counts.categories[c].toLocaleString("en-IN") : "…"})
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-4 py-2.5">
            {([
              ["propertyFor", "Property for", PROPERTY_FOR],
              ["city", "City", data?.options.cities ?? []],
              ["assignedTo", "Assigned to", data?.options.assignees ?? []],
              ["furnishing", "Furnishings", FURNISHINGS],
            ] as const).map(([key, label, options]) => (
              <select
                key={key}
                value={filters[key]}
                onChange={(e) => setFilter(key, e.target.value)}
                aria-label={label}
                className={`h-8 max-w-[180px] rounded-lg border bg-white px-2 text-[12.5px] focus:border-blue-500 focus:outline-none ${filters[key] ? "border-blue-500 text-blue-700" : "border-slate-200 text-slate-600"}`}
              >
                <option value="">{label}: All</option>
                {options.map((o) => <option key={o} value={o}>{o}</option>)}
                {filters[key] && !(options as readonly string[]).includes(filters[key]) && <option value={filters[key]}>{filters[key]}</option>}
              </select>
            ))}
            {hasFilters && (
              <button type="button" onClick={() => { setFilters(NO_FILTERS); setCategory("all"); setPage(1); }} className="text-[12.5px] font-medium text-blue-600 hover:underline">
                Clear filters
              </button>
            )}
          </div>
        </div>

        {(error || notice) && (
          <p role={error ? "alert" : "status"} className={`flex items-center justify-between px-4 py-2 text-[12.5px] ${error ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"}`}>
            {error || notice}
            {error && <button type="button" onClick={() => { setError(""); reload(); }} className="font-medium underline">Retry</button>}
          </p>
        )}

        {layout === "cards" ? (
          <div aria-busy={loading} className={`grid gap-3 bg-slate-50/70 p-4 sm:grid-cols-2 xl:grid-cols-3 ${loading && data ? "opacity-50" : ""}`}>
            {!data && loading && <p role="status" className="p-3 text-sm text-slate-500">Loading properties…</p>}
            {data && items.length === 0 && <p className="p-3 text-sm text-slate-500">No properties found.</p>}
            {items.map((property) => (
              <article key={property.id} className="flex min-w-0 flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="flex items-start gap-2.5">
                  <CategoryIcon category={property.category} className="size-9" />
                  <div className="min-w-0 flex-1">
                    <h3 className="break-words text-sm font-semibold text-slate-950">{property.title || describeType(property)}</h3>
                    <p className="mt-0.5 text-[11.5px] text-slate-500">{property.propertyCode} · {describeType(property)}</p>
                  </div>
                  {view === "deleted" ? <span className="text-xs text-slate-500">Deleted</span> : <StatusBadge status={property.status} />}
                </div>
                <p className="text-[13px] text-slate-700">{describeLocation(property) || "Location unavailable"}</p>
                <p className="text-base font-semibold text-slate-950">
                  {property.price ? formatINRShort(property.price) : property.expectedRent ? `${formatINRShort(property.expectedRent)}/mo` : "Price on request"}
                </p>
                <dl className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-2.5 text-[11.5px]">
                  <div><dt className="text-slate-500">Unit</dt><dd className="break-words font-medium text-slate-800">{property.unitNumber || "—"}</dd></div>
                  <div><dt className="text-slate-500">Carpet area</dt><dd className="font-medium text-slate-800">{formatArea(property.carpetAreaSqft, property.plotAreaUnit)}</dd></div>
                  <div><dt className="text-slate-500">Floor</dt><dd className="break-words font-medium text-slate-800">{property.floorNumber || "—"}</dd></div>
                </dl>
                {property.project && <p className="text-[12px] text-slate-600">{property.project}</p>}
                {property.description && <p className="line-clamp-3 text-[12px] text-slate-600">{property.description}</p>}
                <div className="mt-auto border-t border-slate-100 pt-2">{propertyActions(property)}</div>
              </article>
            ))}
          </div>
        ) : (
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-[13px]">
              <thead className="bg-slate-50 text-[11.5px] font-medium uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="w-24 px-4 py-3">Status</th>
                  {columns.map((c) => (
                    <th key={c.id} scope="col" className="whitespace-nowrap px-4 py-3">{c.label}</th>
                  ))}
                  <th scope="col" className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className={`divide-y divide-slate-100 transition-opacity ${loading && data ? "opacity-50" : ""}`}>
                {!data && loading && Array.from({ length: 6 }, (_, i) => (
                  <tr key={i}>
                    <td colSpan={columns.length + 2} className="px-4 py-3"><div className="h-8 animate-pulse rounded bg-slate-100" /></td>
                  </tr>
                ))}
                {data && items.length === 0 && (
                  <tr>
                    <td colSpan={columns.length + 2} className="px-4 py-16 text-center">
                      <p className="text-[14px] font-medium text-slate-900">No properties found</p>
                      <p className="mt-1 text-[13px] text-slate-500">
                        {query || category !== "all" || view !== "all" || Object.values(filters).some(Boolean) ? "Try another search or filter." : "Add your first property to get started."}
                      </p>
                    </td>
                  </tr>
                )}
                {items.map((p) => (
                  <tr key={p.id} className="transition-colors hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      {view === "deleted" ? (
                        <span className="text-[12px] text-slate-400">Deleted</span>
                      ) : p.status === "Sold" || p.status === "Rented" ? (
                        <StatusBadge status={p.status} />
                      ) : (
                        <button
                          type="button"
                          role="switch"
                          aria-checked={p.status === "Active"}
                          aria-label={`${p.status === "Active" ? "Deactivate" : "Activate"} property`}
                          onClick={() => toggleActive(p)}
                          className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                            p.status === "Active" ? "bg-emerald-500" : "bg-slate-300"
                          }`}
                        >
                          <span className={`size-4 rounded-full bg-white shadow transition-transform ${p.status === "Active" ? "translate-x-4.5" : "translate-x-0.5"}`} />
                        </button>
                      )}
                    </td>
                    {columns.map((c) => (
                      <td key={c.id} className="px-4 py-3 text-slate-600">{c.render(p)}</td>
                    ))}
                    <td className="px-4 py-3">
                      {propertyActions(p)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 text-[12.5px] text-slate-500">
          <p aria-live="polite">
            Showing <span className="font-medium text-slate-800">{from.toLocaleString("en-IN")}–{to.toLocaleString("en-IN")}</span> of{" "}
            <span className="font-medium text-slate-800">{total.toLocaleString("en-IN")}</span>
          </p>
          <nav className="flex items-center gap-1" aria-label="Pagination">
            <button type="button" className={pagerButton} onClick={() => setPage(1)} disabled={page <= 1} aria-label="First page">
              <ChevronsLeft className="size-4" aria-hidden />
            </button>
            <button type="button" className={pagerButton} onClick={() => setPage(page - 1)} disabled={page <= 1} aria-label="Previous page">
              <ChevronLeft className="size-4" aria-hidden />
            </button>
            {pageWindow(page, pages).map((n, i) =>
              n === null ? (
                <span key={`gap-${i}`} className="px-1">…</span>
              ) : (
                <button
                  key={n}
                  type="button"
                  onClick={() => setPage(n)}
                  aria-current={n === page ? "page" : undefined}
                  className={`h-8 min-w-8 rounded-lg px-2 text-[12.5px] font-medium tabular-nums ${
                    n === page ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {n.toLocaleString("en-IN")}
                </button>
              ),
            )}
            <button type="button" className={pagerButton} onClick={() => setPage(page + 1)} disabled={page >= pages} aria-label="Next page">
              <ChevronRight className="size-4" aria-hidden />
            </button>
            <button type="button" className={pagerButton} onClick={() => setPage(pages)} disabled={page >= pages} aria-label="Last page">
              <ChevronsRight className="size-4" aria-hidden />
            </button>
            <form onSubmit={jump} className="ml-2 flex items-center gap-1.5">
              <label htmlFor="go-to-page">Go to</label>
              <input
                id="go-to-page"
                type="number"
                min={1}
                max={pages}
                value={goTo}
                onChange={(e) => setGoTo(e.target.value)}
                placeholder="Page"
                className="h-8 w-16 rounded-lg border border-slate-200 px-2 text-[12.5px] focus:border-blue-500 focus:outline-none"
              />
            </form>
          </nav>
        </div>
      </div>

      {selected && (
        <PropertyDrawer
          property={selected}
          canDelete={isManager}
          onClose={closeDrawer}
          onEdit={() => setForm({ mode: "edit", property: selected })}
          onDelete={() => remove(selected)}
          onRestore={() => restore(selected)}
          onChanged={(updated, countsChanged) => {
            replaceInPage(updated);
            if (countsChanged) reload();
          }}
        />
      )}

      {form && (
        <PropertyFormModal
          staff={data?.staff}
          initial={form.mode === "edit" ? form.property : undefined}
          onCancel={() => setForm(null)}
          onSaved={(saved) => {
            setForm(null);
            if (form.mode === "edit") replaceInPage(saved);
            reload();
            flash(form.mode === "edit" ? "Property updated." : "Property added.");
          }}
        />
      )}
    </div>
  );
}
