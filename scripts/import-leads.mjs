// Imports a Leadrat lead export into the CRM's "leads" collection.
// Usage: npm run db:import-leads -- <file.json> [--replace] [--backup <backup.json>]
// Each record: { name, source, subSource, status, statusReason, assignedTo }.
// Without --replace the imported leads are added to the existing ones; leads
// already imported (same LR- id) are skipped, so re-running is safe.
// With --replace the existing leads are removed, after writing them to the backup file.
import { readFile, writeFile } from "node:fs/promises";
import { getServerServices } from "../src/server/auth.mjs";

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith("--") && args[args.indexOf(a) - 1] !== "--backup");
const replace = args.includes("--replace");
const backupFile = args.includes("--backup") ? args[args.indexOf("--backup") + 1] : null;
if (!file || (replace && !backupFile)) {
  console.error("Usage: npm run db:import-leads -- <file.json> [--replace --backup <backup.json>]");
  process.exit(1);
}

const SOURCES = {
  Direct: "Direct",
  ChannelPartner: "Channel Partner",
  MagicBricks: "MagicBricks",
  Website: "Website",
  WalkIn: "Walk-in",
  Referral: "Referral",
  Housing: "Housing.com",
  "99Acres": "99acres",
};

// Leadrat status + reason → CRM stage.
function toStage(status, reason) {
  if (status === "Callback") {
    return ["Not Answered", "Busy", "Not Reachable", "Switched Off"].includes(reason)
      ? "Attempted Contact (RNR)"
      : "Follow Up / Callback";
  }
  if (status === "Site Visit Scheduled") return "Site Visit Scheduled";
  if (status === "Expression Of Interest" || status === "Meeting Scheduled") return "Qualified";
  if (status === "Booked") return "Booked";
  if (status === "Not Interested" || status === "Dropped") return "Lost";
  return "New Lead";
}

const text = (v, max = 160) => (typeof v === "string" ? v.trim().slice(0, max) : "");

function toLead(r, index, importedAt, importer) {
  // Newest-first order of the export is kept: each row is one second older than the previous.
  const ts = new Date(importedAt.getTime() - index * 1000).toISOString();
  const status = text(r.status, 60);
  const reason = text(r.statusReason, 80);
  const rawSource = text(r.source, 60);
  const stage = toStage(status, reason);
  const leadratStatus = reason ? `${status} – ${reason}` : status;
  return {
    id: `LR-${String(index + 1).padStart(5, "0")}`,
    name: text(r.name) || "Unnamed lead",
    phone: "",
    email: "",
    city: "",
    source: SOURCES[rawSource] ?? "Direct",
    subSource: text(r.subSource, 80) || (SOURCES[rawSource] ? "" : rawSource),
    stage,
    statusReason: reason,
    recordStatus: stage === "Booked" ? "Won" : stage === "Lost" ? "Lost" : "Open",
    owner: text(r.assignedTo, 80) || importer,
    createdAt: ts,
    updatedAt: ts,
    daysInPipeline: 0,
    followUpState: "None",
    followUpLabel: "No follow-up",
    nextFollowUp: "",
    projectsInterestedIn: "",
    budgetRange: "",
    budgetAmount: 0,
    buyingTimeline: "",
    authority: "",
    requirementType: "",
    channelPartner: "",
    purpose: "End-use",
    properties: "Empty",
    siteVisitScheduledOn: "Not scheduled",
    extraInfo: [
      { id: `ex-lr-${index + 1}`, label: "Leadrat status", value: leadratStatus, addedBy: importer, addedAt: ts },
    ],
    notes: [],
    activities: [
      {
        id: `act-lr-${index + 1}`,
        kind: "stage_change",
        actor: importer,
        title: `Imported from Leadrat (${leadratStatus})`,
        timestamp: ts,
      },
    ],
    tasks: [],
    files: [],
    siteVisits: [],
  };
}

const records = JSON.parse(await readFile(file, "utf8"));
if (!Array.isArray(records) || records.length === 0) throw new Error("Expected a non-empty JSON array.");

let pool;
try {
  pool = getServerServices().pool;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const current = await client.query(
      "SELECT records FROM propdesk.collections WHERE name = 'leads' FOR UPDATE",
    );
    if (!current.rowCount) throw new Error("Run npm run db:migrate first.");
    const existing = current.rows[0].records;

    const importedAt = new Date();
    const leads = records.map((r, i) => toLead(r, i, importedAt, "Leadrat import"));
    let next;
    if (replace) {
      await writeFile(backupFile, JSON.stringify(existing, null, 2));
      console.log(`Backed up ${existing.length} existing leads to ${backupFile}`);
      next = leads;
    } else {
      const ids = new Set(existing.map((l) => l.id));
      const fresh = leads.filter((l) => !ids.has(l.id));
      if (fresh.length === 0) {
        console.log("These leads are already imported. Nothing to do.");
        await client.query("ROLLBACK");
        process.exit(0);
      }
      next = [...fresh, ...existing];
    }
    await client.query(
      `UPDATE propdesk.collections
       SET records = $1::jsonb, revision = revision + 1, updated_at = now()
       WHERE name = 'leads'`,
      [JSON.stringify(next)],
    );
    await client.query("COMMIT");
    console.log(`Leads collection now holds ${next.length} leads.`);
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
} finally {
  await pool?.end();
}
