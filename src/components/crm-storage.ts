"use client";

import type { StaffTeam, TeamName } from "@/lib/team";
import { useState, useSyncExternalStore } from "react";

type CollectionName = "leads" | "integrations" | "calls" | "messages" | "invoices";
type Entry = { id: string };
type Snapshot = { records: Entry[]; revision: number };
let confirmedLeads: Entry[] = [];
export type StaffRole = "manager" | "sales";

const listeners = new Set<() => void>();
const snapshots = new Map<CollectionName, Snapshot>();
const saves = new Map<CollectionName, Promise<void>>();
const failures = new Set<CollectionName>();
let staffName = "";
let staffTeams: StaffTeam[] = [];
let staffNames: string[] = [];
let salesStaffNames: string[] = [];
let staffRole: StaffRole = "sales";
let connected = false;
let saveError = "";

export function subscribeCrm(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function notify() {
  for (const listener of listeners) listener();
}

export async function connectCrm() {
  const names = ["leads", "integrations", "calls", "messages", "invoices"] as const;
  const responses = await Promise.all(names.map((name) =>
    fetch(`/api/crm/${name}`, { cache: "no-store", signal: AbortSignal.timeout(25000) }),
  ));
  if (responses.some((response) => response.status === 401)) return false;
  if (responses.some((response) => !response.ok)) throw new Error("Could not load CRM data.");
  const data = await Promise.all(responses.map((response) => response.json()));
  snapshots.clear();
  pending.clear();
  failures.clear();
  saveError = "";
  for (const [index, name] of names.entries()) snapshots.set(name, data[index]);
  confirmedLeads = data[0].records;
  staffName = data[0].user;
  staffNames = data[0].staff;
  staffTeams = data[0].staffTeams ?? [];
  salesStaffNames = data[0].salesStaff ?? [];
  staffRole = data[0].role === "manager" ? "manager" : "sales";
  connected = true;
  notify();
  return true;
}

export async function flushCrmSaves() {
  await Promise.all(saves.values());
  return failures.size === 0;
}

export function canImportBrowserLeads() {
  return snapshots.get("leads")?.revision === 0;
}

export function getStaffTeams() {
  return staffTeams;
}

export function updateStaffTeam(name: string, team: TeamName | null) {
  staffTeams = staffTeams.filter((entry) => entry.name !== name);
  if (team !== null) staffTeams.push({ name, team });
  notify();
}

export function getStaffNames() {
  return staffNames;
}

export function getSalesStaffNames() {
  return salesStaffNames;
}

/** UI hint only: the server enforces what each role may see and save. */
export function getStaffRole(): StaffRole {
  return staffRole;
}

export function getStaffName() {
  return staffName;
}

export function getCrmRecords<T extends Entry>(name: CollectionName): T[] | undefined {
  return snapshots.get(name)?.records as T[] | undefined;
}

export function updateCrmRecords<T extends Entry>(
  name: CollectionName,
  update: (records: T[]) => T[],
  movedLeadId?: string,
) {
  const snapshot = snapshots.get(name);
  if (!connected || !snapshot) return false;
  if (failures.has(name)) return true;

  const records = update(snapshot.records as T[]);
  if (records === snapshot.records) return true;
  snapshot.records = records;
  // Records of one collection always share a type, so replaying on fresh records is safe.
  pendingUpdates(name).push({ apply: update as unknown as Update, movedLeadId });
  notify();

  if (!saves.has(name)) {
    const save = sendPending(name);
    saves.set(name, save);
    void save.finally(() => {
      if (saves.get(name) === save) saves.delete(name);
    });
  }
  return true;
}

type Update = (records: Entry[]) => Entry[];
/** Edits made in this tab that the server has not confirmed yet, oldest first. */
const pending = new Map<CollectionName, { apply: Update; movedLeadId?: string }[]>();
const MAX_CONFLICT_RETRIES = 3;

function pendingUpdates(name: CollectionName) {
  let list = pending.get(name);
  if (!list) pending.set(name, (list = []));
  return list;
}

function leadChanges(before: Entry[], after: Entry[], moved: Set<string | undefined>) {
  const previous = new Map(before.map((record) => [record.id, record]));
  const remaining = new Set(after.map((record) => record.id));
  return {
    records: after.filter((record) => previous.get(record.id) !== record),
    removedIds: before.filter(({ id }) => !remaining.has(id)).map(({ id }) => id),
    // Work from the end so each placement can refer to its final successor.
    placements: after.flatMap(({ id }, index) =>
      !previous.has(id) || moved.has(id) ? [{ id, beforeId: after[index + 1]?.id ?? null }] : [],
    ).reverse(),
  };
}

/**
 * Saves this tab's edits. If someone else saved first (another staff member, or a
 * lead pushed in by MagicBricks), it loads the latest records, re-applies this
 * tab's unconfirmed edits on top and tries again, so nobody's change is lost.
 */
async function sendPending(name: CollectionName) {
  const list = pendingUpdates(name);
  let conflicts = 0;
  while (list.length && !failures.has(name)) {
    const snapshot = snapshots.get(name);
    if (!snapshot) return;
    const included = list.length;
    const records = snapshot.records;
    const isLeads = name === "leads";
    const changes = isLeads
      ? leadChanges(confirmedLeads, records, new Set(list.map(({ movedLeadId }) => movedLeadId)))
      : { records };
    try {
      const response = await fetch(`/api/crm/${name}`, {
        method: isLeads ? "PATCH" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...changes, revision: snapshot.revision }),
      });
      if (response.status === 409 && conflicts < MAX_CONFLICT_RETRIES) {
        conflicts += 1;
        const latest = await fetch(`/api/crm/${name}`, { cache: "no-store" });
        if (!latest.ok) throw new Error("Could not load the latest CRM data.");
        const data = (await latest.json()) as Snapshot;
        if (isLeads) confirmedLeads = data.records;
        snapshot.records = list.reduce((current, { apply }) => apply(current), data.records);
        snapshot.revision = data.revision;
        notify();
        continue;
      }
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error ?? "Could not save CRM data.");
      }
      snapshot.revision = (await response.json()).revision;
      if (isLeads) confirmedLeads = records;
      list.splice(0, included);
      conflicts = 0;
    } catch (error) {
      failures.add(name);
      const detail = error instanceof Error ? error.message : "Could not save CRM data.";
      saveError = `${detail} Unsaved ${name} changes are visible only in this tab.`;
      notify();
    }
  }
}

export function useCrmSaveError() {
  return useSyncExternalStore(subscribeCrm, () => saveError, () => "");
}

export function useCrmCollection<T extends Entry>(name: CollectionName, demo: T[]) {
  const records = useSyncExternalStore(subscribeCrm, () => getCrmRecords<T>(name), () => undefined);
  const [localRecords, setLocalRecords] = useState(demo);
  return [records ?? localRecords, (update: (previous: T[]) => T[]) => {
    if (!updateCrmRecords(name, update)) setLocalRecords(update);
  }] as const;
}
