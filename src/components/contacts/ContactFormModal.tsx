"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { formatDateTime } from "@/lib/format";
import {
  CONTACT_FIELDS,
  CONTACT_LABELS,
  EMPTY_CONTACT,
  validateContactInput,
  type ContactField,
  type ContactInput,
  type ContactRecord,
} from "@/lib/contacts";
import { createContact, updateContact } from "./api";

const inputClass =
  "h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-[13px] text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-3 focus:ring-blue-500/15";

const SECTIONS: { title: string; fields: ContactField[] }[] = [
  { title: "Basic info", fields: ["displayName", "firstName", "lastName", "designation", "company", "assignedTo", "sourceChannel", "registrationDate"] },
  { title: "Phone & email", fields: ["mobile", "altMobile", "officePhone", "otherPhone", "email", "altEmail", "officeEmail"] },
  { title: "Address", fields: ["area", "city", "state", "country"] },
];

export function ContactFormModal({
  initial,
  onCancel,
  onSaved,
}: {
  initial?: ContactRecord;
  onCancel: () => void;
  onSaved: (saved: ContactRecord) => void;
}) {
  const [draft, setDraft] = useState<ContactInput>(() =>
    initial ? (Object.fromEntries(CONTACT_FIELDS.map((f) => [f, initial[f]])) as ContactInput) : { ...EMPTY_CONTACT },
  );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !saving && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel, saving]);

  const set = (f: ContactField, v: string) => setDraft((d) => ({ ...d, [f]: v }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = validateContactInput(draft);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    setSaving(true);
    setError("");
    try {
      onSaved(initial ? await updateContact(initial.id, parsed.value) : await createContact(parsed.value));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the contact.");
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 backdrop-blur-[2px] sm:items-center sm:p-4" onMouseDown={() => !saving && onCancel()}>
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="contact-form-title"
        onSubmit={handleSubmit}
        onMouseDown={(e) => e.stopPropagation()}
        noValidate
        className="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="contact-form-title" className="text-[16px] font-semibold text-slate-900">
              {initial ? `Edit contact · ${initial.clientCode}` : "Add contact"}
            </h2>
            <p className="text-[12.5px] text-slate-500">Only a client name or first name is required. The Client Code is given automatically.</p>
          </div>
          <button type="button" onClick={onCancel} aria-label="Close" className="grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100">
            <X className="size-4" aria-hidden />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {SECTIONS.map((s) => (
            <section key={s.title} className="space-y-3">
              <h3 className="border-b border-slate-100 pb-1.5 text-[12px] font-semibold uppercase tracking-wide text-slate-500">{s.title}</h3>
              <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-3">
                {s.fields.map((f) => (
                  <label key={f} className="block text-[12.5px] font-medium text-slate-700">
                    {CONTACT_LABELS[f]}
                    <input
                      type={f === "registrationDate" ? "date" : f.toLowerCase().includes("email") ? "email" : f === "mobile" || f === "altMobile" ? "tel" : "text"}
                      value={draft[f]}
                      onChange={(e) => set(f, e.target.value)}
                      className={`${inputClass} mt-1`}
                    />
                  </label>
                ))}
              </div>
            </section>
          ))}
          <label className="block text-[12.5px] font-medium text-slate-700">
            {CONTACT_LABELS.comments}
            <textarea
              value={draft.comments}
              onChange={(e) => set("comments", e.target.value)}
              rows={3}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-[13px] text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-3 focus:ring-blue-500/15"
            />
          </label>
          {initial && (
            <p className="rounded-lg bg-slate-50 px-3 py-2 text-[12px] text-slate-500">
              Created {formatDateTime(initial.createdAt)}{initial.createdBy ? ` by ${initial.createdBy}` : ""} · Last updated{" "}
              {formatDateTime(initial.updatedAt)}{initial.updatedBy ? ` by ${initial.updatedBy}` : ""}
            </p>
          )}
        </div>

        {error && <p role="alert" className="border-t border-red-100 bg-red-50 px-6 py-2 text-[12.5px] text-red-700">{error}</p>}
        <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50/60 px-6 py-3.5">
          <button type="button" onClick={onCancel} disabled={saving} className="h-9 rounded-lg border border-slate-200 bg-white px-3.5 text-[13px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="h-9 rounded-lg bg-blue-600 px-4 text-[13px] font-medium text-white shadow-xs hover:bg-blue-700 disabled:opacity-60">
            {saving ? "Saving…" : initial ? "Save changes" : "Add contact"}
          </button>
        </div>
      </form>
    </div>
  );
}
