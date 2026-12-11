"use client";

import { AssigneePicker } from "@/components/AssigneePicker";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import {
  EMPTY_REQUIREMENT,
  REQUIREMENT_STATUSES,
  formatRupees,
  validateRequirementInput,
  type RequirementInput,
  type RequirementRecord,
} from "@/lib/requirements";
import { createRequirement, updateRequirement } from "./api";

const inputClass =
  "mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-[13px] text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-3 focus:ring-blue-500/15";
const labelClass = "block text-[12.5px] font-medium text-slate-700";

const KEYS = Object.keys(EMPTY_REQUIREMENT) as (keyof RequirementInput)[];

/** Budgets are typed as plain rupees; empty means "not set". */
const toNumber = (v: string) => (v.trim() === "" ? null : Number(v.replace(/[,\s]/g, "")));

export function RequirementFormModal({
  initial,
  assignees,
  onCancel,
  onSaved,
}: {
  assignees: readonly string[];
  initial?: RequirementRecord;
  onCancel: () => void;
  onSaved: (saved: RequirementRecord) => void;
}) {
  const [draft, setDraft] = useState<RequirementInput>(() =>
    initial ? (Object.fromEntries(KEYS.map((k) => [k, initial[k]])) as RequirementInput) : { ...EMPTY_REQUIREMENT },
  );
  const [budget, setBudget] = useState({
    min: initial?.budgetMin != null ? String(initial.budgetMin) : "",
    max: initial?.budgetMax != null ? String(initial.budgetMax) : "",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !saving && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel, saving]);

  const set = <K extends keyof RequirementInput>(k: K, v: RequirementInput[K]) => setDraft((d) => ({ ...d, [k]: v }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = validateRequirementInput({ ...draft, budgetMin: toNumber(budget.min), budgetMax: toNumber(budget.max) });
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    setSaving(true);
    setError("");
    try {
      onSaved(initial ? await updateRequirement(initial.id, parsed.value) : await createRequirement(parsed.value));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the requirement.");
      setSaving(false);
    }
  }

  const text = (k: "clientName" | "mobile" | "email" | "contactCode" | "propertyType" | "beds" | "areas" | "city" | "source", label: string, hint?: string) => (
    <label className={labelClass}>
      {label}
      <input
        type={k === "email" ? "email" : k === "mobile" ? "tel" : "text"}
        value={draft[k]}
        onChange={(e) => set(k, e.target.value)}
        placeholder={hint}
        className={inputClass}
      />
    </label>
  );
  const budgetField = (k: "min" | "max", label: string) => {
    const n = toNumber(budget[k]);
    return (
      <label className={labelClass}>
        {label}
        <input
          inputMode="numeric"
          value={budget[k]}
          onChange={(e) => setBudget((b) => ({ ...b, [k]: e.target.value }))}
          placeholder="Amount in ₹"
          className={inputClass}
        />
        <span className="mt-0.5 block h-4 text-[11px] font-normal text-slate-400">{n != null && Number.isFinite(n) ? formatRupees(n) : ""}</span>
      </label>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 backdrop-blur-[2px] sm:items-center sm:p-4" onMouseDown={() => !saving && onCancel()}>
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="requirement-form-title"
        onSubmit={handleSubmit}
        onMouseDown={(e) => e.stopPropagation()}
        noValidate
        className="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="requirement-form-title" className="text-[16px] font-semibold text-slate-900">
              {initial ? `Edit requirement · ${initial.enquiryCode}` : "Add requirement"}
            </h2>
            <p className="text-[12.5px] text-slate-500">Only the client name is required.</p>
          </div>
          <button type="button" onClick={onCancel} aria-label="Close" className="grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100">
            <X className="size-4" aria-hidden />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          <section className="space-y-3">
            <h3 className="border-b border-slate-100 pb-1.5 text-[12px] font-semibold uppercase tracking-wide text-slate-500">Client</h3>
            <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-3">
              {text("clientName", "Client name")}
              {text("mobile", "Mobile")}
              {text("email", "Email")}
              {text("contactCode", "Contact code", "e.g. CLIENT_20123")}
              <AssigneePicker value={draft.assignedTo} options={assignees} onChange={(value) => set("assignedTo", value)} />
              {text("source", "Source")}
            </div>
          </section>
          <section className="space-y-3">
            <h3 className="border-b border-slate-100 pb-1.5 text-[12px] font-semibold uppercase tracking-wide text-slate-500">What they want</h3>
            <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-3">
              <label className={labelClass}>
                Buy or rent
                <select value={draft.purpose} onChange={(e) => set("purpose", e.target.value as RequirementInput["purpose"])} className={inputClass}>
                  <option value="Buy">Buy</option>
                  <option value="Rent">Rent</option>
                </select>
              </label>
              <label className={labelClass}>
                Category
                <select value={draft.category} onChange={(e) => set("category", e.target.value as RequirementInput["category"])} className={inputClass}>
                  <option value="Residential">Residential</option>
                  <option value="Commercial">Commercial</option>
                </select>
              </label>
              {text("propertyType", "Property type", "Flat / Apartment, Office…")}
              {text("beds", "BHK", "e.g. 2,3")}
              {budgetField("min", draft.purpose === "Rent" ? "Rent from (per month)" : "Budget from")}
              {budgetField("max", draft.purpose === "Rent" ? "Rent up to (per month)" : "Budget up to")}
              <div className="sm:col-span-2">{text("areas", "Preferred areas", "Worli, Lower Parel…")}</div>
              {text("city", "City")}
              <label className={labelClass}>
                Status
                <select value={draft.status} onChange={(e) => set("status", e.target.value)} className={inputClass}>
                  {REQUIREMENT_STATUSES.map((s) => <option key={s} value={s}>{s === "Dead" ? "Dead (lost)" : s}</option>)}
                </select>
              </label>
            </div>
          </section>
          <label className={labelClass}>
            Notes
            <textarea
              value={draft.comments}
              onChange={(e) => set("comments", e.target.value)}
              rows={4}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-[13px] text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-3 focus:ring-blue-500/15"
            />
          </label>
        </div>

        {error && <p role="alert" className="border-t border-red-100 bg-red-50 px-6 py-2 text-[12.5px] text-red-700">{error}</p>}
        <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50/60 px-6 py-3.5">
          <button type="button" onClick={onCancel} disabled={saving} className="h-9 rounded-lg border border-slate-200 bg-white px-3.5 text-[13px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="h-9 rounded-lg bg-red-600 px-4 text-[13px] font-medium text-white shadow-xs hover:bg-red-700 disabled:opacity-60">
            {saving ? "Saving…" : initial ? "Save changes" : "Add requirement"}
          </button>
        </div>
      </form>
    </div>
  );
}
