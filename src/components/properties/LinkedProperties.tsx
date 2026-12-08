"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { House } from "lucide-react";
import { formatINRShort } from "@/lib/format";
import { describeType, type PropertyRecord } from "@/lib/properties";
import { fetchProperties } from "./api";
import { StatusBadge } from "./PropertyVisuals";

/** Read-only list of inventory units linked to this lead (links are managed on the Properties page). */
export function LinkedProperties({ leadId }: { leadId: string }) {
  const [state, setState] = useState<{ items: PropertyRecord[]; error: boolean } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchProperties({ view: "all", leadId, page: 1, pageSize: 20 }, controller.signal)
      .then((result) => setState({ items: result.items, error: false }))
      .catch(() => { if (!controller.signal.aborted) setState({ items: [], error: true }); });
    return () => controller.abort();
  }, [leadId]);

  return (
    <section aria-labelledby={`linked-properties-${leadId}`} className="mt-3.5 rounded-lg border border-slate-200 bg-white">
      <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2">
        <h3 id={`linked-properties-${leadId}`} className="flex items-center gap-1.5 text-[12px] font-semibold text-slate-700">
          <House className="size-3.5 text-slate-400" aria-hidden />
          Linked properties{state && !state.error ? ` · ${state.items.length}` : ""}
        </h3>
        <Link href="/properties" className="text-[11.5px] font-medium text-blue-600 hover:text-blue-700">Manage</Link>
      </div>
      {!state ? (
        <p className="px-3 py-2.5 text-[12px] text-slate-400">Loading…</p>
      ) : state.error ? (
        <p className="px-3 py-2.5 text-[12px] text-slate-400">Linked properties are unavailable right now.</p>
      ) : state.items.length === 0 ? (
        <p className="px-3 py-2.5 text-[12px] text-slate-400">No units linked. Link one from the Properties page.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {state.items.map((p) => (
            <li key={p.id}>
              <Link href={`/properties?property=${encodeURIComponent(p.id)}`} className="flex items-center justify-between gap-3 px-3 py-2 hover:bg-slate-50">
                <span className="min-w-0">
                  <span className="block truncate text-[12.5px] font-medium text-slate-900">{p.title || describeType(p)}</span>
                  <span className="block truncate text-[11px] text-slate-400">{p.location}</span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  {p.price ? <span className="text-[12px] font-medium text-slate-700">{formatINRShort(p.price)}</span> : null}
                  <StatusBadge status={p.status} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
