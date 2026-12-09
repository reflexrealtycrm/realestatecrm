import { randomUUID } from "node:crypto";
import type { BudgetRange, Lead, LeadExtraInfo, LeadStage, SiteVisit } from "@/lib/data";

/**
 * Turns a MagicBricks lead push (the same JSON MagicBricks sent to Leadrat)
 * into a CRM lead. Pure apart from id generation, so it is easy to check.
 */

export const MAGICBRICKS_ACTOR = "MagicBricks";

type Payload = Record<string, unknown>;

const text = (value: unknown, max = 160) =>
  typeof value === "string" ? value.trim().slice(0, max)
    : typeof value === "number" && Number.isFinite(value) ? String(value).slice(0, max)
      : "";

/** Last 10 digits, so "+91 99887 76655" and "9988776655" match. */
export function phoneKey(phone: string) {
  return phone.replace(/\D/g, "").slice(-10);
}

function toAmount(value: unknown) {
  const n = Number(text(value, 20).replace(/[,\s]/g, ""));
  return Number.isFinite(n) && n > 0 && n < 1e11 ? Math.round(n) : 0;
}

function toBudgetRange(amount: number): BudgetRange | "" {
  if (!amount) return "";
  if (amount < 5_000_000) return "upto 50L";
  if (amount < 10_000_000) return "50L-1CR";
  if (amount < 20_000_000) return "1CR-2CR";
  return "2CR+";
}

/** MagicBricks sends "dd-mm-yy" (or dd-mm-yyyy) and "HH:mm:ss" in Indian time. */
function toDateParts(date: unknown, time: unknown) {
  const d = text(date, 20).match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2}|\d{4})$/);
  if (!d) return null;
  const year = d[3].length === 2 ? 2000 + Number(d[3]) : Number(d[3]);
  const t = text(time, 20).match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  const pad = (n: number | string) => String(n).padStart(2, "0");
  const day = `${year}-${pad(d[2])}-${pad(d[1])}`;
  const clock = t ? `${pad(t[1])}:${t[2]}` : "00:00";
  const iso = new Date(`${day}T${clock}:${t?.[3] ?? "00"}+05:30`);
  if (Number.isNaN(iso.getTime()) || Number(d[2]) > 12 || Number(d[1]) > 31) return null;
  return { day, clock, iso: iso.toISOString() };
}

function toStage(status: string): LeadStage {
  const s = status.toLowerCase();
  if (s.includes("cancel")) return "Lost";
  if (s.includes("booked")) return "Booked";
  if (s.includes("site visit")) return "Site Visit Scheduled";
  if (s.includes("meeting")) return "Qualified";
  return "New Lead";
}

export type MagicBricksResult =
  | { ok: true; lead: Lead; phoneKey: string; primaryUser: string }
  | { ok: false; error: string };

export function toMagicBricksLead(body: unknown, now = new Date()): MagicBricksResult {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Body must be a JSON object." };
  }
  const p = body as Payload;
  const mobile = text(p.mobile, 20).replace(/[^\d+]/g, "");
  if (phoneKey(mobile).length < 10) return { ok: false, error: "mobile is required (10 digits)." };
  const email = text(p.email, 160);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "email is not valid." };

  const countryCode = text(p.countryCode, 5).replace(/\D/g, "") || "91";
  const phone = mobile.startsWith("+") ? mobile : `+${countryCode} ${phoneKey(mobile)}`;
  const nowIso = now.toISOString();
  const submitted = toDateParts(p.submittedDate, p.submittedTime);
  const createdAt = submitted && submitted.iso <= nowIso ? submitted.iso : nowIso;
  const status = text(p.leadStatus, 120);
  const stage = toStage(status);
  const budgetAmount = toAmount(p.budget) || toAmount(p.leadExpectedBudget);
  const extras = (p.additionalProperties && typeof p.additionalProperties === "object" &&
    !Array.isArray(p.additionalProperties) ? p.additionalProperties : {}) as Payload;
  const enquiredFor = text(extras.EnquiredFor, 40);
  const bhkCount = text(extras.NoOfBHK, 10);
  const bhkType = text(p.bhkType, 60) || text(extras.BHKType, 60);
  const project = text(p.project, 160);

  const info: LeadExtraInfo[] = [];
  const add = (label: string, value: string) => {
    if (value && info.length < 60) {
      info.push({ id: `ex-${randomUUID()}`, label, value, addedBy: MAGICBRICKS_ACTOR, addedAt: nowIso });
    }
  };
  add("State", text(p.state, 80));
  add("Location", text(p.location, 160));
  add("Expected budget", toAmount(p.leadExpectedBudget) ? String(toAmount(p.leadExpectedBudget)) : "");
  add("Property", text(p.property, 120));
  add("Property type", text(p.propertyType, 120));
  add("Property sub type", text(p.propertySubType, 120));
  add("BHK type", bhkType);
  add("No. of BHK", bhkCount && bhkCount !== "0" ? bhkCount : "");
  add("Enquired for", enquiredFor);
  add("MagicBricks status", status);
  add("Call recording", /^https?:\/\//i.test(text(p.callRecordingUrl, 500)) ? text(p.callRecordingUrl, 500) : "");
  const booked = toDateParts(p.leadBookedDate, p.leadBookedTime);
  add("Booked on", booked ? `${booked.day} ${booked.clock}` : "");
  add("Secondary user", text(p.secondaryUser, 80));
  add("Campaign", text(p.CampaignName, 160));
  add("Agency", text(p.AgencyName, 160));
  // Any other custom keys MagicBricks adds are kept as-is.
  for (const [key, value] of Object.entries(extras)) {
    if (!["EnquiredFor", "BHKType", "NoOfBHK"].includes(key)) add(text(key, 60), text(value, 300));
  }

  const scheduled = stage === "Site Visit Scheduled" ? toDateParts(p.leadScheduledDate, p.leadScheduleTime) : null;
  const siteVisits: SiteVisit[] = scheduled ? [{
    id: `sv-${randomUUID()}`,
    date: scheduled.day,
    time: scheduled.clock,
    project,
    assignee: "",
    status: "Scheduled",
    createdBy: MAGICBRICKS_ACTOR,
    createdAt: nowIso,
  }] : [];
  const notes = text(p.notes, 2000);
  const requirement = [bhkCount && bhkCount !== "0" ? `${bhkCount}BHK` : "", text(p.propertyType, 60)]
    .filter(Boolean).join(" ");

  const lead: Lead = {
    id: `MB-${randomUUID().slice(0, 8).toUpperCase()}`,
    name: text(p.name) || "MagicBricks lead",
    phone,
    email,
    city: text(p.city, 80),
    source: "MagicBricks",
    subSource: text(p.subsource, 80),
    stage,
    recordStatus: stage === "Booked" ? "Won" : stage === "Lost" ? "Lost" : "Open",
    owner: "",
    createdAt,
    updatedAt: nowIso,
    daysInPipeline: 0,
    followUpState: "None",
    followUpLabel: "No follow-up",
    nextFollowUp: "",
    projectsInterestedIn: project,
    budgetRange: toBudgetRange(budgetAmount),
    budgetAmount,
    buyingTimeline: "",
    authority: "",
    requirementType: requirement,
    channelPartner: text(p.ChannelPartnerName, 160),
    purpose: "End-use",
    properties: [text(p.property, 60), text(p.propertySubType, 60)].filter(Boolean).join(", ") || "Empty",
    siteVisitScheduledOn: scheduled ? `${scheduled.day} ${scheduled.clock} · ${project || "Site visit"}` : "Not scheduled",
    extraInfo: info,
    notes: notes ? [{
      id: `note-${randomUUID()}`,
      author: MAGICBRICKS_ACTOR,
      createdAt: nowIso,
      category: "General",
      content: notes,
    }] : [],
    activities: [{
      id: `act-${randomUUID()}`,
      kind: "stage_change",
      actor: MAGICBRICKS_ACTOR,
      title: `Lead received from MagicBricks${status ? ` (${status})` : ""}`,
      timestamp: nowIso,
    }],
    tasks: [],
    files: [],
    siteVisits,
  };
  return { ok: true, lead, phoneKey: phoneKey(mobile), primaryUser: text(p.primaryUser, 80) };
}

/** A repeat enquiry from a known number: add a note and activity instead of a duplicate lead. */
export function mergeRepeatEnquiry(existing: Lead, incoming: Lead, nowIso: string): Lead {
  const summary = [
    "New MagicBricks enquiry.",
    incoming.projectsInterestedIn && `Project: ${incoming.projectsInterestedIn}.`,
    incoming.budgetAmount ? `Budget: ${incoming.budgetAmount}.` : "",
    incoming.requirementType && `Requirement: ${incoming.requirementType}.`,
    ...incoming.notes.map((n) => n.content),
  ].filter(Boolean).join(" ");
  return {
    ...existing,
    updatedAt: nowIso,
    // Only details that are new or changed; a repeat enquiry usually repeats most of them.
    extraInfo: [
      ...existing.extraInfo,
      ...incoming.extraInfo.filter((item) =>
        !existing.extraInfo.some((old) => old.label === item.label && old.value === item.value)),
    ].slice(-200),
    notes: [{
      id: `note-${randomUUID()}`,
      author: MAGICBRICKS_ACTOR,
      createdAt: nowIso,
      category: "General",
      content: summary.slice(0, 2000),
    }, ...existing.notes],
    activities: [{
      id: `act-${randomUUID()}`,
      kind: "note",
      actor: MAGICBRICKS_ACTOR,
      title: "Repeat enquiry from MagicBricks",
      timestamp: nowIso,
    }, ...existing.activities],
  };
}
