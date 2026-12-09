// Moves every requirement into the leads list, one lead per person.
// Usage: npm run db:move-requirements -- --backup <file.json> [--dry-run]
// - A person who already has a lead (same contact code or mobile) gets each
//   requirement added to that lead as a note and extra details.
// - Otherwise their newest requirement becomes a new lead; older ones become notes on it.
// - Safe to re-run: requirements already moved (by enquiry code) are skipped.
// The requirements table itself is left as it is.
import { writeFile } from "node:fs/promises";
import { getServerServices } from "../src/server/auth.mjs";

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const backupFile = args.includes("--backup") ? args[args.indexOf("--backup") + 1] : null;
if (!dryRun && !backupFile) {
  console.error("Usage: npm run db:move-requirements -- --backup <file.json> [--dry-run]");
  process.exit(1);
}

const ACTOR = "Requirements move";
const MAX_LEADS = 10000;
const text = (v, max = 160) => (v == null ? "" : String(v).trim().slice(0, max));
const phoneKey = (p) => text(p, 40).replace(/\D/g, "").slice(-10);
const iso = (d) => (d ? new Date(d).toISOString() : new Date().toISOString());

function rupees(n) {
  const v = Number(n);
  if (!v) return "";
  if (v >= 1e7) return `₹${+(v / 1e7).toFixed(2)} Cr`;
  if (v >= 1e5) return `₹${+(v / 1e5).toFixed(2)} L`;
  return `₹${v.toLocaleString("en-IN")}`;
}
const budgetText = (r) => [rupees(r.budget_min), rupees(r.budget_max)].filter(Boolean).join(" – ");

function toBudgetRange(amount) {
  if (!amount) return "";
  if (amount < 5e6) return "upto 50L";
  if (amount < 1e7) return "50L-1CR";
  if (amount < 2e7) return "1CR-2CR";
  return "2CR+";
}

function toSource(raw) {
  const s = text(raw, 80);
  const l = s.toLowerCase();
  if (!s || l === "not specified") return { source: "Direct", sub: "" };
  if (l.replace(/\s/g, "") === "magicbricks") return { source: "MagicBricks", sub: "" };
  if (l.replace(/\s/g, "") === "99acres") return { source: "99acres", sub: "" };
  if (l === "website") return { source: "Website", sub: "" };
  if (l === "facebook") return { source: "Meta Ads", sub: "Facebook" };
  if (l === "other agents") return { source: "Channel Partner", sub: s };
  if (l.startsWith("ref ") || l.includes("referral") || l.includes("old client") || l.includes("friends")) {
    return { source: "Referral", sub: s };
  }
  return { source: "Direct", sub: s };
}

function toStage(r) {
  if (r.status === "Won" || r.stage === "Closed-Won") return { stage: "Booked", status: "Won", reason: "" };
  if (r.status === "Dead" || r.stage === "Closed-Dead") return { stage: "Lost", status: "Lost", reason: "" };
  if (r.status === "InActive") return { stage: "Follow Up / Callback", status: "Open", reason: "Inactive" };
  if (r.stage === "Site Visit") return { stage: "Site Visit Scheduled", status: "Open", reason: "" };
  if (r.stage === "FollowUp") return { stage: "Follow Up / Callback", status: "Open", reason: "" };
  return { stage: "New Lead", status: "Open", reason: "" };
}

const requirementLine = (r) => [
  `${text(r.beds, 10) ? `${text(r.beds, 10)}BHK ` : ""}${text(r.property_type, 60)}`.trim(),
  budgetText(r) && `Budget ${budgetText(r)}`,
  text(r.areas, 160) && `Areas: ${text(r.areas, 160)}`,
  text(r.preferred_projects, 160) && `Projects: ${text(r.preferred_projects, 160)}`,
].filter(Boolean).join(" · ");

function extraInfoFor(r) {
  const at = iso(r.updated_at ?? r.created_at);
  const code = text(r.enquiry_code, 40);
  return [
    ["Enquiry code", code],
    ["Enquired for", text(r.purpose, 20)],
    ["Category", text(r.category, 20)],
    ["Property type", text(r.property_type, 80)],
    ["Budget", budgetText(r)],
    ["Area (sq ft)", [text(r.area_min, 20), text(r.area_max, 20)].filter(Boolean).join(" – ")],
    ["Areas", text(r.areas, 300)],
    ["Locality", text(r.locality, 160)],
    ["Furniture", text(r.furniture, 60)],
    ["Alternate mobile", text(r.alt_mobile, 30)],
    ["Requirement status", text(r.status, 20)],
  ].filter(([, value]) => value).map(([label, value], i) => ({
    id: `ex-rq-${code}-${i}`, label, value, addedBy: ACTOR, addedAt: at,
  }));
}

function noteFor(r) {
  const comments = text(r.comments, 1800);
  return {
    id: `note-rq-${text(r.enquiry_code, 40)}`,
    author: text(r.created_by, 80) || ACTOR,
    createdAt: iso(r.updated_at ?? r.created_at),
    category: "Extra Info",
    content: `Requirement ${text(r.enquiry_code, 40)} (${text(r.purpose, 10)}, ${text(r.category, 20)}, ${text(r.status, 20)}): ` +
      `${requirementLine(r) || "no details"}${comments ? `. ${comments}` : ""}`,
  };
}

function newLead(r) {
  const { source, sub } = toSource(r.source);
  const { stage, status, reason } = toStage(r);
  const budgetAmount = Number(r.budget_max) || Number(r.budget_min) || 0;
  const created = iso(r.created_at);
  const comments = text(r.comments, 2000);
  const code = text(r.enquiry_code, 40);
  return {
    id: `RQ-${code}`,
    name: text(r.client_name) || "Unnamed client",
    phone: text(r.mobile, 30),
    email: text(r.email, 160),
    city: text(r.city, 80),
    source,
    subSource: text(r.sub_source, 80) || sub,
    stage,
    statusReason: reason,
    recordStatus: status,
    owner: text(r.assigned_to, 120).split(",").pop().trim(),
    createdAt: created,
    updatedAt: iso(r.updated_at ?? r.created_at),
    daysInPipeline: 0,
    followUpState: "None",
    followUpLabel: "No follow-up",
    nextFollowUp: "",
    projectsInterestedIn: text(r.preferred_projects, 160),
    budgetRange: toBudgetRange(budgetAmount),
    budgetAmount,
    buyingTimeline: "",
    authority: "",
    requirementType: `${text(r.beds, 10) ? `${text(r.beds, 10)}BHK ` : ""}${text(r.property_type, 60)}`.trim(),
    channelPartner: "",
    purpose: "End-use",
    properties: text(r.property_type, 80) || "Empty",
    siteVisitScheduledOn: "Not scheduled",
    extraInfo: extraInfoFor(r),
    notes: comments ? [{
      id: `note-rq-${code}`,
      author: text(r.created_by, 80) || ACTOR,
      createdAt: iso(r.updated_at ?? r.created_at),
      category: "General",
      content: comments,
    }] : [],
    activities: [{
      id: `act-rq-${code}`,
      kind: "stage_change",
      actor: ACTOR,
      title: `Moved from Requirements (${text(r.status, 20)})`,
      timestamp: created,
    }],
    tasks: [],
    files: [],
    siteVisits: [],
    ...(r.contact_code ? { contactCode: r.contact_code } : {}),
  };
}

function addToLead(lead, r) {
  const known = new Set(lead.extraInfo.map((e) => `${e.label}\u0000${e.value}`));
  return {
    ...lead,
    extraInfo: [...lead.extraInfo, ...extraInfoFor(r).filter((e) => !known.has(`${e.label}\u0000${e.value}`))],
    notes: [noteFor(r), ...lead.notes],
    contactCode: lead.contactCode || r.contact_code || undefined,
  };
}

let pool;
try {
  pool = getServerServices().pool;
  const requirements = (await pool.query(
    "SELECT * FROM propdesk.requirements WHERE deleted_at IS NULL ORDER BY updated_at DESC NULLS LAST, created_at DESC",
  )).rows;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const current = await client.query("SELECT records FROM propdesk.collections WHERE name = 'leads' FOR UPDATE");
    if (!current.rowCount) throw new Error("Run npm run db:migrate first.");
    const leads = current.rows[0].records;

    // Already moved: a lead id or note id carries the enquiry code.
    const moved = new Set();
    for (const lead of leads) {
      if (lead.id.startsWith("RQ-")) moved.add(lead.id.slice(3));
      for (const note of lead.notes ?? []) if (note.id?.startsWith("note-rq-")) moved.add(note.id.slice(8));
    }
    const byCode = new Map();
    const byPhone = new Map();
    const indexLead = (lead, i) => {
      if (lead.contactCode && !byCode.has(lead.contactCode)) byCode.set(lead.contactCode, i);
      const k = phoneKey(lead.phone);
      if (k.length === 10 && !byPhone.has(k)) byPhone.set(k, i);
    };
    leads.forEach(indexLead);

    const next = [...leads];
    const created = [];
    let addedToExisting = 0;
    let addedToNew = 0;
    let skipped = 0;
    for (const r of requirements) {
      const code = text(r.enquiry_code, 40);
      if (!code || moved.has(code)) { skipped += 1; continue; }
      moved.add(code);
      const k = phoneKey(r.mobile);
      const at = (r.contact_code ? byCode.get(r.contact_code) : undefined) ?? (k.length === 10 ? byPhone.get(k) : undefined);
      if (at !== undefined) {
        next[at] = addToLead(next[at], r);
        if (next[at].id.startsWith("RQ-") && created.includes(next[at].id)) addedToNew += 1; else addedToExisting += 1;
      } else {
        const lead = newLead(r);
        next.push(lead);
        created.push(lead.id);
        indexLead(lead, next.length - 1);
      }
    }
    // Newest leads first, as in the rest of the CRM.
    const fresh = next.slice(leads.length).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const result = [...fresh, ...next.slice(0, leads.length)];
    if (result.length > MAX_LEADS) throw new Error(`Would exceed ${MAX_LEADS} leads (${result.length}).`);

    console.log(`Requirements: ${requirements.length} | already moved: ${skipped}`);
    console.log(`New leads: ${created.length} | added to existing leads: ${addedToExisting} | extra requirements on new leads: ${addedToNew}`);
    console.log(`Leads before: ${leads.length} | after: ${result.length}`);

    if (dryRun) {
      await client.query("ROLLBACK");
      console.log("Dry run: nothing saved.");
    } else {
      await writeFile(backupFile, JSON.stringify({ leads, requirements }, null, 2));
      console.log(`Backup written to ${backupFile}`);
      await client.query(
        `UPDATE propdesk.collections SET records = $1::jsonb, revision = revision + 1, updated_at = now()
         WHERE name = 'leads'`,
        [JSON.stringify(result)],
      );
      await client.query("COMMIT");
      console.log("Saved.");
    }
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
} finally {
  await pool?.end();
}
