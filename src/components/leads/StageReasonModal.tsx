"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Plus, Sparkles, Trash2, X } from "lucide-react";
import { STAGE_META, type Lead, type LeadStage } from "@/lib/data";
import { VoiceDictationButton } from "./VoiceControls";

type ExtraPair = { label: string; value: string };

const EXTRA_INFO_SUGGESTIONS = [
  "Preferred Unit / Floor",
  "Next Action",
  "Competitor Considered",
  "Decision Maker",
  "Loan Status",
  "Site Visit Slot",
];

type Props = {
  lead: Lead;
  toStage: LeadStage;
  onConfirm: (payload: {
    reason: string;
    extraInfo: ExtraPair[];
    nextFollowUp?: string;
  }) => void;
  onCancel: () => void;
};

export function StageReasonModal({ lead, toStage, onConfirm, onCancel }: Props) {
  const fromMeta = STAGE_META[lead.stage];
  const toMeta = STAGE_META[toStage];

  const [reason, setReason] = useState("");
  const [interimSpeech, setInterimSpeech] = useState("");
  const [nextFollowUp, setNextFollowUp] = useState(lead.nextFollowUp || "");
  const [extraInfo, setExtraInfo] = useState<ExtraPair[]>([]);
  const [showExtraBuilder, setShowExtraBuilder] = useState(false);
  const [error, setError] = useState("");
  const reasonRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = reasonRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [reason, interimSpeech]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onCancel();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  function addExtraRow(presetLabel = "") {
    setShowExtraBuilder(true);
    setExtraInfo((prev) => [...prev, { label: presetLabel, value: "" }]);
  }

  function updateExtraRow(idx: number, field: "label" | "value", val: string) {
    setExtraInfo((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: val } : row)),
    );
  }

  function removeExtraRow(idx: number) {
    setExtraInfo((prev) => prev.filter((_, i) => i !== idx));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanedReason = reason.trim();
    const validExtra = extraInfo.filter((x) => x.label.trim() && x.value.trim());
    if (!cleanedReason && validExtra.length === 0) {
      setError("Please select a quick reason or enter your reasoning for moving this lead.");
      return;
    }
    onConfirm({
      reason: cleanedReason,
      extraInfo: validExtra,
      nextFollowUp: nextFollowUp || undefined,
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="stage-reason-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-[#e5e7eb] bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-[#e5e7eb] px-5 py-4">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#6d28d9]">
              Drag & Drop Stage Transition
            </p>
            <h2 id="stage-reason-title" className="mt-0.5 text-[15px] font-semibold text-zinc-900">
              Reason for moving {lead.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close modal"
            className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-5 py-4">
          {/* Visual Stage From -> To */}
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#e5e7eb] bg-[#f8f9fb] px-3 py-2.5 text-xs">
            <span
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium ${fromMeta.pillBg} ${fromMeta.pillText}`}
            >
              <span className={`size-1.5 rounded-full ${fromMeta.dotColor}`} />
              {lead.stage}
            </span>
            <ArrowRight className="size-3.5 text-zinc-400" />
            <span
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium ${toMeta.pillBg} ${toMeta.pillText}`}
            >
              <span className={`size-1.5 rounded-full ${toMeta.dotColor}`} />
              {toStage}
            </span>
            <span className="ml-auto text-[11px] text-zinc-500">
              {lead.projectsInterestedIn}
            </span>
          </div>

          {/* Quick Reason Chips */}
          <div>
            <p className="mb-1.5 flex items-center gap-1 text-[11.5px] font-medium text-zinc-700">
              <Sparkles className="size-3 text-[#6d28d9]" />
              Quick reasons for {toStage}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {toMeta.quickReasons.map((chip) => {
                const selected = reason === chip;
                return (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => {
                      setReason(chip);
                      setError("");
                    }}
                    className={`rounded-full border px-2.5 py-1 text-[11.5px] transition-colors ${
                      selected
                        ? "border-[#6d28d9] bg-[#ede9fe] font-medium text-[#5b21b6]"
                        : "border-[#e5e7eb] bg-white text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50"
                    }`}
                  >
                    {chip}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Reasoning Textarea with Voice Dictation */}
          <div>
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="stage-reason-input"
                className="block text-[12px] font-medium text-zinc-800"
              >
                Stage move reasoning / note <span className="text-rose-500">*</span>
              </label>
              <VoiceDictationButton
                compact
                onInterimChange={setInterimSpeech}
                onFinalTranscript={(chunk) => {
                  setReason((prev) =>
                    prev.trim() ? `${prev.trimEnd()} ${chunk}` : chunk,
                  );
                  if (error) setError("");
                }}
              />
            </div>
            <textarea
              ref={reasonRef}
              id="stage-reason-input"
              value={
                interimSpeech
                  ? reason.trim()
                    ? `${reason.trimEnd()} ${interimSpeech}`
                    : interimSpeech
                  : reason
              }
              onChange={(e) => {
                if (interimSpeech) setInterimSpeech("");
                setReason(e.target.value);
                if (error) setError("");
              }}
              placeholder={`Explain or speak why ${lead.name} is moving to "${toStage}" (saved automatically to Lead Notes & Timeline)...`}
              className="erino-scroll h-[96px] w-full resize-none overflow-y-auto rounded-lg border border-[#e5e7eb] px-3 py-2 text-[12.5px] leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:border-[#6d28d9] focus:outline-none focus:ring-2 focus:ring-[#6d28d9]/15"
            />
            {interimSpeech && (
              <p className="mt-1 rounded bg-[#ede9fe]/70 px-2 py-1 text-[11px] italic text-[#5b21b6]">
                Listening: {interimSpeech}
              </p>
            )}
            {error && <p className="mt-1 text-[11.5px] text-rose-600">{error}</p>}
          </div>

          {/* Next Follow-up Date + Attach Extra Info */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="next-followup-input"
                className="mb-1 block text-[11.5px] font-medium text-zinc-700"
              >
                Update next follow-up date
              </label>
              <input
                id="next-followup-input"
                type="date"
                value={nextFollowUp}
                onChange={(e) => setNextFollowUp(e.target.value)}
                className="w-full rounded-lg border border-[#e5e7eb] px-2.5 py-1.5 text-[12px] text-zinc-800 focus:border-[#6d28d9] focus:outline-none focus:ring-2 focus:ring-[#6d28d9]/15"
              />
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={() => addExtraRow()}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#c4b5fd] bg-[#f5f3ff]/60 px-3 py-1.5 text-[12px] font-medium text-[#5b21b6] transition-colors hover:bg-[#ede9fe]"
              >
                <Plus className="size-3.5" />
                Attach Extra Info to Lead
              </button>
            </div>
          </div>

          {/* Optional Extra Info Builder */}
          {(showExtraBuilder || extraInfo.length > 0) && (
            <div className="space-y-2 rounded-lg border border-[#e5e7eb] bg-[#f8f9fb] p-3">
              <div className="flex items-center justify-between">
                <span className="text-[11.5px] font-medium text-zinc-700">
                  Extra Info (saved to Lead Profile & Note)
                </span>
                <div className="flex flex-wrap gap-1">
                  {EXTRA_INFO_SUGGESTIONS.slice(0, 3).map((sug) => (
                    <button
                      key={sug}
                      type="button"
                      onClick={() => addExtraRow(sug)}
                      className="rounded bg-white px-1.5 py-0.5 text-[10px] text-zinc-600 ring-1 ring-zinc-200 hover:text-[#6d28d9]"
                    >
                      + {sug}
                    </button>
                  ))}
                </div>
              </div>

              {extraInfo.map((row, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={row.label}
                    onChange={(e) => updateExtraRow(idx, "label", e.target.value)}
                    placeholder="Field name (e.g. Floor)"
                    className="w-2/5 rounded-md border border-[#e5e7eb] bg-white px-2.5 py-1.5 text-[12px] text-zinc-800 focus:border-[#6d28d9] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={row.value}
                    onChange={(e) => updateExtraRow(idx, "value", e.target.value)}
                    placeholder="Value (e.g. 12th+ East)"
                    className="flex-1 rounded-md border border-[#e5e7eb] bg-white px-2.5 py-1.5 text-[12px] text-zinc-800 focus:border-[#6d28d9] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => removeExtraRow(idx)}
                    aria-label="Remove extra field"
                    className="rounded p-1 text-zinc-400 hover:bg-zinc-200/70 hover:text-rose-600"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between border-t border-[#e5e7eb] pt-3">
            <button
              type="button"
              onClick={() =>
                onConfirm({
                  reason: `Moved from ${lead.stage} to ${toStage}`,
                  extraInfo: [],
                  nextFollowUp: nextFollowUp || undefined,
                })
              }
              className="text-[11.5px] font-medium text-zinc-500 hover:text-zinc-800"
            >
              Quick move without detailed note
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onCancel}
                className="rounded-lg border border-[#e5e7eb] bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-zinc-700 hover:bg-zinc-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#6d28d9] px-4 py-1.5 text-[12.5px] font-medium text-white shadow-xs transition-colors hover:bg-[#5b21b6]"
              >
                Confirm Stage Move
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
