"use client";

import { useLayoutEffect, useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import {
  AUTO_ASSIGN,
  BUDGET_RANGES,
  BUYING_TIMELINES,
  LEAD_SOURCES,
  LEAD_STAGES,
  PROJECTS,
  type BudgetRange,
  type BuyingTimeline,
  type LeadSource,
  type LeadStage,
} from "@/lib/data";
import { useLeadsStore, type NewLeadInput } from "../LeadsProvider";

type Props = {
  initialProject?: string;
  onCreate: (input: NewLeadInput) => void;
  onClose: () => void;
};

export function AddLeadModal({ initialProject = PROJECTS[0], onCreate, onClose }: Props) {
  const { currentUser, isManager, owners } = useLeadsStore();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("Mumbai");
  const [source, setSource] = useState<LeadSource>("Google Ads");
  const [stage, setStage] = useState<LeadStage>("New Lead");
  const [owner, setOwner] = useState(isManager ? AUTO_ASSIGN : currentUser);
  const [projectsInterestedIn, setProjectsInterestedIn] = useState<string>(initialProject);
  const [budgetRange, setBudgetRange] = useState<BudgetRange>("50L-1CR");
  const [buyingTimeline, setBuyingTimeline] = useState<BuyingTimeline>("Within this month");
  const [requirementType, setRequirementType] = useState("3BHK");
  const [purpose, setPurpose] = useState<"End-use" | "Investment">("End-use");
  const [nextFollowUp, setNextFollowUp] = useState("2026-12-03");
  const [initialNote, setInitialNote] = useState("");
  const [extraInfo, setExtraInfo] = useState<{ label: string; value: string }[]>([]);
  const [error, setError] = useState("");

  useLayoutEffect(() => {
    const rootStyle = document.documentElement.style;
    const previousOverflow = rootStyle.overflow;
    rootStyle.overflow = "hidden";
    return () => {
      rootStyle.overflow = previousOverflow;
    };
  }, []);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      setError("Lead name and phone number are required.");
      return;
    }
    onCreate({
      name,
      phone,
      email: email || `${name.toLowerCase().replace(/\s+/g, ".")}@gmail.com`,
      city,
      source,
      stage,
      owner,
      projectsInterestedIn,
      budgetRange,
      buyingTimeline,
      requirementType,
      purpose,
      nextFollowUp,
      initialNote,
      extraInfo,
    });
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-lead-title"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto overscroll-contain rounded-xl border border-[#e5e7eb] bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#e5e7eb] bg-white px-5 py-3.5">
          <div>
            <h2 id="add-lead-title" className="text-[15px] font-semibold text-zinc-900">
              Add New Lead
            </h2>
            <p className="text-[11.5px] text-zinc-500">
              Capture enquiry details, initial notes, and custom extra info.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Lead Name *">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Aarav Deshmukh"
                className={inputCls}
              />
            </Field>
            <Field label="Phone Number *">
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. +91 98201 55432"
                className={inputCls}
              />
            </Field>
            <Field label="Email">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="aarav@example.com"
                className={inputCls}
              />
            </Field>
            <Field label="City">
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Mumbai / Bengaluru / Pune"
                className={inputCls}
              />
            </Field>

            <Field label="Pipeline Stage">
              <select
                value={stage}
                onChange={(e) => setStage(e.target.value as LeadStage)}
                className={inputCls}
              >
                {LEAD_STAGES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Owner">
              <select
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
                disabled={!isManager}
                title={isManager ? undefined : "Leads you add are assigned to you"}
                className={`${inputCls} disabled:cursor-not-allowed disabled:opacity-70`}
              >
                {(isManager ? [AUTO_ASSIGN, ...owners] : [currentUser]).map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Project Interested In">
              <select
                value={projectsInterestedIn}
                onChange={(e) => setProjectsInterestedIn(e.target.value)}
                className={inputCls}
              >
                {PROJECTS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Source">
              <select
                value={source}
                onChange={(e) => setSource(e.target.value as LeadSource)}
                className={inputCls}
              >
                {LEAD_SOURCES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Budget Range">
              <select
                value={budgetRange}
                onChange={(e) => setBudgetRange(e.target.value as BudgetRange)}
                className={inputCls}
              >
                {BUDGET_RANGES.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Buying Timeline">
              <select
                value={buyingTimeline}
                onChange={(e) => setBuyingTimeline(e.target.value as BuyingTimeline)}
                className={inputCls}
              >
                {BUYING_TIMELINES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Requirement Type">
              <input
                type="text"
                value={requirementType}
                onChange={(e) => setRequirementType(e.target.value)}
                placeholder="2BHK / 3BHK / Villa / Plot"
                className={inputCls}
              />
            </Field>
            <Field label="Purpose & Next Follow-up">
              <div className="flex gap-2">
                <select
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value as "End-use" | "Investment")}
                  className={`${inputCls} w-1/2`}
                >
                  <option value="End-use">End-use</option>
                  <option value="Investment">Investment</option>
                </select>
                <input
                  type="date"
                  value={nextFollowUp}
                  onChange={(e) => setNextFollowUp(e.target.value)}
                  className={`${inputCls} w-1/2`}
                />
              </div>
            </Field>
          </div>

          <Field label="Initial Note (attached to lead)">
            <textarea
              rows={2}
              value={initialNote}
              onChange={(e) => setInitialNote(e.target.value)}
              placeholder="Add initial call summary, buyer preferences, or remarks..."
              className={inputCls}
            />
          </Field>

          <div className="space-y-2 rounded-lg border border-[#e5e7eb] bg-[#f8f9fb] p-3">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-zinc-700">
                Extra Info Fields (Optional)
              </span>
              <button
                type="button"
                onClick={() =>
                  setExtraInfo((prev) => [...prev, { label: "", value: "" }])
                }
                className="inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1 text-[11px] font-medium text-[#6d28d9] ring-1 ring-[#e5e7eb] hover:bg-[#f5f3ff]"
              >
                <Plus className="size-3" />
                Add Extra Field
              </button>
            </div>
            {extraInfo.length === 0 && (
              <p className="text-[11px] text-zinc-400">
                Attach custom attributes like Preferred Floor, Loan Bank, or Family Size.
              </p>
            )}
            {extraInfo.map((row, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={row.label}
                  onChange={(e) =>
                    setExtraInfo((prev) =>
                      prev.map((r, i) => (i === idx ? { ...r, label: e.target.value } : r)),
                    )
                  }
                  placeholder="Label (e.g. Loan Bank)"
                  className={`${inputCls} w-2/5 bg-white`}
                />
                <input
                  type="text"
                  value={row.value}
                  onChange={(e) =>
                    setExtraInfo((prev) =>
                      prev.map((r, i) => (i === idx ? { ...r, value: e.target.value } : r)),
                    )
                  }
                  placeholder="Value (e.g. SBI Pre-approved)"
                  className={`${inputCls} flex-1 bg-white`}
                />
                <button
                  type="button"
                  onClick={() =>
                    setExtraInfo((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="rounded p-1 text-zinc-400 hover:bg-zinc-200 hover:text-rose-600"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-[#e5e7eb] pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#e5e7eb] bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-zinc-700 hover:bg-zinc-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-red-600 px-4 py-1.5 text-[12.5px] font-medium text-white shadow-xs hover:bg-red-700"
            >
              Create Lead
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const inputCls =
  "w-full rounded-md border border-[#e5e7eb] bg-white px-2.5 py-1.5 text-[12.5px] text-zinc-900 placeholder:text-zinc-400 focus:border-[#6d28d9] focus:outline-none focus:ring-2 focus:ring-[#6d28d9]/15";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11.5px] font-medium text-zinc-700">{label}</span>
      {children}
    </label>
  );
}
