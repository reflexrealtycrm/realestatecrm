"use client";

import { AssigneePicker } from "@/components/AssigneePicker";

import { useState } from "react";
import { LinkedProperties } from "@/components/properties/LinkedProperties";
import { LeadContactCard } from "@/components/contacts/LeadContactCard";
import { importedProject } from "@/lib/projects";
import {
  Activity,
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  ExternalLink,
  FileText,
  Layers,
  Mail,
  Maximize2,
  MessageCircle,
  Minimize2,
  MoreVertical,
  Paperclip,
  Pencil,
  Phone,
  Plus,
  Sparkles,
  StickyNote,
  Trash2,
  User,
  X,
} from "lucide-react";
import {
  BUDGET_RANGES,
  BUYING_TIMELINES,
  LEAD_RECORD_STATUSES,
  LEAD_SOURCES,
  LEAD_STAGES,
  PROJECTS,
  STAGE_META,
  type ActivityKind,
  type Lead,
  type LeadRecordStatus,
  type LeadStage,
} from "@/lib/data";
import { formatDateTime, formatINRShort, formatTimelineGroup, getInitials } from "@/lib/format";
import { useLeadsStore } from "../LeadsProvider";
import { LeadNotesTab } from "./LeadNotesTab";
import { LeadSiteVisitsTab } from "./LeadSiteVisitsTab";

export type DetailTab =
  | "Activities"
  | "Notes"
  | "Tasks"
  | "Visits"
  | "Files"
  | "AI Insights"
  | "Details";

type Props = {
  lead: Lead;
  onClose: () => void;
  onRequestStageMove: (lead: Lead, toStage: LeadStage) => void;
};

export function LeadDetailDrawer({ lead, onClose, onRequestStageMove }: Props) {
  const {
    updateLeadFields,
    addActivity,
    addTask,
    toggleTask,
    deleteTask,
    addFile,
    addExtraInfo,
    deleteExtraInfo,
    deleteLead,
    currentUser,
    owners,
    isManager,
  } = useLeadsStore();

  const [tab, setTab] = useState<DetailTab>("Details");
  const [expanded, setExpanded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activityMenuOpen, setActivityMenuOpen] = useState(false);

  // Quick activity modal/box
  const [quickActKind, setQuickActKind] = useState<ActivityKind | null>(null);
  const [quickActText, setQuickActText] = useState("");

  // Inline edit top fields
  const [editingField, setEditingField] = useState<string | null>(null);
  const [fieldDraft, setFieldDraft] = useState("");

  // Collapsible Details sections
  const [leadDetailsOpen, setLeadDetailsOpen] = useState(true);
  const [enquiryDetailsOpen, setEnquiryDetailsOpen] = useState(true);
  const [extraDetailsOpen, setExtraDetailsOpen] = useState(true);

  // Add Task form
  const [taskAssignees, setTaskAssignees] = useState<string | null>(null);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDue, setTaskDue] = useState("2026-12-04");
  const [taskPriority, setTaskPriority] = useState<"High" | "Medium" | "Low">("High");

  // Extra Info quick add inside Details tab
  const [detailExtraLabel, setDetailExtraLabel] = useState("");
  const [detailExtraVal, setDetailExtraVal] = useState("");

  const stageMeta = STAGE_META[lead.stage];
  const project = lead.projectsInterestedIn?.trim() || importedProject(lead) || "";
  const openTasks = lead.tasks.filter((t) => !t.completed).length;

  function startEdit(key: string, currentValue: string) {
    setEditingField(key);
    setFieldDraft(currentValue);
  }

  function saveInlineField(key: keyof Lead, label: string) {
    if (fieldDraft.trim() !== "") {
      updateLeadFields(
        lead.id,
        { [key]: fieldDraft.trim() } as Partial<Lead>,
        `${currentUser} updated ${label}`,
      );
    }
    setEditingField(null);
  }

  function logQuickAction(kind: ActivityKind, defaultTitle: string) {
    setQuickActKind(kind);
    setQuickActText(defaultTitle);
    setActivityMenuOpen(false);
  }

  function submitQuickActivity(e: React.FormEvent) {
    e.preventDefault();
    if (!quickActKind || !quickActText.trim()) return;
    const labelMap: Record<ActivityKind, string> = {
      call: "logged a call",
      whatsapp: "sent a WhatsApp message",
      email: "sent an email",
      site_visit: "logged a site visit update",
      note: "added a note",
      task: "updated a task",
      stage_change: "changed stage",
      owner_change: "changed owner",
      field_change: "updated a field",
    };
    addActivity(
      lead.id,
      quickActKind,
      `${currentUser} ${labelMap[quickActKind]}`,
      quickActText.trim(),
    );
    setQuickActKind(null);
    setQuickActText("");
    setTab("Activities");
  }

  // Group timeline activities by date/month matching Image 7
  const groupedActivities = lead.activities.reduce<Record<string, typeof lead.activities>>(
    (acc, act) => {
      const group = formatTimelineGroup(act.timestamp);
      (acc[group] ??= []).push(act);
      return acc;
    },
    {},
  );

  // Compute AI Insights summary dynamically from lead state + notes + extraInfo
  const intentScore = Math.min(
    96,
    Math.max(
      28,
      (lead.stage === "Booked"
        ? 95
        : lead.stage === "Negotiation"
          ? 88
          : lead.stage === "Site Visit Completed"
            ? 82
            : lead.stage === "Site Visit Scheduled"
              ? 76
              : lead.stage === "Qualified"
                ? 68
                : lead.stage === "Lost"
                  ? 15
                  : 48) +
        (lead.buyingTimeline === "Immediately" ? 8 : 0) +
        Math.min(8, lead.notes.length * 2 + lead.extraInfo.length * 2),
    ),
  );

  return (
    <aside
      aria-label={`Details for ${lead.name}`}
      className={`flex h-full flex-col rounded-lg border border-[#e5e7eb] bg-white shadow-sm transition-all ${
        expanded ? "w-full lg:w-[680px]" : "w-full lg:w-[460px] xl:w-[500px]"
      } shrink-0`}
    >
      {/* Top Header matching Image 1 & 7 */}
      <div className="border-b border-[#e5e7eb] px-4 py-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="truncate text-[16px] font-semibold text-zinc-900">
                {lead.name}
              </h2>
              <ExternalLink className="size-3.5 shrink-0 text-zinc-400" />
            </div>

            {/* Stage & Status Pills */}
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <div className="relative inline-flex items-center">
                <span
                  className={`pointer-events-none absolute left-2 size-2 rounded-full ${stageMeta.dotColor}`}
                />
                <select
                  aria-label="Lead Stage"
                  value={lead.stage}
                  onChange={(e) => {
                    const next = e.target.value as LeadStage;
                    if (next !== lead.stage) onRequestStageMove(lead, next);
                  }}
                  className={`appearance-none rounded-md py-1 pl-5 pr-6 text-[11.5px] font-semibold focus:outline-none focus:ring-2 focus:ring-[#6d28d9]/25 ${stageMeta.pillBg} ${stageMeta.pillText}`}
                >
                  {LEAD_STAGES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-1.5 size-3 opacity-70" />
              </div>

              <div className="relative inline-flex items-center">
                <select
                  aria-label="Record Status"
                  value={lead.recordStatus}
                  onChange={(e) =>
                    updateLeadFields(
                      lead.id,
                      { recordStatus: e.target.value as LeadRecordStatus },
                      `${currentUser} marked lead as ${e.target.value}`,
                    )
                  }
                  className={`appearance-none rounded-md border py-1 pl-2.5 pr-6 text-[11.5px] font-semibold focus:outline-none ${
                    lead.recordStatus === "Won"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : lead.recordStatus === "Lost"
                        ? "border-rose-200 bg-rose-50 text-rose-700"
                        : "border-[#fde68a] bg-[#fef3c7] text-[#b45309]"
                  }`}
                >
                  {LEAD_RECORD_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-1.5 size-3 opacity-70" />
              </div>
            </div>
          </div>

          <div className="relative flex items-center gap-1">
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              title={expanded ? "Restore panel width" : "Expand panel"}
              className="hidden rounded p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 lg:inline-flex"
            >
              {expanded ? (
                <Minimize2 className="size-3.5" />
              ) : (
                <Maximize2 className="size-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              title="More options"
              className="rounded p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
            >
              <MoreVertical className="size-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close lead details"
              className="rounded p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
            >
              <X className="size-4" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-8 z-20 w-44 rounded-lg border border-[#e5e7eb] bg-white py-1 shadow-lg">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setTab("Notes");
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs text-zinc-700 hover:bg-zinc-50"
                >
                  <StickyNote className="size-3.5 text-[#6d28d9]" />
                  Add Note / Extra Info
                </button>
                {/* Sales staff only ever see their own leads, so they may delete any lead shown. */}
                {(isManager || lead.owner === currentUser) && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      if (!window.confirm(`Delete the lead "${lead.name}"? It moves to the Recycle Bin, where a manager can restore it.`)) return;
                      deleteLead(lead.id);
                      onClose();
                    }}
                    className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="size-3.5" />
                    Delete Lead
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Summary Key Attributes matching Image 1 & 7 */}
        <dl className="mt-3.5 space-y-2 text-[12px]">
          <SummaryRow
            icon={Building2}
            label="Projects Interested In"
            value={project}
            editing={editingField === "projectsInterestedIn"}
            draft={fieldDraft}
            onStart={() => startEdit("projectsInterestedIn", project)}
            onDraftChange={setFieldDraft}
            onSave={() => saveInlineField("projectsInterestedIn", "Projects Interested In")}
            onCancel={() => setEditingField(null)}
          />
          <SummaryRow
            icon={Layers}
            label="Source"
            value={lead.source}
            editing={false}
            draft=""
            onStart={() => {}}
            onDraftChange={() => {}}
            onSave={() => {}}
            onCancel={() => {}}
          />
          <SummaryRow
            icon={Phone}
            label="Phone Number"
            value={lead.phone}
            editing={editingField === "phone"}
            draft={fieldDraft}
            onStart={() => startEdit("phone", lead.phone)}
            onDraftChange={setFieldDraft}
            onSave={() => saveInlineField("phone", "Phone Number")}
            onCancel={() => setEditingField(null)}
          />
          <SummaryRow
            icon={Mail}
            label="Email"
            value={lead.email}
            editing={editingField === "email"}
            draft={fieldDraft}
            onStart={() => startEdit("email", lead.email)}
            onDraftChange={setFieldDraft}
            onSave={() => saveInlineField("email", "Email")}
            onCancel={() => setEditingField(null)}
          />
          <SummaryRow
            icon={FileText}
            label="Properties"
            value={lead.properties || "Empty"}
            muted={!lead.properties || lead.properties === "Empty"}
            editing={editingField === "properties"}
            draft={fieldDraft}
            onStart={() => startEdit("properties", lead.properties)}
            onDraftChange={setFieldDraft}
            onSave={() => saveInlineField("properties", "Properties")}
            onCancel={() => setEditingField(null)}
          />
        </dl>

        <LeadContactCard lead={lead} />
        <LinkedProperties leadId={lead.id} />

        {/* Action Buttons Bar matching Image 1 & 7 */}
        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <div className="relative">
            <button
              type="button"
              onClick={() => setActivityMenuOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-md bg-red-600 px-3 py-1.5 text-[12px] font-medium text-white shadow-xs hover:bg-red-700"
            >
              <span>Add Activity</span>
              <ChevronDown className="size-3.5" />
            </button>

            {activityMenuOpen && (
              <div className="absolute left-0 top-9 z-20 w-48 rounded-lg border border-[#e5e7eb] bg-white py-1 shadow-lg">
                <button
                  type="button"
                  onClick={() => logQuickAction("call", "Outbound discovery call completed")}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs text-zinc-700 hover:bg-zinc-50"
                >
                  <Phone className="size-3.5 text-sky-600" />
                  Log Call
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActivityMenuOpen(false);
                    setTab("Visits");
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs text-zinc-700 hover:bg-zinc-50"
                >
                  <Building2 className="size-3.5 text-emerald-600" />
                  Log Site Visit
                </button>
                <button
                  type="button"
                  onClick={() =>
                    logQuickAction("whatsapp", "Shared project brochure & pricing on WhatsApp")
                  }
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs text-zinc-700 hover:bg-zinc-50"
                >
                  <MessageCircle className="size-3.5 text-green-600" />
                  Log WhatsApp
                </button>
                <button
                  type="button"
                  onClick={() => logQuickAction("email", "Sent floor plan & cost sheet email")}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs text-zinc-700 hover:bg-zinc-50"
                >
                  <Mail className="size-3.5 text-violet-600" />
                  Log Email
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => logQuickAction("email", "Sent floor plan & cost sheet email")}
            title="Log Email"
            className="grid size-8 place-items-center rounded-md border border-[#e5e7eb] bg-white text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
          >
            <Mail className="size-4" />
          </button>

          <button
            type="button"
            onClick={() =>
              logQuickAction("whatsapp", "Sent project brochure & site visit location on WhatsApp")
            }
            title="Log WhatsApp"
            className="grid size-8 place-items-center rounded-md border border-emerald-200 bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
          >
            <MessageCircle className="size-4" />
          </button>

          <button
            type="button"
            onClick={() => setTab("Tasks")}
            className="rounded-md border border-[#e5e7eb] bg-white px-3 py-1.5 text-[12px] font-medium text-zinc-700 hover:bg-zinc-50"
          >
            Add Task
          </button>
        </div>

        {/* Inline Quick Activity Log Composer */}
        {quickActKind && (
          <form
            onSubmit={submitQuickActivity}
            className="mt-3 rounded-lg border border-[#c4b5fd] bg-[#faf8ff] p-2.5"
          >
            <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold text-[#5b21b6]">
              <span>Log {quickActKind.replace("_", " ")}</span>
              <button
                type="button"
                onClick={() => setQuickActKind(null)}
                className="text-zinc-400 hover:text-zinc-700"
              >
                <X className="size-3.5" />
              </button>
            </div>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={quickActText}
                onChange={(e) => setQuickActText(e.target.value)}
                className="flex-1 rounded border border-[#e5e7eb] bg-white px-2.5 py-1 text-xs focus:border-[#6d28d9] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded bg-[#6d28d9] px-3 py-1 text-xs font-medium text-white"
              >
                Log
              </button>
            </div>
          </form>
        )}
      </div>

      {/* 6 Tabs matching Image 1 & 7 */}
      <div
        role="tablist"
        aria-label="Lead detail sections"
        className="erino-scroll flex items-center gap-1 overflow-x-auto border-b border-[#e5e7eb] bg-[#fafbfc] px-3 pt-1.5"
      >
        {(
          [
            { id: "Activities", icon: Activity },
            { id: "Notes", icon: StickyNote, count: lead.notes.length },
            { id: "Tasks", icon: CheckCircle2, count: openTasks, alert: openTasks > 0 },
            {
              id: "Visits",
              icon: Building2,
              count: (lead.siteVisits ?? []).filter((v) => v.status === "Scheduled").length,
            },
            { id: "Files", icon: Paperclip, count: lead.files.length },
            { id: "AI Insights", icon: Sparkles },
            { id: "Details", icon: FileText },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              role="tab"
              aria-selected={active}
              type="button"
              onClick={() => setTab(item.id)}
              className={`relative flex shrink-0 items-center gap-1.5 border-b-2 px-2.5 py-2 text-[11.5px] font-medium transition-colors ${
                active
                  ? "border-[#6d28d9] bg-white text-[#5b21b6]"
                  : "border-transparent text-zinc-600 hover:text-zinc-900"
              }`}
            >
              <Icon className="size-3.5" />
              <span>{item.id}</span>
              {"count" in item && item.count !== undefined && item.count > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold leading-none ${
                    "alert" in item && item.alert
                      ? "bg-[#ef4444] text-white"
                      : "bg-zinc-200 text-zinc-700"
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Content Area */}
      <div className="erino-scroll flex-1 overflow-y-auto p-4">
        {tab === "Activities" && (
          <div className="space-y-4">
            <h3 className="text-[13px] font-semibold text-zinc-900">Timeline</h3>
            {Object.entries(groupedActivities).map(([group, acts]) => (
              <div key={group} className="space-y-2.5">
                <p className="text-[11px] font-semibold text-zinc-500">{group}</p>
                <div className="space-y-3 border-l-2 border-zinc-200 pl-3.5">
                  {acts.map((act) => (
                    <div key={act.id} className="relative text-[12px]">
                      <span className="absolute -left-[19px] top-1.5 size-2 rounded-full border-2 border-white bg-[#6d28d9]" />
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="grid size-5 shrink-0 place-items-center rounded-full bg-zinc-900 text-[9px] font-semibold text-white">
                            {getInitials(act.actor)}
                          </span>
                          <span className="font-medium text-zinc-900">{act.title}</span>
                        </div>
                        <span className="shrink-0 text-[10.5px] text-zinc-400">
                          {formatDateTime(act.timestamp)}
                        </span>
                      </div>

                      {act.fromValue && act.toValue && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 rounded-md border border-[#e5e7eb] bg-[#f8f9fb] px-2.5 py-1.5 text-[11.5px]">
                          <span className="font-medium text-zinc-700">{act.fromValue}</span>
                          <span className="text-[10px] text-zinc-400">to</span>
                          <ArrowRight className="size-3 text-[#6d28d9]" />
                          <span className="font-semibold text-zinc-900">{act.toValue}</span>
                        </div>
                      )}

                      {act.description && (
                        <p className="mt-1 text-[11.5px] leading-relaxed text-zinc-600">
                          {act.description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
            {lead.activities.length === 0 && (
              <p className="py-8 text-center text-xs text-zinc-400">
                No timeline activities recorded yet.
              </p>
            )}
          </div>
        )}

        {tab === "Notes" && <LeadNotesTab lead={lead} />}

        {tab === "Visits" && <LeadSiteVisitsTab key={lead.id} lead={lead} />}

        {tab === "Tasks" && (
          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!taskTitle.trim() || !(taskAssignees ?? lead.owner)) return;
                addTask(lead.id, {
                  title: taskTitle.trim(),
                  dueDate: taskDue,
                  priority: taskPriority,
                  assignee: taskAssignees ?? lead.owner,
                });
                setTaskTitle("");
                setTaskAssignees(null);
              }}
              className="space-y-2 rounded-lg border border-[#e5e7eb] bg-[#f8f9fb] p-3"
            >
              <p className="text-[12px] font-semibold text-zinc-800">
                Create Follow-up Task
              </p>
              <input
                type="text"
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="e.g. Call client to confirm weekend site visit..."
                className="w-full rounded-md border border-[#e5e7eb] bg-white px-2.5 py-1.5 text-[12px] focus:border-[#6d28d9] focus:outline-none"
              />
              <AssigneePicker value={taskAssignees ?? lead.owner} options={owners} onChange={setTaskAssignees} />
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="date"
                  value={taskDue}
                  onChange={(e) => setTaskDue(e.target.value)}
                  className="rounded-md border border-[#e5e7eb] bg-white px-2 py-1 text-[11.5px]"
                />
                <select
                  value={taskPriority}
                  onChange={(e) =>
                    setTaskPriority(e.target.value as "High" | "Medium" | "Low")
                  }
                  className="rounded-md border border-[#e5e7eb] bg-white px-2 py-1 text-[11.5px]"
                >
                  <option value="High">High Priority</option>
                  <option value="Medium">Medium Priority</option>
                  <option value="Low">Low Priority</option>
                </select>
                <button
                  type="submit"
                  disabled={!(taskAssignees ?? lead.owner)}
                  className="ml-auto rounded-md bg-red-600 px-3 py-1 text-[11.5px] font-medium text-white hover:bg-red-700 disabled:opacity-50"
                >
                  Add Task
                </button>
              </div>
            </form>

            <ul className="space-y-2">
              {lead.tasks.map((task) => (
                <li
                  key={task.id}
                  className="flex items-start justify-between gap-2 rounded-lg border border-[#e5e7eb] bg-white p-2.5 text-[12px]"
                >
                  <button
                    type="button"
                    onClick={() => toggleTask(lead.id, task.id)}
                    className="flex flex-1 items-start gap-2 text-left"
                  >
                    {task.completed ? (
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                    ) : (
                      <Circle className="mt-0.5 size-4 shrink-0 text-zinc-400" />
                    )}
                    <div>
                      <p
                        className={`font-medium ${
                          task.completed
                            ? "text-zinc-400 line-through"
                            : "text-zinc-900"
                        }`}
                      >
                        {task.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-zinc-500">
                        Due {task.dueDate} · {task.assignee} ·{" "}
                        <span
                          className={
                            task.priority === "High"
                              ? "font-medium text-rose-600"
                              : "text-zinc-500"
                          }
                        >
                          {task.priority}
                        </span>
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteTask(lead.id, task.id)}
                    aria-label="Delete task"
                    className="rounded p-1 text-zinc-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </li>
              ))}
              {lead.tasks.length === 0 && (
                <li className="py-6 text-center text-xs text-zinc-400">
                  No tasks assigned for {lead.name}.
                </li>
              )}
            </ul>
          </div>
        )}

        {tab === "Files" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[12.5px] font-semibold text-zinc-900">
                Attached Documents ({lead.files.length})
              </h3>
              <label className="cursor-pointer rounded-md bg-red-600 px-2.5 py-1 text-[11.5px] font-medium text-white hover:bg-red-700">
                + Attach File
                <input
                  type="file"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const kb = Math.max(1, Math.round(f.size / 1024));
                    const size = kb > 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`;
                    const ext = f.name.split(".").pop()?.toUpperCase() || "FILE";
                    addFile(lead.id, f.name, size, ext);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>

            <ul className="space-y-2">
              {lead.files.map((file) => (
                <li
                  key={file.id}
                  className="flex items-center justify-between rounded-lg border border-[#e5e7eb] bg-[#f8f9fb] px-3 py-2 text-[12px]"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="rounded bg-[#ede9fe] px-1.5 py-1 text-[10px] font-bold text-[#5b21b6]">
                      {file.type}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-medium text-zinc-900">{file.name}</p>
                      <p className="text-[10.5px] text-zinc-500">
                        {file.size} · Uploaded by {file.uploadedBy} on {file.uploadedAt}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
              {lead.files.length === 0 && (
                <li className="rounded-lg border border-dashed border-zinc-200 py-8 text-center text-xs text-zinc-400">
                  No brochures, floor plans, or KYC documents attached yet.
                </li>
              )}
            </ul>
          </div>
        )}

        {tab === "AI Insights" && (
          <div className="space-y-3">
            <div className="rounded-lg border border-[#ddd6fe] bg-gradient-to-br from-[#faf8ff] to-white p-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#5b21b6]">
                  <Sparkles className="size-4" />
                  AI Deal Intelligence
                </div>
                <span className="rounded-full bg-[#6d28d9] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                  {intentScore}% Intent
                </span>
              </div>
              <p className="mt-2 text-[12px] leading-relaxed text-zinc-700">
                <strong>{lead.name}</strong> is currently in{" "}
                <strong>{lead.stage}</strong>
                {lead.statusReason && <> ({lead.statusReason})</>}
                {lead.projectsInterestedIn && <> for <strong>{lead.projectsInterestedIn}</strong></>}
                {[lead.requirementType, lead.budgetRange].some(Boolean) && <> ({[lead.requirementType, lead.budgetRange].filter(Boolean).join(", ")})</>}
                {lead.buyingTimeline && <> with a <strong>{lead.buyingTimeline.toLowerCase()}</strong> buying timeline</>}.
              </p>
              {lead.notes[0] && (
                <div className="mt-2.5 rounded-md border border-[#e5e7eb] bg-white p-2.5 text-[11.5px] text-zinc-600">
                  <span className="font-semibold text-zinc-800">Latest Context: </span>
                  {lead.notes[0].content}
                </div>
              )}
              {lead.extraInfo.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {lead.extraInfo.map((ex) => (
                    <span
                      key={ex.id}
                      className="rounded bg-white px-2 py-0.5 text-[11px] text-zinc-700 ring-1 ring-[#ddd6fe]"
                    >
                      {ex.label}: <strong>{ex.value}</strong>
                    </span>
                  ))}
                </div>
              )}
              <div className="mt-3 flex items-center justify-between border-t border-[#ede9fe] pt-2.5">
                <span className="text-[11px] text-zinc-500">
                  Suggested next step: Confirm unit availability & follow-up
                </span>
                <button
                  type="button"
                  onClick={() => setTab("Notes")}
                  className="rounded-md bg-[#ede9fe] px-2.5 py-1 text-[11px] font-medium text-[#5b21b6] hover:bg-[#ddd6fe]"
                >
                  Open Notes
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === "Details" && (
          <div className="space-y-3">
            {/* Lead Details Section */}
            <div className="rounded-lg border border-[#e5e7eb]">
              <button
                type="button"
                onClick={() => setLeadDetailsOpen((v) => !v)}
                className="flex w-full items-center justify-between bg-[#f8f9fb] px-3 py-2 text-[12px] font-semibold text-zinc-900"
              >
                <span className="flex items-center gap-1.5">
                  <User className="size-3.5 text-zinc-500" />
                  Lead Details
                </span>
                {leadDetailsOpen ? (
                  <ChevronUp className="size-3.5 text-zinc-500" />
                ) : (
                  <ChevronDown className="size-3.5 text-zinc-500" />
                )}
              </button>
              {leadDetailsOpen && (
                <div className="divide-y divide-[#eef0f3] px-3 text-[12px]">
                  <SelectDetailRow
                    label="Owner"
                    value={lead.owner}
                    disabled={!isManager}
                    options={owners}
                    onChange={(val) =>
                      updateLeadFields(lead.id, { owner: val })
                    }
                  />
                  <TextDetailRow label="City" value={lead.city} />
                  <TextDetailRow
                    label="Created At"
                    value={formatDateTime(lead.createdAt)}
                  />
                  <TextDetailRow
                    label="Last Updated"
                    value={formatDateTime(lead.updatedAt)}
                  />
                  <div className="flex items-center justify-between gap-3 py-2">
                    <span className="w-40 shrink-0 text-zinc-500">Next Follow Up</span>
                    <input
                      type="date"
                      value={lead.nextFollowUp}
                      onChange={(e) =>
                        updateLeadFields(
                          lead.id,
                          { nextFollowUp: e.target.value },
                          `${currentUser} updated Next Follow Up`,
                        )
                      }
                      className="rounded border border-[#e5e7eb] px-2 py-0.5 text-[11.5px] text-zinc-800"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Enquiry Details Section matching Image 1 */}
            <div className="rounded-lg border border-[#e5e7eb]">
              <button
                type="button"
                onClick={() => setEnquiryDetailsOpen((v) => !v)}
                className="flex w-full items-center justify-between bg-[#f8f9fb] px-3 py-2 text-[12px] font-semibold text-zinc-900"
              >
                <span className="flex items-center gap-1.5">
                  <FileText className="size-3.5 text-zinc-500" />
                  Enquiry Details
                </span>
                {enquiryDetailsOpen ? (
                  <ChevronUp className="size-3.5 text-zinc-500" />
                ) : (
                  <ChevronDown className="size-3.5 text-zinc-500" />
                )}
              </button>
              {enquiryDetailsOpen && (
                <div className="divide-y divide-[#eef0f3] px-3 text-[12px]">
                  <SelectDetailRow
                    label="Projects Interested In"
                    value={lead.projectsInterestedIn}
                    options={PROJECTS}
                    onChange={(val) =>
                      updateLeadFields(
                        lead.id,
                        { projectsInterestedIn: val },
                        `${currentUser} updated Project Interested In`,
                      )
                    }
                  />
                  <SelectDetailRow
                    label="Budget Range"
                    value={lead.budgetRange}
                    options={BUDGET_RANGES}
                    onChange={(val) =>
                      updateLeadFields(
                        lead.id,
                        { budgetRange: val as Lead["budgetRange"] },
                        `${currentUser} updated Budget Range`,
                      )
                    }
                  />
                  {lead.budgetAmount > 0 && !lead.budgetRange && (
                    <TextDetailRow label="Budget Amount" value={formatINRShort(lead.budgetAmount)} />
                  )}
                  <SelectDetailRow
                    label="Buying Timeline"
                    value={lead.buyingTimeline}
                    options={BUYING_TIMELINES}
                    onChange={(val) =>
                      updateLeadFields(
                        lead.id,
                        { buyingTimeline: val as Lead["buyingTimeline"] },
                        `${currentUser} updated Buying Timeline`,
                      )
                    }
                  />
                  <TextDetailRow label="Authority" value={lead.authority} />
                  <TextDetailRow label="Requirement Type" value={lead.requirementType} />
                  <TextDetailRow label="Channel Partner" value={lead.channelPartner} />
                  <SelectDetailRow
                    label="Purpose"
                    value={lead.purpose}
                    options={["End-use", "Investment"]}
                    onChange={(val) =>
                      updateLeadFields(
                        lead.id,
                        { purpose: val as Lead["purpose"] },
                        `${currentUser} updated Purpose`,
                      )
                    }
                  />
                  <SelectDetailRow
                    label="Source"
                    value={lead.source}
                    options={LEAD_SOURCES}
                    onChange={(val) =>
                      updateLeadFields(
                        lead.id,
                        { source: val as Lead["source"] },
                        `${currentUser} updated Source`,
                      )
                    }
                  />
                  <TextDetailRow
                    label="Site Visit Scheduled On"
                    value={lead.siteVisitScheduledOn}
                  />
                </div>
              )}
            </div>

            {/* Extra Info Section */}
            <div className="rounded-lg border border-[#e5e7eb]">
              <button
                type="button"
                onClick={() => setExtraDetailsOpen((v) => !v)}
                className="flex w-full items-center justify-between bg-[#f8f9fb] px-3 py-2 text-[12px] font-semibold text-zinc-900"
              >
                <span className="flex items-center gap-1.5">
                  <Plus className="size-3.5 text-[#6d28d9]" />
                  Extra Info ({lead.extraInfo.length})
                </span>
                {extraDetailsOpen ? (
                  <ChevronUp className="size-3.5 text-zinc-500" />
                ) : (
                  <ChevronDown className="size-3.5 text-zinc-500" />
                )}
              </button>
              {extraDetailsOpen && (
                <div className="space-y-2 p-3 text-[12px]">
                  {lead.extraInfo.map((ex) => (
                    <div
                      key={ex.id}
                      className="flex items-center justify-between rounded bg-[#f8f9fb] px-2.5 py-1.5"
                    >
                      <div>
                        <span className="text-zinc-500">{ex.label}: </span>
                        <span className="font-medium text-zinc-900">{ex.value}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteExtraInfo(lead.id, ex.id)}
                        className="text-zinc-400 hover:text-rose-600"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </div>
                  ))}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!detailExtraLabel.trim() || !detailExtraVal.trim()) return;
                      addExtraInfo(lead.id, detailExtraLabel, detailExtraVal);
                      setDetailExtraLabel("");
                      setDetailExtraVal("");
                    }}
                    className="flex items-center gap-1.5 pt-1"
                  >
                    <input
                      type="text"
                      value={detailExtraLabel}
                      onChange={(e) => setDetailExtraLabel(e.target.value)}
                      placeholder="Label"
                      className="w-2/5 rounded border border-[#e5e7eb] px-2 py-1 text-[11.5px]"
                    />
                    <input
                      type="text"
                      value={detailExtraVal}
                      onChange={(e) => setDetailExtraVal(e.target.value)}
                      placeholder="Value"
                      className="flex-1 rounded border border-[#e5e7eb] px-2 py-1 text-[11.5px]"
                    />
                    <button
                      type="submit"
                      className="rounded bg-[#6d28d9] px-2.5 py-1 text-[11px] font-medium text-white"
                    >
                      Add
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}

function SummaryRow({
  icon: Icon,
  label,
  value,
  muted,
  editing,
  draft,
  onStart,
  onDraftChange,
  onSave,
  onCancel,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  muted?: boolean;
  editing: boolean;
  draft: string;
  onStart: () => void;
  onDraftChange: (v: string) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="group flex items-center gap-3">
      <dt className="flex w-40 shrink-0 items-center gap-1.5 text-zinc-500">
        <Icon className="size-3.5 text-zinc-400" />
        <span className="truncate">{label}</span>
      </dt>
      <dd className="flex min-w-0 flex-1 items-center gap-1.5">
        {editing ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSave();
            }}
            className="flex flex-1 items-center gap-1"
          >
            <input
              type="text"
              value={draft}
              onChange={(e) => onDraftChange(e.target.value)}
              autoFocus
              className="w-full rounded border border-[#6d28d9] px-2 py-0.5 text-[12px] focus:outline-none"
            />
            <button
              type="submit"
              className="rounded bg-[#6d28d9] px-2 py-0.5 text-[11px] text-white"
            >
              Save
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="rounded px-1.5 py-0.5 text-[11px] text-zinc-500 hover:bg-zinc-100"
            >
              Cancel
            </button>
          </form>
        ) : (
          <>
            <span
              className={`truncate font-medium ${
                muted || !value.trim() ? "text-zinc-500" : "text-zinc-900"
              }`}
            >
              {value.trim() || "Not recorded"}
            </span>
            {label !== "Source" && (
              <button
                type="button"
                onClick={onStart}
                aria-label={`Edit ${label}`}
                className="rounded p-0.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-700"
              >
                <Pencil className="size-3" />
              </button>
            )}
          </>
        )}
      </dd>
    </div>
  );
}

function TextDetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <span className="w-40 shrink-0 text-zinc-500">{label}</span>
      <span className="flex-1 truncate text-right font-medium text-zinc-900">
        {value}
      </span>
    </div>
  );
}

function SelectDetailRow({
  label,
  value,
  options,
  onChange,
  disabled = false,
}: {
  label: string;
  value: string;
  options: readonly string[];
  onChange: (val: string) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <span className="w-40 shrink-0 text-zinc-500">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        title={disabled ? "Only a manager can reassign leads" : undefined}
        className="max-w-[220px] truncate rounded border border-transparent bg-transparent px-1.5 py-0.5 text-right font-medium text-zinc-900 hover:border-[#e5e7eb] focus:border-[#6d28d9] focus:bg-white focus:outline-none disabled:cursor-not-allowed disabled:hover:border-transparent"
      >
        {!options.includes(value) && <option value={value}>{value || "Not set"}</option>}
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    </div>
  );
}
