"use client";

import { useState, useSyncExternalStore } from "react";

type CollectionName = "leads" | "integrations" | "calls" | "messages" | "invoices";
type Entry = { id: string };
type Snapshot = { records: Entry[]; revision: number };
export type StaffRole = "manager" | "sales";

const listeners = new Set<() => void>();
const snapshots = new Map<CollectionName, Snapshot>();
const saves = new Map<CollectionName, Promise<void>>();
const failures = new Set<CollectionName>();
let staffName = "";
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
    fetch(`/api/crm/${name}`, { cache: "no-store" }),
  ));
  if (responses.some((response) => response.status === 401)) return false;
  if (responses.some((response) => !response.ok)) throw new Error("Could not load CRM data.");
  const data = await Promise.all(responses.map((response) => response.json()));
  snapshots.clear();
  failures.clear();
  saveError = "";
  for (const [index, name] of names.entries()) snapshots.set(name, data[index]);
  staffName = data[0].user;
  staffNames = data[0].staff;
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
) {
  const snapshot = snapshots.get(name);
  if (!connected || !snapshot) return false;
  if (failures.has(name)) return true;

  const records = update(snapshot.records as T[]);
  if (records === snapshot.records) return true;
  snapshot.records = records;
  notify();

  const save = (saves.get(name) ?? Promise.resolve()).then(async () => {
    if (failures.has(name)) return;
    try {
      const response = await fetch(`/api/crm/${name}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ records, revision: snapshot.revision }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error ?? "Could not save CRM data.");
      }
      snapshot.revision = (await response.json()).revision;
    } catch (error) {
      failures.add(name);
      const detail = error instanceof Error ? error.message : "Could not save CRM data.";
      saveError = `${detail} Unsaved ${name} changes are visible only in this tab.`;
      notify();
    }
  });
  saves.set(name, save);
  void save.finally(() => {
    if (saves.get(name) === save) saves.delete(name);
  });
  return true;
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
