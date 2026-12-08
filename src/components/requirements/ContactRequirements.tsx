"use client";

import { useEffect, useState } from "react";
import type { RequirementListResponse, RequirementRecord } from "@/lib/requirements";
import { requirementSummary, statusTone } from "./RequirementsView";

/** Lists what a contact wants to buy or rent (shown inside the lead's contact card). */
export function ContactRequirements({ contactCode }: { contactCode: string }) {
  const [state, setState] = useState<{ code: string; items: RequirementRecord[] } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/requirements?${new URLSearchParams({ contactCode, pageSize: "10" })}`, { cache: "no-store", signal: controller.signal })
      .then((r) => (r.ok ? (r.json() as Promise<RequirementListResponse>) : Promise.reject(new Error(String(r.status)))))
      .then((r) => setState({ code: contactCode, items: r.items }))
      .catch(() => { if (!controller.signal.aborted) setState({ code: contactCode, items: [] }); });
    return () => controller.abort();
  }, [contactCode]);

  const items = state?.code === contactCode ? state.items : [];
  if (items.length === 0) return null;

  return (
    <div className="border-t border-slate-100 px-3 py-2">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Requirements · {items.length}</p>
      <ul className="mt-1 space-y-1.5">
        {items.map((r) => (
          <li key={r.id} className="text-[12px]">
            <div className="flex items-center gap-1.5">
              <span className="text-slate-800">{requirementSummary(r)}</span>
              {r.status && <span className={`rounded-full px-1.5 text-[10.5px] font-medium ring-1 ring-inset ${statusTone(r.status)}`}>{r.status}</span>}
            </div>
            {r.areas && <p className="truncate text-[11px] text-slate-500" title={r.areas}>{r.areas}</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}
