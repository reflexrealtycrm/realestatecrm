"use client";

import Link from "next/link";
import { House } from "lucide-react";
import { useCrmCollection } from "@/components/crm-storage";
import { formatINRShort } from "@/lib/format";
import { initialProperties, type Property } from "@/lib/properties";
import { StatusBadge } from "./PropertyVisuals";

/** Read-only list of inventory units this lead is linked to (links are managed on the Properties page). */
export function LinkedProperties({ leadId }: { leadId: string }) {
  const [properties] = useCrmCollection<Property>("properties", initialProperties);
  const linked = properties.filter((p) => p.interestedLeadIds.includes(leadId));

  return (
    <section aria-labelledby={`linked-properties-${leadId}`} className="mt-3.5 rounded-lg border border-slate-200 bg-white">
      <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2">
        <h3 id={`linked-properties-${leadId}`} className="flex items-center gap-1.5 text-[12px] font-semibold text-slate-700">
          <House className="size-3.5 text-slate-400" aria-hidden />
          Linked properties · {linked.length}
        </h3>
        <Link href="/properties" className="text-[11.5px] font-medium text-blue-600 hover:text-blue-700">
          Manage
        </Link>
      </div>
      {linked.length === 0 ? (
        <p className="px-3 py-2.5 text-[12px] text-slate-400">No units linked. Link one from the Properties page.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {linked.map((p) => (
            <li key={p.id}>
              <Link
                href={`/properties?property=${encodeURIComponent(p.id)}`}
                className="flex items-center justify-between gap-3 px-3 py-2 hover:bg-slate-50"
              >
                <span className="min-w-0">
                  <span className="block truncate text-[12.5px] font-medium text-slate-900">{p.title}</span>
                  <span className="block truncate text-[11px] text-slate-400">{p.code} · {p.project}</span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  <span className="text-[12px] font-medium text-slate-700">{formatINRShort(p.price)}</span>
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
