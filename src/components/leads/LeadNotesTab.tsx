"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  Pencil,
  Pin,
  Plus,
  StickyNote,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import type { Lead, LeadNote, NoteCategory } from "@/lib/data";
import { formatDateTime } from "@/lib/format";
import { useLeadsStore } from "../LeadsProvider";
import { ReadAloudButton, VoiceDictationButton } from "./VoiceControls";

const CATEGORIES: NoteCategory[] = [
  "General",
  "Call Summary",
  "Site Visit",
  "Extra Info",
];

const QUICK_EXTRA_KEYS = [
  "Preferred Floor",
  "Loan Status",
  "Decision Maker",
  "Parking Need",
  "Current Residence",
  "Special Request",
];

export function LeadNotesTab({ lead }: { lead: Lead }) {
  const {
    addNote,
    togglePinNote,
    updateNoteContent,
    deleteNote,
    addExtraInfo,
    updateExtraInfo,
    deleteExtraInfo,
  } = useLeadsStore();

  // Note composer state
  const [content, setContent] = useState("");
  const [interimSpeech, setInterimSpeech] = useState("");
  const [category, setCategory] = useState<NoteCategory>("General");
  const [pinned, setPinned] = useState(false);
  const [noteExtraRows, setNoteExtraRows] = useState<{ label: string; value: string }[]>([]);
  const noteTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = noteTextareaRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [content, interimSpeech]);

  // Inline note editing
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");

  // Standalone extra info quick-add
  const [newExtraLabel, setNewExtraLabel] = useState("");
  const [newExtraValue, setNewExtraValue] = useState("");
  const [editingExtraId, setEditingExtraId] = useState<string | null>(null);
  const [editExtraLabel, setEditExtraLabel] = useState("");
  const [editExtraValue, setEditExtraValue] = useState("");

  function handleSaveNote(e: React.FormEvent) {
    e.preventDefault();
    const validExtra = noteExtraRows.filter((r) => r.label.trim() && r.value.trim());
    if (!content.trim() && validExtra.length === 0) return;

    addNote({
      leadId: lead.id,
      content,
      category,
      pinned,
      extraInfo: validExtra,
    });
    setContent("");
    setPinned(false);
    setNoteExtraRows([]);
  }

  function handleAddStandaloneExtra(e: React.FormEvent) {
    e.preventDefault();
    if (!newExtraLabel.trim() || !newExtraValue.trim()) return;
    addExtraInfo(lead.id, newExtraLabel, newExtraValue);
    setNewExtraLabel("");
    setNewExtraValue("");
  }

  const sortedNotes = [...lead.notes].sort((a, b) => {
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return (
    <div className="space-y-4">
      {/* Note Composer with Attached Extra Info */}
      <form
        onSubmit={handleSaveNote}
        className="rounded-lg border border-[#e5e7eb] bg-[#f8f9fb] p-3"
      >
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <StickyNote className="size-3.5 text-[#6d28d9]" />
            <span className="text-[12px] font-semibold text-zinc-800">
              Add Note & Extra Info
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <select
              aria-label="Note category"
              value={category}
              onChange={(e) => setCategory(e.target.value as NoteCategory)}
              className="rounded border border-[#e5e7eb] bg-white px-2 py-0.5 text-[11px] text-zinc-700 focus:border-[#6d28d9] focus:outline-none"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setPinned((p) => !p)}
              title="Pin note"
              className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] transition-colors ${
                pinned
                  ? "border-[#6d28d9] bg-[#ede9fe] font-medium text-[#5b21b6]"
                  : "border-[#e5e7eb] bg-white text-zinc-500 hover:text-zinc-800"
              }`}
            >
              <Pin className="size-3" />
              Pin
            </button>
          </div>
        </div>

        <textarea
          ref={noteTextareaRef}
          value={
            interimSpeech
              ? content.trim()
                ? `${content.trimEnd()} ${interimSpeech}`
                : interimSpeech
              : content
          }
          onChange={(e) => {
            if (interimSpeech) setInterimSpeech("");
            setContent(e.target.value);
          }}
          placeholder={`Type or click "Speak Note" to dictate for ${lead.name}...`}
          className="erino-scroll h-[110px] w-full resize-none overflow-y-auto rounded-md border border-[#e5e7eb] bg-white px-2.5 py-2 text-[12px] leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:border-[#6d28d9] focus:outline-none focus:ring-2 focus:ring-[#6d28d9]/15"
        />

        {interimSpeech && (
          <p className="mt-1 rounded bg-[#ede9fe]/70 px-2 py-1 text-[11px] italic text-[#5b21b6]">
            Speaking live: {interimSpeech}
          </p>
        )}

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <VoiceDictationButton
            onInterimChange={setInterimSpeech}
            onFinalTranscript={(chunk) =>
              setContent((prev) =>
                prev.trim() ? `${prev.trimEnd()} ${chunk}` : chunk,
              )
            }
          />
          <span className="text-[10.5px] text-zinc-400">
            Speak &amp; type together
          </span>
        </div>

        {/* Extra Info rows attached directly to this note */}
        {noteExtraRows.length > 0 && (
          <div className="mt-2 space-y-1.5 rounded-md border border-[#e5e7eb] bg-white p-2">
            <p className="text-[10.5px] font-medium text-zinc-500">
              Extra Info attached with this note (also saved to lead profile):
            </p>
            {noteExtraRows.map((row, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={row.label}
                  onChange={(e) =>
                    setNoteExtraRows((prev) =>
                      prev.map((r, i) => (i === idx ? { ...r, label: e.target.value } : r)),
                    )
                  }
                  placeholder="Field (e.g. Floor)"
                  className="w-2/5 rounded border border-[#e5e7eb] px-2 py-1 text-[11.5px] focus:border-[#6d28d9] focus:outline-none"
                />
                <input
                  type="text"
                  value={row.value}
                  onChange={(e) =>
                    setNoteExtraRows((prev) =>
                      prev.map((r, i) => (i === idx ? { ...r, value: e.target.value } : r)),
                    )
                  }
                  placeholder="Value (e.g. 10th+ East)"
                  className="flex-1 rounded border border-[#e5e7eb] px-2 py-1 text-[11.5px] focus:border-[#6d28d9] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() =>
                    setNoteExtraRows((prev) => prev.filter((_, i) => i !== idx))
                  }
                  aria-label="Remove row"
                  className="rounded p-1 text-zinc-400 hover:text-rose-600"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() =>
                setNoteExtraRows((prev) => [...prev, { label: "", value: "" }])
              }
              className="inline-flex items-center gap-1 rounded-md border border-dashed border-[#c4b5fd] bg-white px-2 py-1 text-[11px] font-medium text-[#5b21b6] hover:bg-[#f5f3ff]"
            >
              <Plus className="size-3" />
              Attach Extra Info
            </button>
            {QUICK_EXTRA_KEYS.slice(0, 2).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() =>
                  setNoteExtraRows((prev) => [...prev, { label: key, value: "" }])
                }
                className="rounded bg-white px-1.5 py-0.5 text-[10px] text-zinc-500 ring-1 ring-zinc-200 hover:text-[#6d28d9]"
              >
                + {key}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={
              !content.trim() &&
              !noteExtraRows.some((r) => r.label.trim() && r.value.trim())
            }
            className="rounded-md bg-[#6d28d9] px-3 py-1.5 text-[11.5px] font-medium text-white transition-colors hover:bg-[#5b21b6] disabled:cursor-not-allowed disabled:opacity-45"
          >
            Save Note
          </button>
        </div>
      </form>

      {/* Extra Info Attached to Lead Profile */}
      <div className="rounded-lg border border-[#e5e7eb] bg-white p-3">
        <div className="mb-2 flex items-center justify-between">
          <h4 className="flex items-center gap-1.5 text-[12px] font-semibold text-zinc-800">
            <Tag className="size-3.5 text-[#6d28d9]" />
            Extra Info Attached ({lead.extraInfo.length})
          </h4>
        </div>

        {lead.extraInfo.length > 0 ? (
          <div className="mb-2.5 grid grid-cols-1 gap-1.5">
            {lead.extraInfo.map((ex) => {
              const isEditing = editingExtraId === ex.id;
              return (
                <div
                  key={ex.id}
                  className="group flex items-center justify-between gap-2 rounded-md border border-[#eef0f3] bg-[#f8f9fb] px-2.5 py-1.5 text-[11.5px]"
                >
                  {isEditing ? (
                    <div className="flex flex-1 items-center gap-1.5">
                      <input
                        type="text"
                        value={editExtraLabel}
                        onChange={(e) => setEditExtraLabel(e.target.value)}
                        className="w-1/3 rounded border border-[#6d28d9] bg-white px-1.5 py-0.5 text-[11.5px]"
                      />
                      <input
                        type="text"
                        value={editExtraValue}
                        onChange={(e) => setEditExtraValue(e.target.value)}
                        className="flex-1 rounded border border-[#6d28d9] bg-white px-1.5 py-0.5 text-[11.5px]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          updateExtraInfo(lead.id, ex.id, editExtraLabel, editExtraValue);
                          setEditingExtraId(null);
                        }}
                        className="rounded bg-[#6d28d9] p-1 text-white"
                      >
                        <Check className="size-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingExtraId(null)}
                        className="rounded p-1 text-zinc-400 hover:bg-zinc-200"
                      >
                        <X className="size-3" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="min-w-0 flex-1">
                        <span className="font-medium text-zinc-500">{ex.label}: </span>
                        <span className="font-semibold text-zinc-900">{ex.value}</span>
                      </div>
                      <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingExtraId(ex.id);
                            setEditExtraLabel(ex.label);
                            setEditExtraValue(ex.value);
                          }}
                          aria-label={`Edit ${ex.label}`}
                          className="rounded p-1 text-zinc-400 hover:bg-zinc-200 hover:text-zinc-700"
                        >
                          <Pencil className="size-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteExtraInfo(lead.id, ex.id)}
                          aria-label={`Delete ${ex.label}`}
                          className="rounded p-1 text-zinc-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="size-3" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <p className="mb-2.5 text-[11px] text-zinc-400">
            No extra info fields attached yet. Add custom details below.
          </p>
        )}

        <form onSubmit={handleAddStandaloneExtra} className="flex items-center gap-1.5">
          <input
            type="text"
            value={newExtraLabel}
            onChange={(e) => setNewExtraLabel(e.target.value)}
            placeholder="Extra field (e.g. Loan Bank)"
            className="w-2/5 rounded-md border border-[#e5e7eb] px-2 py-1 text-[11.5px] focus:border-[#6d28d9] focus:outline-none"
          />
          <input
            type="text"
            value={newExtraValue}
            onChange={(e) => setNewExtraValue(e.target.value)}
            placeholder="Details (e.g. ICICI ₹65L)"
            className="flex-1 rounded-md border border-[#e5e7eb] px-2 py-1 text-[11.5px] focus:border-[#6d28d9] focus:outline-none"
          />
          <button
            type="submit"
            className="shrink-0 rounded-md border border-[#e5e7eb] bg-[#f8f9fb] px-2.5 py-1 text-[11.5px] font-medium text-zinc-700 hover:bg-[#ede9fe] hover:text-[#5b21b6]"
          >
            + Add
          </button>
        </form>
      </div>

      {/* Notes Feed */}
      <div className="space-y-2.5">
        {sortedNotes.map((note: LeadNote) => {
          const isEditing = editingNoteId === note.id;
          return (
            <article
              key={note.id}
              className={`rounded-lg border p-3 ${
                note.pinned
                  ? "border-[#c4b5fd] bg-[#faf8ff]"
                  : "border-[#e5e7eb] bg-white"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                      note.category === "Stage Move Reason"
                        ? "bg-amber-100 text-amber-800"
                        : note.category === "Site Visit"
                          ? "bg-emerald-100 text-emerald-800"
                          : note.category === "Call Summary"
                            ? "bg-sky-100 text-sky-800"
                            : "bg-zinc-100 text-zinc-700"
                    }`}
                  >
                    {note.category}
                  </span>
                  {note.stageTransition && (
                    <span className="inline-flex items-center gap-1 rounded bg-[#f3f0ff] px-1.5 py-0.5 text-[10px] font-medium text-[#5b21b6]">
                      {note.stageTransition.from}
                      <ArrowRight className="size-2.5" />
                      {note.stageTransition.to}
                    </span>
                  )}
                  {note.pinned && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-[#6d28d9]">
                      <Pin className="size-2.5" /> Pinned
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <ReadAloudButton text={note.content} />
                  <button
                    type="button"
                    onClick={() => togglePinNote(lead.id, note.id)}
                    title={note.pinned ? "Unpin note" : "Pin note"}
                    className={`rounded p-1 hover:bg-zinc-100 ${
                      note.pinned ? "text-[#6d28d9]" : "text-zinc-400"
                    }`}
                  >
                    <Pin className="size-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingNoteId(note.id);
                      setNoteDraft(note.content);
                    }}
                    title="Edit note"
                    className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
                  >
                    <Pencil className="size-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteNote(lead.id, note.id)}
                    title="Delete note"
                    className="rounded p-1 text-zinc-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="size-3" />
                  </button>
                </div>
              </div>

              {isEditing ? (
                <div className="mt-2 space-y-2">
                  <textarea
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    className="erino-scroll h-[84px] w-full resize-none overflow-y-auto rounded border border-[#6d28d9] p-2 text-[12px] focus:outline-none"
                  />
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingNoteId(null)}
                      className="rounded border border-[#e5e7eb] px-2 py-1 text-[11px] text-zinc-600"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        updateNoteContent(lead.id, note.id, noteDraft);
                        setEditingNoteId(null);
                      }}
                      className="rounded bg-[#6d28d9] px-2.5 py-1 text-[11px] font-medium text-white"
                    >
                      Save
                    </button>
                  </div>
                </div>
              ) : (
                <p className="mt-1.5 whitespace-pre-wrap text-[12px] leading-relaxed text-zinc-800">
                  {note.content}
                </p>
              )}

              {note.extraInfo && note.extraInfo.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5 border-t border-zinc-100 pt-2">
                  {note.extraInfo.map((info, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1 rounded-md border border-[#e5e7eb] bg-[#f8f9fb] px-2 py-0.5 text-[11px]"
                    >
                      <span className="text-zinc-500">{info.label}:</span>
                      <span className="font-medium text-zinc-900">{info.value}</span>
                    </span>
                  ))}
                </div>
              )}

              <p className="mt-2 text-[10.5px] text-zinc-400">
                {note.author} · {formatDateTime(note.createdAt)}
              </p>
            </article>
          );
        })}

        {sortedNotes.length === 0 && (
          <p className="py-6 text-center text-xs text-zinc-400">
            No notes attached to {lead.name} yet.
          </p>
        )}
      </div>
    </div>
  );
}
