"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Contact } from "lucide-react";
import { useLeadsStore } from "@/components/LeadsProvider";
import type { Lead } from "@/lib/data";
import { contactName, type ContactRecord } from "@/lib/contacts";
import { ContactRequirements } from "@/components/requirements/ContactRequirements";
import { fetchContacts } from "./api";

/**
 * Shows the contact linked to a lead, or the same-name contacts staff can choose
 * from when the name match was unsure. Choosing one fills the lead's empty phone/email/city.
 */
export function LeadContactCard({ lead }: { lead: Lead }) {
  const { updateLeadFields, currentUser } = useLeadsStore();
  const codes = lead.contactCode ? [lead.contactCode] : (lead.possibleContactCodes ?? []);
  const codesKey = codes.join(",");
  const [state, setState] = useState<{ key: string; items: ContactRecord[]; error: boolean } | null>(null);

  useEffect(() => {
    if (!codesKey) return;
    const controller = new AbortController();
    fetchContacts({ codes: codesKey, pageSize: 50 }, controller.signal)
      .then((r) => setState({ key: codesKey, items: r.items, error: false }))
      .catch(() => { if (!controller.signal.aborted) setState({ key: codesKey, items: [], error: true }); });
    return () => controller.abort();
  }, [codesKey]);

  if (!codesKey) return null;
  const loaded = state?.key === codesKey ? state : null;

  function choose(c: ContactRecord) {
    updateLeadFields(
      lead.id,
      {
        contactCode: c.clientCode,
        possibleContactCodes: [],
        ...(!lead.phone && c.mobile ? { phone: c.mobile } : {}),
        ...(!lead.email && c.email ? { email: c.email } : {}),
        ...(!lead.city && c.city ? { city: c.city } : {}),
      },
      `${currentUser} linked contact ${c.clientCode}`,
    );
  }

  function unlink() {
    updateLeadFields(lead.id, { contactCode: undefined }, `${currentUser} unlinked contact ${lead.contactCode}`);
  }

  const linked = Boolean(lead.contactCode);

  return (
    <section className="mt-3.5 rounded-lg border border-slate-200 bg-white">
      <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2">
        <h3 className="flex items-center gap-1.5 text-[12px] font-semibold text-slate-700">
          <Contact className="size-3.5 text-slate-400" aria-hidden />
          {linked ? "Contact" : `Possible contacts · ${codes.length}`}
        </h3>
        {linked ? (
          <button type="button" onClick={unlink} className="text-[11.5px] font-medium text-slate-500 hover:text-red-600">Unlink</button>
        ) : (
          <span className="text-[11px] text-slate-400">Same name, different numbers</span>
        )}
      </div>
      {!loaded ? (
        <p className="px-3 py-2.5 text-[12px] text-slate-400">Loading…</p>
      ) : loaded.error ? (
        <p className="px-3 py-2.5 text-[12px] text-slate-400">Contacts are unavailable right now.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {loaded.items.map((c) => (
            <li key={c.id} className="flex items-start justify-between gap-3 px-3 py-2">
              <div className="min-w-0 text-[12px]">
                <p className="truncate font-medium text-slate-900">{contactName(c)}</p>
                <p className="text-slate-600">
                  {[c.mobile, c.altMobile].filter(Boolean).join(" · ") || "No mobile"}
                </p>
                <p className="truncate text-[11px] text-slate-400">
                  {[c.clientCode, c.email, c.company, c.assignedTo && `Assigned: ${c.assignedTo}`].filter(Boolean).join(" · ")}
                </p>
                {linked && c.comments && <p className="mt-1 line-clamp-3 text-[11px] text-slate-500">{c.comments}</p>}
              </div>
              {!linked && (
                <button
                  type="button"
                  onClick={() => choose(c)}
                  className="shrink-0 rounded-md border border-slate-200 px-2 py-1 text-[11.5px] font-medium text-blue-600 hover:bg-blue-50"
                >
                  This one
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {linked && lead.contactCode && <ContactRequirements contactCode={lead.contactCode} />}
      {linked && (
        <Link href="/contacts" className="block border-t border-slate-100 px-3 py-1.5 text-[11.5px] font-medium text-blue-600 hover:text-blue-700">
          Open Contacts
        </Link>
      )}
    </section>
  );
}
