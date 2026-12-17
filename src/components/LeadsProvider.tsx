"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";
import {
  AUTO_ASSIGN,
  initialIntegrations,
  initialLeads,
  OWNERS,
  type ActivityKind,
  type IntegrationItem,
  type Lead,
  type LeadActivity,
  type LeadExtraInfo,
  type LeadNote,
  type LeadRecordStatus,
  type LeadStage,
  type LeadTask,
  type NoteCategory,
  type SiteVisit,
  type SiteVisitStatus,
} from "@/lib/data";
import { importedProject } from "@/lib/projects";

import {
  getCrmRecords,
  getSalesStaffNames,
  getStaffName,
  getStaffNames,
  getStaffRole,
  subscribeCrm,
  updateCrmRecords,
  type StaffRole,
} from "./crm-storage";

const LEADS_STORAGE_KEY = "propdesk_erino_leads_v1";
const INTEGRATIONS_STORAGE_KEY = "propdesk_erino_integrations_v1";
function currentUser() {
  return getStaffName() || "Akansha Verma";
}

function nowIso(): string {
  return new Date().toISOString();
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/** Today's date as yyyy-mm-dd in the user's own timezone. */
function localDateString(date = new Date()): string {
  const offsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 10);
}

function computeFollowUpMeta(
  nextFollowUp: string,
  recordStatus: LeadRecordStatus,
  todayStr = localDateString(),
): {
  followUpState: Lead["followUpState"];
  followUpLabel: string;
} {
  if (recordStatus === "Won") return { followUpState: "None", followUpLabel: "Completed" };
  if (recordStatus === "Lost") return { followUpState: "None", followUpLabel: "Lost" };
  if (!nextFollowUp) return { followUpState: "None", followUpLabel: "No follow-up" };

  if (nextFollowUp === todayStr) {
    return { followUpState: "Today", followUpLabel: "Today" };
  }
  const diffMs = new Date(nextFollowUp).getTime() - new Date(todayStr).getTime();
  const diffDays = Math.round(diffMs / 86_400_000);
  if (diffDays < 0) {
    const abs = Math.abs(diffDays);
    return {
      followUpState: "Overdue",
      followUpLabel: abs === 1 ? "Overdue - 1 day" : `Overdue - ${abs} days`,
    };
  }
  if (diffDays === 1) return { followUpState: "Upcoming", followUpLabel: "Tomorrow" };
  return { followUpState: "Upcoming", followUpLabel: `In ${diffDays} days` };
}

/**
 * Follow-up status is saved when a lead changes, so it goes stale as days pass.
 * Recompute it from the follow-up date every time leads are shown.
 */
function withLiveFollowUps(list: Lead[], todayStr: string): Lead[] {
  return list.map((lead) => {
    const meta = computeFollowUpMeta(lead.nextFollowUp, lead.recordStatus, todayStr);
    return meta.followUpState === lead.followUpState && meta.followUpLabel === lead.followUpLabel
      ? lead
      : { ...lead, ...meta };
  });
}

/** The salesperson with the fewest open leads; ties go to the first name alphabetically. */
function pickLeastBusyOwner(list: Lead[], candidates: string[]): string | null {
  if (candidates.length === 0) return null;
  const openCounts = new Map(candidates.map((name) => [name, 0]));
  for (const lead of list) {
    const count = openCounts.get(lead.owner);
    if (count !== undefined && lead.recordStatus === "Open") openCounts.set(lead.owner, count + 1);
  }
  return [...candidates].sort((a, b) =>
    (openCounts.get(a) ?? 0) - (openCounts.get(b) ?? 0) || a.localeCompare(b),
  )[0];
}

export type ScheduleSiteVisitInput = {
  leadId: string;
  date: string;
  time: string;
  project: string;
  assignee: string;
  notes?: string;
};

export type SiteVisitOutcome = Exclude<SiteVisitStatus, "Scheduled">;

export type MoveStageInput = {
  leadId: string;
  toStage: LeadStage;
  reason: string;
  extraInfo?: { label: string; value: string }[];
  nextFollowUp?: string;
  targetIndex?: number;
};

export type AddNoteInput = {
  leadId: string;
  content: string;
  category?: NoteCategory;
  pinned?: boolean;
  extraInfo?: { label: string; value: string }[];
};

export type NewLeadInput = {
  name: string;
  phone: string;
  email: string;
  city: string;
  source: Lead["source"];
  stage: LeadStage;
  owner: string;
  projectsInterestedIn: string;
  budgetRange: Lead["budgetRange"];
  buyingTimeline: Lead["buyingTimeline"];
  requirementType: string;
  purpose: Lead["purpose"];
  nextFollowUp?: string;
  initialNote?: string;
  extraInfo?: { label: string; value: string }[];
};

type LeadsContextValue = {
  leads: Lead[];
  integrations: IntegrationItem[];
  currentUser: string;
  owners: string[];
  isDemo: boolean;
  /** UI hint only; the server enforces what each role may see and save. */
  role: StaffRole;
  isManager: boolean;
  openTasksCount: number;
  overdueLeadsCount: number;
  /** Open leads with a follow-up due today or earlier, most overdue first. */
  dueFollowUps: Lead[];
  scheduleSiteVisit: (input: ScheduleSiteVisitInput) => void;
  recordSiteVisitOutcome: (
    leadId: string,
    visitId: string,
    outcome: SiteVisitOutcome,
    feedback: string,
  ) => void;
  moveLeadStage: (input: MoveStageInput) => void;
  reorderLead: (leadId: string, stage: LeadStage, targetIndex: number) => void;
  bulkMoveLeadStage: (leadIds: string[], toStage: LeadStage, reason: string) => void;
  bulkUpdateOwner: (leadIds: string[], owner: string) => void;
  addNote: (input: AddNoteInput) => void;
  togglePinNote: (leadId: string, noteId: string) => void;
  updateNoteContent: (leadId: string, noteId: string, content: string) => void;
  deleteNote: (leadId: string, noteId: string) => void;
  addExtraInfo: (leadId: string, label: string, value: string) => void;
  updateExtraInfo: (leadId: string, infoId: string, label: string, value: string) => void;
  deleteExtraInfo: (leadId: string, infoId: string) => void;
  updateLeadFields: (
    leadId: string,
    updates: Partial<Lead>,
    activityLabel?: string,
  ) => void;
  addActivity: (leadId: string, kind: ActivityKind, title: string, description?: string) => void;
  addTask: (
    leadId: string,
    task: Omit<LeadTask, "id" | "completed">,
  ) => void;
  toggleTask: (leadId: string, taskId: string) => void;
  deleteTask: (leadId: string, taskId: string) => void;
  addFile: (leadId: string, name: string, size: string, type: string) => void;
  addLead: (input: NewLeadInput) => Lead;
  deleteLead: (leadId: string) => void;
  toggleIntegration: (id: string) => void;
  resetDemoData: () => void;
};

const LeadsContext = createContext<LeadsContextValue | null>(null);

let cachedLeads: Lead[] | null = null;
let cachedIntegrations: IntegrationItem[] | null = null;
const storeListeners = new Set<() => void>();

function subscribeStore(listener: () => void) {
  storeListeners.add(listener);
  const unsubscribeCrm = subscribeCrm(listener);
  return () => {
    storeListeners.delete(listener);
    unsubscribeCrm();
  };
}

function emitStoreChange() {
  for (const listener of storeListeners) listener();
}

function getLeadsSnapshot(): Lead[] {
  const shared = getCrmRecords<Lead>("leads");
  if (shared) return shared;
  if (cachedLeads !== null) return cachedLeads;
  try {
    const raw = localStorage.getItem(LEADS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        cachedLeads = parsed;
        return cachedLeads;
      }
    }
  } catch {
    // Ignore malformed storage
  }
  cachedLeads = initialLeads;
  return cachedLeads;
}

function getServerLeadsSnapshot(): Lead[] {
  return initialLeads;
}

function getIntegrationsSnapshot(): IntegrationItem[] {
  const shared = getCrmRecords<IntegrationItem>("integrations");
  if (shared) return shared.length ? shared : initialIntegrations;
  if (cachedIntegrations !== null) return cachedIntegrations;
  try {
    const raw = localStorage.getItem(INTEGRATIONS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        cachedIntegrations = parsed;
        return cachedIntegrations;
      }
    }
  } catch {
    // Ignore malformed storage
  }
  cachedIntegrations = initialIntegrations;
  return cachedIntegrations;
}

function getServerIntegrationsSnapshot(): IntegrationItem[] {
  return initialIntegrations;
}

function updateLeadsStore(updater: (prev: Lead[]) => Lead[], movedLeadId?: string) {
  if (updateCrmRecords("leads", updater, movedLeadId)) return;
  const next = updater(getLeadsSnapshot());
  cachedLeads = next;
  try {
    localStorage.setItem(LEADS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors
  }
  emitStoreChange();
}

function updateIntegrationsStore(
  updater: (prev: IntegrationItem[]) => IntegrationItem[],
) {
  if (updateCrmRecords<IntegrationItem>("integrations", (items) => updater(items.length ? items : initialIntegrations))) return;
  const next = updater(getIntegrationsSnapshot());
  cachedIntegrations = next;
  try {
    localStorage.setItem(INTEGRATIONS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors
  }
  emitStoreChange();
}

const setLeads = updateLeadsStore;
const setIntegrations = updateIntegrationsStore;

function placeLeadAtStageIndex(
  list: Lead[],
  movedLead: Lead,
  stage: LeadStage,
  targetIndex?: number,
): Lead[] {
  const without = list.filter((l) => l.id !== movedLead.id);
  if (targetIndex === undefined) {
    return [movedLead, ...without];
  }
  const stageIndices: number[] = [];
  without.forEach((l, idx) => {
    if (l.stage === stage) stageIndices.push(idx);
  });
  if (stageIndices.length === 0) {
    return [...without, movedLead];
  }
  const clamped = Math.max(0, Math.min(targetIndex, stageIndices.length));
  const insertAt =
    clamped < stageIndices.length
      ? stageIndices[clamped]
      : stageIndices[stageIndices.length - 1] + 1;
  return [...without.slice(0, insertAt), movedLead, ...without.slice(insertAt)];
}

export function LeadsProvider({ children }: { children: React.ReactNode }) {
  const storedLeads = useSyncExternalStore(
    subscribeStore,
    getLeadsSnapshot,
    getServerLeadsSnapshot,
  );
  const todayStr = localDateString();
  const leads = useMemo(() => withLiveFollowUps(storedLeads, todayStr), [storedLeads, todayStr]);
  const integrations = useSyncExternalStore(
    subscribeStore,
    getIntegrationsSnapshot,
    getServerIntegrationsSnapshot,
  );

  const moveLeadStage = useCallback(
    ({
      leadId,
      toStage,
      reason,
      extraInfo,
      nextFollowUp,
      targetIndex,
    }: MoveStageInput) => {
      const ts = nowIso();
      setLeads((prev) => {
        const existing = prev.find((l) => l.id === leadId);
        if (!existing) return prev;
        const fromStage = existing.stage;
        const cleanReason = reason.trim();
        const cleanedExtra = (extraInfo ?? []).filter(
          (e) => e.label.trim() && e.value.trim(),
        );

        let nextStatus: LeadRecordStatus = existing.recordStatus;
        if (toStage === "Booked") nextStatus = "Won";
        else if (toStage === "Lost") nextStatus = "Lost";
        else if (existing.recordStatus !== "Open") nextStatus = "Open";

        const resolvedFollowUp =
          nextFollowUp !== undefined ? nextFollowUp : existing.nextFollowUp;
        const followMeta =
          nextFollowUp !== undefined || nextStatus !== existing.recordStatus
            ? computeFollowUpMeta(resolvedFollowUp, nextStatus)
            : {
                followUpState: existing.followUpState,
                followUpLabel: existing.followUpLabel,
              };

        const newNotes: LeadNote[] = [...existing.notes];
        if (cleanReason || cleanedExtra.length > 0) {
          newNotes.unshift({
            id: makeId("note"),
            author: currentUser(),
            createdAt: ts,
            category: "Stage Move Reason",
            content:
              cleanReason ||
              `Moved stage from ${fromStage} to ${toStage} with attached extra info.`,
            stageTransition: { from: fromStage, to: toStage },
            extraInfo: cleanedExtra.length > 0 ? cleanedExtra : undefined,
          });
        }

        const newExtraInfo: LeadExtraInfo[] = [...existing.extraInfo];
        for (const item of cleanedExtra) {
          const existingIdx = newExtraInfo.findIndex(
            (x) => x.label.toLowerCase() === item.label.trim().toLowerCase(),
          );
          const entry: LeadExtraInfo = {
            id: existingIdx >= 0 ? newExtraInfo[existingIdx].id : makeId("ex"),
            label: item.label.trim(),
            value: item.value.trim(),
            addedBy: currentUser(),
            addedAt: ts,
          };
          if (existingIdx >= 0) newExtraInfo[existingIdx] = entry;
          else newExtraInfo.push(entry);
        }

        const newActivity: LeadActivity = {
          id: makeId("act"),
          kind: "stage_change",
          actor: currentUser(),
          title: `${currentUser()} changed Stage`,
          fromValue: fromStage,
          toValue: toStage,
          description: cleanReason
            ? `Reason: ${cleanReason}`
            : "Moved via Kanban drag & drop",
          timestamp: ts,
        };

        const updatedLead: Lead = {
          ...existing,
          stage: toStage,
          recordStatus: nextStatus,
          nextFollowUp: resolvedFollowUp,
          followUpState: followMeta.followUpState,
          followUpLabel: followMeta.followUpLabel,
          updatedAt: ts,
          notes: newNotes,
          extraInfo: newExtraInfo,
          activities: [newActivity, ...existing.activities],
        };

        return placeLeadAtStageIndex(prev, updatedLead, toStage, targetIndex);
      }, leadId);
    },
    [],
  );

  const reorderLead = useCallback(
    (leadId: string, stage: LeadStage, targetIndex: number) => {
      setLeads((prev) => {
        const target = prev.find((l) => l.id === leadId);
        if (!target) return prev;
        return placeLeadAtStageIndex(prev, target, stage, targetIndex);
      }, leadId);
    },
    [],
  );

  const bulkMoveLeadStage = useCallback(
    (leadIds: string[], toStage: LeadStage, reason: string) => {
      const idSet = new Set(leadIds);
      const ts = nowIso();
      setLeads((prev) =>
        prev.map((lead) => {
          if (!idSet.has(lead.id) || lead.stage === toStage) return lead;
          const fromStage = lead.stage;
          const cleanReason = reason.trim() || `Bulk moved to ${toStage}`;
          const nextStatus: LeadRecordStatus =
            toStage === "Booked" ? "Won" : toStage === "Lost" ? "Lost" : "Open";
          return {
            ...lead,
            stage: toStage,
            recordStatus: nextStatus,
            updatedAt: ts,
            notes: [
              {
                id: makeId("note"),
                author: currentUser(),
                createdAt: ts,
                category: "Stage Move Reason",
                content: cleanReason,
                stageTransition: { from: fromStage, to: toStage },
              },
              ...lead.notes,
            ],
            activities: [
              {
                id: makeId("act"),
                kind: "stage_change",
                actor: currentUser(),
                title: `${currentUser()} changed Stage (bulk)`,
                fromValue: fromStage,
                toValue: toStage,
                description: `Reason: ${cleanReason}`,
                timestamp: ts,
              },
              ...lead.activities,
            ],
          };
        }),
      );
    },
    [],
  );

  const bulkUpdateOwner = useCallback((leadIds: string[], owner: string) => {
    const idSet = new Set(leadIds);
    const ts = nowIso();
    setLeads((prev) =>
      prev.map((lead) => {
        if (!idSet.has(lead.id) || lead.owner === owner) return lead;
        return {
          ...lead,
          owner,
          projectsInterestedIn: lead.projectsInterestedIn?.trim()
            ? lead.projectsInterestedIn
            : importedProject(lead) ?? lead.projectsInterestedIn,
          updatedAt: ts,
          activities: [
            {
              id: makeId("act"),
              kind: "owner_change",
              actor: currentUser(),
              title: `${currentUser()} changed Owner`,
              fromValue: lead.owner,
              toValue: owner,
              timestamp: ts,
            },
            ...lead.activities,
          ],
        };
      }),
    );
  }, []);

  const addNote = useCallback(
    ({ leadId, content, category = "General", pinned = false, extraInfo }: AddNoteInput) => {
      const clean = content.trim();
      const cleanedExtra = (extraInfo ?? []).filter(
        (e) => e.label.trim() && e.value.trim(),
      );
      if (!clean && cleanedExtra.length === 0) return;

      const ts = nowIso();
      setLeads((prev) =>
        prev.map((lead) => {
          if (lead.id !== leadId) return lead;
          const note: LeadNote = {
            id: makeId("note"),
            author: currentUser(),
            createdAt: ts,
            category,
            pinned,
            content: clean || "Attached extra lead details.",
            extraInfo: cleanedExtra.length > 0 ? cleanedExtra : undefined,
          };

          const mergedExtra = [...lead.extraInfo];
          for (const item of cleanedExtra) {
            const idx = mergedExtra.findIndex(
              (x) => x.label.toLowerCase() === item.label.trim().toLowerCase(),
            );
            const entry: LeadExtraInfo = {
              id: idx >= 0 ? mergedExtra[idx].id : makeId("ex"),
              label: item.label.trim(),
              value: item.value.trim(),
              addedBy: currentUser(),
              addedAt: ts,
            };
            if (idx >= 0) mergedExtra[idx] = entry;
            else mergedExtra.push(entry);
          }

          const act: LeadActivity = {
            id: makeId("act"),
            kind: "note",
            actor: currentUser(),
            title:
              cleanedExtra.length > 0
                ? `${currentUser()} added a note with ${cleanedExtra.length} extra field(s)`
                : `${currentUser()} added a ${category.toLowerCase()} note`,
            description: clean || cleanedExtra.map((e) => `${e.label}: ${e.value}`).join(" · "),
            timestamp: ts,
          };

          return {
            ...lead,
            updatedAt: ts,
            notes: [note, ...lead.notes],
            extraInfo: mergedExtra,
            activities: [act, ...lead.activities],
          };
        }),
      );
    },
    [],
  );

  const togglePinNote = useCallback((leadId: string, noteId: string) => {
    setLeads((prev) =>
      prev.map((lead) => {
        if (lead.id !== leadId) return lead;
        return {
          ...lead,
          notes: lead.notes.map((n) =>
            n.id === noteId ? { ...n, pinned: !n.pinned } : n,
          ),
        };
      }),
    );
  }, []);

  const updateNoteContent = useCallback(
    (leadId: string, noteId: string, content: string) => {
      const clean = content.trim();
      if (!clean) return;
      const ts = nowIso();
      setLeads((prev) =>
        prev.map((lead) => {
          if (lead.id !== leadId) return lead;
          return {
            ...lead,
            updatedAt: ts,
            notes: lead.notes.map((n) =>
              n.id === noteId ? { ...n, content: clean } : n,
            ),
          };
        }),
      );
    },
    [],
  );

  const deleteNote = useCallback((leadId: string, noteId: string) => {
    setLeads((prev) =>
      prev.map((lead) =>
        lead.id === leadId
          ? { ...lead, notes: lead.notes.filter((n) => n.id !== noteId) }
          : lead,
      ),
    );
  }, []);

  const addExtraInfo = useCallback((leadId: string, label: string, value: string) => {
    const cleanLabel = label.trim();
    const cleanValue = value.trim();
    if (!cleanLabel || !cleanValue) return;
    const ts = nowIso();
    setLeads((prev) =>
      prev.map((lead) => {
        if (lead.id !== leadId) return lead;
        const entry: LeadExtraInfo = {
          id: makeId("ex"),
          label: cleanLabel,
          value: cleanValue,
          addedBy: currentUser(),
          addedAt: ts,
        };
        const act: LeadActivity = {
          id: makeId("act"),
          kind: "field_change",
          actor: currentUser(),
          title: `${currentUser()} added extra info "${cleanLabel}"`,
          description: cleanValue,
          timestamp: ts,
        };
        return {
          ...lead,
          updatedAt: ts,
          extraInfo: [...lead.extraInfo, entry],
          activities: [act, ...lead.activities],
        };
      }),
    );
  }, []);

  const updateExtraInfo = useCallback(
    (leadId: string, infoId: string, label: string, value: string) => {
      const cleanLabel = label.trim();
      const cleanValue = value.trim();
      if (!cleanLabel || !cleanValue) return;
      const ts = nowIso();
      setLeads((prev) =>
        prev.map((lead) => {
          if (lead.id !== leadId) return lead;
          return {
            ...lead,
            updatedAt: ts,
            extraInfo: lead.extraInfo.map((ex) =>
              ex.id === infoId
                ? { ...ex, label: cleanLabel, value: cleanValue, addedAt: ts }
                : ex,
            ),
          };
        }),
      );
    },
    [],
  );

  const deleteExtraInfo = useCallback((leadId: string, infoId: string) => {
    setLeads((prev) =>
      prev.map((lead) =>
        lead.id === leadId
          ? { ...lead, extraInfo: lead.extraInfo.filter((ex) => ex.id !== infoId) }
          : lead,
      ),
    );
  }, []);

  const updateLeadFields = useCallback(
    (leadId: string, updates: Partial<Lead>, activityLabel?: string) => {
      const ts = nowIso();
      setLeads((prev) =>
        prev.map((lead) => {
          if (lead.id !== leadId) return lead;
          const nextLead = { ...lead, ...updates, updatedAt: ts };
          if (
            updates.owner !== undefined &&
            updates.owner !== lead.owner &&
            updates.projectsInterestedIn === undefined &&
            !lead.projectsInterestedIn?.trim()
          ) {
            nextLead.projectsInterestedIn = importedProject(lead) ?? lead.projectsInterestedIn;
          }

          if (updates.nextFollowUp !== undefined || updates.recordStatus !== undefined) {
            const meta = computeFollowUpMeta(
              nextLead.nextFollowUp,
              nextLead.recordStatus,
            );
            nextLead.followUpState = meta.followUpState;
            nextLead.followUpLabel = meta.followUpLabel;
          }

          let act: LeadActivity;
          if (updates.owner && updates.owner !== lead.owner) {
            act = {
              id: makeId("act"),
              kind: "owner_change",
              actor: currentUser(),
              title: `${currentUser()} changed Owner`,
              fromValue: lead.owner,
              toValue: updates.owner,
              timestamp: ts,
            };
          } else {
            act = {
              id: makeId("act"),
              kind: "field_change",
              actor: currentUser(),
              title: activityLabel || `${currentUser()} changed 1 record field`,
              timestamp: ts,
            };
          }

          return {
            ...nextLead,
            activities: [act, ...lead.activities],
          };
        }),
      );
    },
    [],
  );

  const addActivity = useCallback(
    (leadId: string, kind: ActivityKind, title: string, description?: string) => {
      const ts = nowIso();
      setLeads((prev) =>
        prev.map((lead) =>
          lead.id === leadId
            ? {
                ...lead,
                updatedAt: ts,
                activities: [
                  {
                    id: makeId("act"),
                    kind,
                    actor: currentUser(),
                    title,
                    description,
                    timestamp: ts,
                  },
                  ...lead.activities,
                ],
              }
            : lead,
        ),
      );
    },
    [],
  );

  const addTask = useCallback(
    (leadId: string, task: Omit<LeadTask, "id" | "completed">) => {
      const ts = nowIso();
      setLeads((prev) =>
        prev.map((lead) => {
          if (lead.id !== leadId) return lead;
          const newTask: LeadTask = {
            ...task,
            id: makeId("task"),
            completed: false,
          };
          const act: LeadActivity = {
            id: makeId("act"),
            kind: "task",
            actor: currentUser(),
            title: `${currentUser()} created a task`,
            description: `${task.title} (Due ${task.dueDate})`,
            timestamp: ts,
          };
          return {
            ...lead,
            updatedAt: ts,
            tasks: [newTask, ...lead.tasks],
            activities: [act, ...lead.activities],
          };
        }),
      );
    },
    [],
  );

  const toggleTask = useCallback((leadId: string, taskId: string) => {
    const ts = nowIso();
    setLeads((prev) =>
      prev.map((lead) => {
        if (lead.id !== leadId) return lead;
        const target = lead.tasks.find((t) => t.id === taskId);
        const tasks = lead.tasks.map((t) =>
          t.id === taskId ? { ...t, completed: !t.completed } : t,
        );
        const act: LeadActivity | null = target
          ? {
              id: makeId("act"),
              kind: "task",
              actor: currentUser(),
              title: target.completed
                ? `${currentUser()} reopened a task`
                : `${currentUser()} completed a task`,
              description: target.title,
              timestamp: ts,
            }
          : null;
        return {
          ...lead,
          updatedAt: ts,
          tasks,
          activities: act ? [act, ...lead.activities] : lead.activities,
        };
      }),
    );
  }, []);

  const deleteTask = useCallback((leadId: string, taskId: string) => {
    setLeads((prev) =>
      prev.map((lead) =>
        lead.id === leadId
          ? { ...lead, tasks: lead.tasks.filter((t) => t.id !== taskId) }
          : lead,
      ),
    );
  }, []);

  const addFile = useCallback(
    (leadId: string, name: string, size: string, type: string) => {
      const ts = nowIso();
      setLeads((prev) =>
        prev.map((lead) =>
          lead.id === leadId
            ? {
                ...lead,
                updatedAt: ts,
                files: [
                  {
                    id: makeId("file"),
                    name,
                    size,
                    type,
                    uploadedBy: currentUser(),
                    uploadedAt: ts.slice(0, 10),
                  },
                  ...lead.files,
                ],
                activities: [
                  {
                    id: makeId("act"),
                    kind: "field_change",
                    actor: currentUser(),
                    title: `${currentUser()} attached file ${name}`,
                    timestamp: ts,
                  },
                  ...lead.activities,
                ],
              }
            : lead,
        ),
      );
    },
    [],
  );

  const addLead = useCallback((input: NewLeadInput): Lead => {
    const ts = nowIso();
    const signedIn = Boolean(getStaffName());
    let owner = input.owner;
    if (signedIn && getStaffRole() === "sales") {
      // Sales staff can only create leads for themselves; the server rejects anything else.
      owner = currentUser();
    } else if (owner === AUTO_ASSIGN) {
      const candidates = signedIn ? getSalesStaffNames() : [...OWNERS];
      owner = pickLeastBusyOwner(getLeadsSnapshot(), candidates) ?? currentUser();
    }
    const recordStatus: LeadRecordStatus =
      input.stage === "Booked" ? "Won" : input.stage === "Lost" ? "Lost" : "Open";
    const nextFollowUp = input.nextFollowUp ?? ts.slice(0, 10);
    const followMeta = computeFollowUpMeta(nextFollowUp, recordStatus);
    const budgetMap: Record<Lead["budgetRange"], number> = {
      "": 0,
      "upto 50L": 4500000,
      "50L-1CR": 8000000,
      "1CR-2CR": 15500000,
      "2CR+": 28000000,
    };

    const cleanedExtra = (input.extraInfo ?? []).filter(
      (e) => e.label.trim() && e.value.trim(),
    );

    const extraInfoEntries: LeadExtraInfo[] = cleanedExtra.map((e) => ({
      id: makeId("ex"),
      label: e.label.trim(),
      value: e.value.trim(),
      addedBy: currentUser(),
      addedAt: ts,
    }));

    const notes: LeadNote[] = input.initialNote?.trim()
      ? [
          {
            id: makeId("note"),
            author: currentUser(),
            createdAt: ts,
            category: "General",
            content: input.initialNote.trim(),
            extraInfo: cleanedExtra.length > 0 ? cleanedExtra : undefined,
          },
        ]
      : [];

    const newLead: Lead = {
      id: `ER-${Math.floor(1100 + Math.random() * 8900)}`,
      name: input.name.trim(),
      phone: input.phone.trim(),
      email: input.email.trim(),
      city: input.city.trim() || "Mumbai",
      source: input.source,
      stage: input.stage,
      recordStatus,
      owner,
      createdAt: ts,
      updatedAt: ts,
      daysInPipeline: 0,
      followUpState: followMeta.followUpState,
      followUpLabel: followMeta.followUpLabel,
      nextFollowUp,
      projectsInterestedIn: input.projectsInterestedIn,
      budgetRange: input.budgetRange,
      budgetAmount: budgetMap[input.budgetRange],
      buyingTimeline: input.buyingTimeline,
      authority: "Decision Maker",
      requirementType: input.requirementType || "2BHK",
      channelPartner: "Direct",
      purpose: input.purpose,
      properties: "Empty",
      siteVisitScheduledOn: "Not scheduled",
      extraInfo: extraInfoEntries,
      notes,
      activities: [
        {
          id: makeId("act"),
          kind: "stage_change",
          actor: currentUser(),
          title: `${currentUser()} created lead in ${input.stage}`,
          description: input.initialNote?.trim() || undefined,
          timestamp: ts,
        },
        ...(input.owner === AUTO_ASSIGN && owner !== currentUser()
          ? [{
              id: makeId("act"),
              kind: "owner_change" as const,
              actor: currentUser(),
              title: "Lead auto-assigned to the least busy salesperson",
              toValue: owner,
              timestamp: ts,
            }]
          : []),
      ],
      tasks: [],
      files: [],
    };

    setLeads((prev) => [newLead, ...prev]);
    return newLead;
  }, []);

  const scheduleSiteVisit = useCallback(
    ({ leadId, date, time, project, assignee, notes }: ScheduleSiteVisitInput) => {
      const ts = nowIso();
      setLeads((prev) =>
        prev.map((lead) => {
          if (lead.id !== leadId) return lead;
          const visits = lead.siteVisits ?? [];
          // Booking again while a visit is still pending replaces it as a reschedule.
          const pending = visits.find((v) => v.status === "Scheduled");
          const visit: SiteVisit = {
            id: makeId("visit"),
            date,
            time,
            project,
            assignee,
            status: "Scheduled",
            notes: notes?.trim() || undefined,
            createdBy: currentUser(),
            createdAt: ts,
          };
          const toStage: LeadStage = pending ? "Rescheduled" : "Site Visit Scheduled";
          const nextStatus: LeadRecordStatus = "Open";
          const meta = computeFollowUpMeta(date, nextStatus);
          const when = `${date} ${time}`;
          return {
            ...lead,
            stage: toStage,
            recordStatus: nextStatus,
            nextFollowUp: date,
            ...meta,
            siteVisitScheduledOn: `${when} · ${project}`,
            updatedAt: ts,
            siteVisits: [
              visit,
              ...visits.map((v) =>
                v.id === pending?.id ? { ...v, status: "Cancelled" as const, completedAt: ts } : v,
              ),
            ],
            activities: [
              {
                id: makeId("act"),
                kind: "site_visit",
                actor: currentUser(),
                title: `${currentUser()} ${pending ? "rescheduled" : "scheduled"} a site visit`,
                description: `${when} at ${project} with ${assignee}${visit.notes ? ` — ${visit.notes}` : ""}`,
                fromValue: lead.stage,
                toValue: toStage,
                timestamp: ts,
              },
              ...lead.activities,
            ],
          };
        }),
      );
    },
    [],
  );

  const recordSiteVisitOutcome = useCallback(
    (leadId: string, visitId: string, outcome: SiteVisitOutcome, feedback: string) => {
      const ts = nowIso();
      const cleanFeedback = feedback.trim();
      setLeads((prev) =>
        prev.map((lead) => {
          const visit = lead.siteVisits?.find((v) => v.id === visitId);
          if (lead.id !== leadId || !visit || visit.status !== "Scheduled") return lead;
          // Completed visits move on; no-shows need a callback; cancellations keep the stage.
          const toStage: LeadStage =
            outcome === "Completed"
              ? "Site Visit Completed"
              : outcome === "No-show"
                ? "Follow Up / Callback"
                : lead.stage;
          const nextFollowUp = outcome === "Cancelled" ? lead.nextFollowUp : localDateString(new Date(Date.now() + 86_400_000));
          const meta = computeFollowUpMeta(nextFollowUp, lead.recordStatus);
          const summary = `Site visit ${outcome.toLowerCase()} (${visit.date} ${visit.time}, ${visit.project})`;
          return {
            ...lead,
            stage: toStage,
            nextFollowUp,
            ...meta,
            siteVisitScheduledOn: outcome === "Completed" ? `Visited ${visit.date}` : "Not scheduled",
            updatedAt: ts,
            siteVisits: lead.siteVisits!.map((v) =>
              v.id === visitId
                ? { ...v, status: outcome, feedback: cleanFeedback || undefined, completedAt: ts }
                : v,
            ),
            notes: cleanFeedback
              ? [
                  {
                    id: makeId("note"),
                    author: currentUser(),
                    createdAt: ts,
                    category: "Site Visit" as const,
                    content: `${summary}: ${cleanFeedback}`,
                    ...(toStage !== lead.stage && { stageTransition: { from: lead.stage, to: toStage } }),
                  },
                  ...lead.notes,
                ]
              : lead.notes,
            activities: [
              {
                id: makeId("act"),
                kind: "site_visit",
                actor: currentUser(),
                title: `${currentUser()} marked a site visit as ${outcome}`,
                description: cleanFeedback ? `${summary} — ${cleanFeedback}` : summary,
                ...(toStage !== lead.stage && { fromValue: lead.stage, toValue: toStage }),
                timestamp: ts,
              },
              ...lead.activities,
            ],
          };
        }),
      );
    },
    [],
  );

  const deleteLead = useCallback((leadId: string) => {
    setLeads((prev) => prev.filter((l) => l.id !== leadId));
  }, []);

  const toggleIntegration = useCallback((id: string) => {
    setIntegrations((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, installed: !item.installed } : item,
      ),
    );
  }, []);

  const resetDemoData = useCallback(() => {
    if (getStaffName()) return;
    setLeads(() => initialLeads);
    setIntegrations(() => initialIntegrations);
    try {
      localStorage.removeItem(LEADS_STORAGE_KEY);
      localStorage.removeItem(INTEGRATIONS_STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const openTasksCount = useMemo(
    () =>
      leads.reduce(
        (sum, l) => sum + l.tasks.filter((t) => !t.completed).length,
        0,
      ),
    [leads],
  );

  const overdueLeadsCount = useMemo(
    () =>
      leads.filter(
        (l) => l.recordStatus === "Open" && l.followUpState === "Overdue",
      ).length,
    [leads],
  );

  const dueFollowUps = useMemo(
    () =>
      leads
        .filter(
          (l) =>
            l.recordStatus === "Open" &&
            (l.followUpState === "Overdue" || l.followUpState === "Today"),
        )
        .sort((a, b) => a.nextFollowUp.localeCompare(b.nextFollowUp)),
    [leads],
  );

  // Demo mode (no database) behaves as a manager so every screen can be tried.
  const role: StaffRole = getStaffName() ? getStaffRole() : "manager";

  const owners = useMemo(() =>
    getStaffName()
      ? Array.from(new Set([...getStaffNames(), ...leads.map((lead) => lead.owner)]))
      : [...OWNERS],
  [leads]);

  const value = useMemo<LeadsContextValue>(
    () => ({
      leads,
      integrations,
      currentUser: currentUser(),
      owners,
      isDemo: !getStaffName(),
      role,
      isManager: role === "manager",
      openTasksCount,
      overdueLeadsCount,
      dueFollowUps,
      scheduleSiteVisit,
      recordSiteVisitOutcome,
      moveLeadStage,
      reorderLead,
      bulkMoveLeadStage,
      bulkUpdateOwner,
      addNote,
      togglePinNote,
      updateNoteContent,
      deleteNote,
      addExtraInfo,
      updateExtraInfo,
      deleteExtraInfo,
      updateLeadFields,
      addActivity,
      addTask,
      toggleTask,
      deleteTask,
      addFile,
      addLead,
      deleteLead,
      toggleIntegration,
      resetDemoData,
    }),
    [
      leads,
      integrations,
      owners,
      role,
      openTasksCount,
      overdueLeadsCount,
      dueFollowUps,
      scheduleSiteVisit,
      recordSiteVisitOutcome,
      moveLeadStage,
      reorderLead,
      bulkMoveLeadStage,
      bulkUpdateOwner,
      addNote,
      togglePinNote,
      updateNoteContent,
      deleteNote,
      addExtraInfo,
      updateExtraInfo,
      deleteExtraInfo,
      updateLeadFields,
      addActivity,
      addTask,
      toggleTask,
      deleteTask,
      addFile,
      addLead,
      deleteLead,
      toggleIntegration,
      resetDemoData,
    ],
  );

  return <LeadsContext.Provider value={value}>{children}</LeadsContext.Provider>;
}

export function useLeadsStore(): LeadsContextValue {
  const ctx = useContext(LeadsContext);
  if (!ctx) {
    throw new Error("useLeadsStore must be used inside LeadsProvider");
  }
  return ctx;
}
