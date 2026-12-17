import type { Pool } from "pg";
import { propertyScope, type Access } from "@/server/properties";

/**
 * Read-only lookups the AI assistant may call. Each one runs a fixed, parameterized query,
 * so the model never writes SQL. Phone numbers and email addresses are never returned:
 * results are sent to the AI provider.
 */

type Args = Record<string, unknown>;
type LeadJson = Record<string, unknown>;

const MAX_LIST = 20;
const IST = "Asia/Kolkata";

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const lower = (v: unknown) => str(v).toLowerCase();
const limitOf = (v: unknown) => Math.min(MAX_LIST, Math.max(1, Number.isFinite(Number(v)) ? Math.floor(Number(v)) : 10));
const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v);

/** Calendar date (YYYY-MM-DD) in India time, which is what staff mean by "today". */
export function istDate(value: Date | string) {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", { timeZone: IST, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

const S = (description: string) => ({ type: "STRING", description });
const DATE = (description: string) => S(`${description} Format YYYY-MM-DD, India time.`);

const LEAD_FILTERS = {
  createdFrom: DATE("Only leads created on or after this date."),
  createdTo: DATE("Only leads created on or before this date."),
  stage: S("Exact pipeline stage, e.g. New Lead, Attempted Contact (RNR), Follow Up / Callback, Qualified, Site Visit Scheduled, Rescheduled, Site Visit Completed, Negotiation, Booked, Lost."),
  status: S("Record status: Open, Won or Lost."),
  source: S("Lead source, e.g. Facebook, Google Ads, Walk-in."),
  owner: S("Name of the staff member who owns the lead."),
  city: S("City of the lead."),
  followUp: S("Follow-up state: Overdue, Today, Upcoming or None."),
  search: S("Text to find in the lead's name, project or notes."),
};

const PROPERTY_FILTERS = {
  status: S("Property status: Active, Sold or Inactive."),
  category: S("Residential or Commercial."),
  propertyFor: S("Sale or Rent (some older listings have neither)."),
  bhk: S("Bedrooms, e.g. 2 or 2 BHK."),
  city: S("City."),
  locality: S("Locality or area name."),
  project: S("Project or building name."),
  search: S("Text to find in title, project, locality or code."),
};

const REQUIREMENT_FILTERS = {
  purpose: S("Buy or Rent."),
  category: S("Residential or Commercial."),
  status: S("Requirement status, e.g. Active."),
  assignedTo: S("Staff member it is assigned to."),
  city: S("City."),
  search: S("Text to find in client name, areas, projects or code."),
};

/** Gemini function declarations for the tools below. */
export const TOOL_DECLARATIONS = [
  {
    name: "count_leads",
    description: "Count leads matching filters, optionally grouped. Use for 'how many' questions about leads.",
    parameters: {
      type: "OBJECT",
      properties: { ...LEAD_FILTERS, groupBy: S("Optional: stage, status, source, owner, city, followUp or createdDate.") },
    },
  },
  {
    name: "list_leads",
    description: "List matching leads (newest first) with stage, owner, budget, project and latest note. No phone or email.",
    parameters: { type: "OBJECT", properties: { ...LEAD_FILTERS, limit: { type: "INTEGER", description: "1-20, default 10." } } },
  },
  {
    name: "count_properties",
    description: "Count properties in the inventory matching filters, optionally grouped.",
    parameters: {
      type: "OBJECT",
      properties: { ...PROPERTY_FILTERS, groupBy: S("Optional: status, category, propertyFor, bhk, city, locality, project or assignedTo.") },
    },
  },
  {
    name: "list_properties",
    description: "List matching properties with code, title, project, BHK, price, area, locality and status.",
    parameters: { type: "OBJECT", properties: { ...PROPERTY_FILTERS, limit: { type: "INTEGER", description: "1-20, default 10." } } },
  },
  {
    name: "count_requirements",
    description: "Count client requirements (what clients want to buy or rent), optionally grouped.",
    parameters: {
      type: "OBJECT",
      properties: { ...REQUIREMENT_FILTERS, groupBy: S("Optional: purpose, category, status, assignedTo, city or propertyType.") },
    },
  },
  {
    name: "list_requirements",
    description: "List matching client requirements with budget, BHK, areas and status. No phone or email.",
    parameters: { type: "OBJECT", properties: { ...REQUIREMENT_FILTERS, limit: { type: "INTEGER", description: "1-20, default 10." } } },
  },
  {
    name: "count_contacts",
    description: "Count contacts (clients), optionally filtered by city or name and grouped by city or assignedTo.",
    parameters: {
      type: "OBJECT",
      properties: { city: S("City."), search: S("Text in the contact's name or company."), groupBy: S("Optional: city or assignedTo.") },
    },
  },
];

// ---------- Leads (stored as one JSON array) ----------

async function loadLeads(access: Access): Promise<LeadJson[]> {
  const result = await access.pool.query<{ records: LeadJson[] }>(
    "SELECT records FROM propdesk.collections WHERE name = 'leads'",
  );
  const all = result.rows[0]?.records ?? [];
  // Same rule as the leads API: sales staff only see their own leads.
  return access.isManager ? all : all.filter((lead) => lead.owner === access.userName);
}

function leadMatches(lead: LeadJson, a: Args) {
  const created = istDate(str(lead.createdAt));
  const from = str(a.createdFrom);
  const to = str(a.createdTo);
  if (isDate(from) && created < from) return false;
  if (isDate(to) && created > to) return false;
  const eq: [string, string][] = [["stage", "stage"], ["status", "recordStatus"], ["source", "source"], ["owner", "owner"], ["city", "city"], ["followUp", "followUpState"]];
  for (const [arg, field] of eq) {
    if (lower(a[arg]) && lower(lead[field]) !== lower(a[arg])) return false;
  }
  const q = lower(a.search);
  if (q) {
    const notes = Array.isArray(lead.notes) ? lead.notes.map((n) => str((n as LeadJson).content)).join(" ") : "";
    const hay = [lead.name, lead.projectsInterestedIn, lead.properties, notes].map(lower).join(" ");
    if (!hay.includes(q)) return false;
  }
  return true;
}

const LEAD_GROUP_FIELDS: Record<string, (lead: LeadJson) => string> = {
  stage: (l) => str(l.stage),
  status: (l) => str(l.recordStatus),
  source: (l) => str(l.source),
  owner: (l) => str(l.owner),
  city: (l) => str(l.city),
  followUp: (l) => str(l.followUpState),
  createdDate: (l) => istDate(str(l.createdAt)),
};

function group<T>(items: T[], key: (item: T) => string) {
  const counts = new Map<string, number>();
  for (const item of items) {
    const k = key(item) || "(blank)";
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  return [...counts.entries()].sort((x, y) => y[1] - x[1]).slice(0, 40).map(([value, count]) => ({ value, count }));
}

async function countLeads(access: Access, a: Args) {
  const leads = (await loadLeads(access)).filter((l) => leadMatches(l, a));
  const by = LEAD_GROUP_FIELDS[str(a.groupBy)];
  return { total: leads.length, ...(by && { groups: group(leads, by) }) };
}

async function listLeads(access: Access, a: Args) {
  const leads = (await loadLeads(access))
    .filter((l) => leadMatches(l, a))
    .sort((x, y) => str(y.createdAt).localeCompare(str(x.createdAt)));
  return {
    total: leads.length,
    leads: leads.slice(0, limitOf(a.limit)).map((l) => {
      const notes = Array.isArray(l.notes) ? (l.notes as LeadJson[]) : [];
      return {
        id: l.id, name: l.name, stage: l.stage, status: l.recordStatus, source: l.source, owner: l.owner,
        city: l.city, budget: l.budgetRange || null, project: l.projectsInterestedIn || null,
        created: istDate(str(l.createdAt)), followUp: l.followUpState, nextFollowUp: l.nextFollowUp || null,
        siteVisit: l.siteVisitScheduledOn, latestNote: str(notes.at(-1)?.content).slice(0, 200) || null,
      };
    }),
  };
}

// ---------- SQL tables ----------

type Where = { clauses: string[]; values: unknown[] };

function addEq(w: Where, column: string, value: unknown) {
  if (!str(value)) return;
  w.values.push(str(value));
  w.clauses.push(`lower(${column}) = lower($${w.values.length})`);
}

function addLike(w: Where, columns: string[], value: unknown) {
  if (!str(value)) return;
  w.values.push(`%${str(value).replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
  const n = w.values.length;
  w.clauses.push(`(${columns.map((c) => `${c} ILIKE $${n}`).join(" OR ")})`);
}

const whereSql = (w: Where) => (w.clauses.length ? `AND ${w.clauses.join(" AND ")}` : "");

async function countBy(pool: Pool, table: string, w: Where, groupColumn: string | undefined) {
  const base = `FROM propdesk.${table} WHERE deleted_at IS NULL ${whereSql(w)}`;
  const total = await pool.query<{ n: string }>(`SELECT count(*) n ${base}`, w.values);
  const groups = groupColumn
    ? (await pool.query<{ value: string | null; count: string }>(
      `SELECT ${groupColumn}::text AS value, count(*) AS count ${base} GROUP BY 1 ORDER BY 2 DESC LIMIT 40`,
      w.values,
    )).rows.map((r) => ({ value: r.value || "(blank)", count: Number(r.count) }))
    : undefined;
  return { total: Number(total.rows[0].n), ...(groups && { groups }) };
}

function propertyWhere(access: Access, a: Args): Where {
  const w: Where = { clauses: [], values: [] };
  w.clauses.push(propertyScope(access, w.values));
  addEq(w, "status", a.status);
  addEq(w, "category", a.category);
  addEq(w, "property_for", a.propertyFor);
  addEq(w, "city", a.city);
  addEq(w, "bhk::text", str(a.bhk).replace(/\s*bhk/i, ""));
  addLike(w, ["locality", "area_name", "location"], a.locality);
  addLike(w, ["project", "building"], a.project);
  addLike(w, ["title", "project", "locality", "property_code", "building"], a.search);
  return w;
}

const PROPERTY_GROUPS: Record<string, string> = {
  status: "status", category: "category", propertyFor: "property_for", bhk: "bhk", city: "city",
  locality: "locality", project: "project", assignedTo: "assigned_to",
};

async function listProperties(access: Access, a: Args) {
  const w = propertyWhere(access, a);
  w.values.push(limitOf(a.limit));
  const rows = await access.pool.query(
    `SELECT property_code AS code, title, project, property_for AS "for", category, sub_type AS type, bhk,
            price, expected_rent AS rent, area_sqft AS "areaSqft", locality, city, status, assigned_to AS "assignedTo"
     FROM propdesk.properties WHERE deleted_at IS NULL ${whereSql(w)}
     ORDER BY created_at DESC LIMIT $${w.values.length}`,
    w.values,
  );
  return { properties: rows.rows };
}

function requirementWhere(a: Args): Where {
  const w: Where = { clauses: [], values: [] };
  addEq(w, "purpose", a.purpose);
  addEq(w, "category", a.category);
  addEq(w, "status", a.status);
  addEq(w, "assigned_to", a.assignedTo);
  addEq(w, "city", a.city);
  addLike(w, ["client_name", "areas", "preferred_projects", "enquiry_code", "locality"], a.search);
  return w;
}

const REQUIREMENT_GROUPS: Record<string, string> = {
  purpose: "purpose", category: "category", status: "status", assignedTo: "assigned_to", city: "city", propertyType: "property_type",
};

async function listRequirements(pool: Pool, a: Args) {
  const w = requirementWhere(a);
  w.values.push(limitOf(a.limit));
  const rows = await pool.query(
    `SELECT enquiry_code AS code, client_name AS client, purpose, category, property_type AS type, beds,
            budget_min AS "budgetMin", budget_max AS "budgetMax", areas, city, status, assigned_to AS "assignedTo",
            to_char(created_at AT TIME ZONE '${IST}', 'YYYY-MM-DD') AS created
     FROM propdesk.requirements WHERE deleted_at IS NULL ${whereSql(w)}
     ORDER BY created_at DESC LIMIT $${w.values.length}`,
    w.values,
  );
  return { requirements: rows.rows };
}

function contactWhere(a: Args): Where {
  const w: Where = { clauses: [], values: [] };
  addEq(w, "city", a.city);
  addLike(w, ["display_name", "company"], a.search);
  return w;
}

/** Runs one tool call. Unknown tools and failures come back as { error } for the model to explain. */
export async function runTool(access: Access, name: string, args: Args): Promise<unknown> {
  try {
    return await runToolOnce(access, name, args);
  } catch {
    // One retry: the first query after the database wakes from sleep can time out.
  }
  try {
    return await runToolOnce(access, name, args);
  } catch (error) {
    console.error("Assistant tool failed:", name, error instanceof Error ? error.message : "unknown error");
    return { error: "That lookup failed." };
  }
}

async function runToolOnce(access: Access, name: string, args: Args): Promise<unknown> {
  {
    switch (name) {
      case "count_leads": return await countLeads(access, args);
      case "list_leads": return await listLeads(access, args);
      case "count_properties": return await countBy(access.pool, "properties", propertyWhere(access, args), PROPERTY_GROUPS[str(args.groupBy)]);
      case "list_properties": return await listProperties(access, args);
      case "count_requirements": return await countBy(access.pool, "requirements", requirementWhere(args), REQUIREMENT_GROUPS[str(args.groupBy)]);
      case "list_requirements": return await listRequirements(access.pool, args);
      case "count_contacts": return await countBy(access.pool, "contacts", contactWhere(args), { city: "city", assignedTo: "assigned_to" }[str(args.groupBy)]);
      default: return { error: `Unknown tool ${name}` };
    }
  }
}
