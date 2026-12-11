import type { Pool } from "pg";
import type { RequirementInput, RequirementListResponse, RequirementRecord } from "@/lib/requirements";

/** Editable columns, in RequirementInput key order. */
export const REQUIREMENT_INPUT_COLUMNS: Record<keyof RequirementInput, string> = {
  purpose: "purpose", category: "category", propertyType: "property_type", clientName: "client_name",
  mobile: "mobile", email: "email", contactCode: "contact_code", beds: "beds", budgetMin: "budget_min",
  budgetMax: "budget_max", areas: "areas", city: "city", status: "status", assignedTo: "assigned_to",
  source: "source", comments: "comments",
};
const INPUT_KEYS = Object.keys(REQUIREMENT_INPUT_COLUMNS) as (keyof RequirementInput)[];
export const REQUIREMENT_COLUMN_LIST = INPUT_KEYS.map((k) => REQUIREMENT_INPUT_COLUMNS[k]);

export function requirementValues(input: RequirementInput) {
  return INPUT_KEYS.map((k) => (k === "contactCode" ? input[k] || null : input[k]));
}

/** Stage follows status so the old CRM's Stage column stays meaningful. */
export function stageFor(status: string) {
  return status === "Won" ? "Closed-Won" : status === "Dead" ? "Closed-Dead" : "New";
}

const num = (v: unknown) => (v == null ? null : Number(v));
const str = (v: unknown) => String(v ?? "");
const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : str(v));

export function toRequirement(r: Record<string, unknown>): RequirementRecord {
  return {
    id: str(r.id),
    enquiryCode: str(r.enquiry_code),
    purpose: r.purpose === "Rent" ? "Rent" : "Buy",
    category: r.category === "Commercial" ? "Commercial" : "Residential",
    propertyType: str(r.property_type),
    clientName: str(r.client_name),
    mobile: str(r.mobile),
    altMobile: str(r.alt_mobile),
    email: str(r.email),
    contactCode: str(r.contact_code),
    beds: str(r.beds),
    budgetMin: num(r.budget_min),
    budgetMax: num(r.budget_max),
    areaMin: num(r.area_min),
    areaMax: num(r.area_max),
    areas: str(r.areas),
    locality: str(r.locality),
    city: str(r.city),
    preferredProjects: str(r.preferred_projects),
    furniture: str(r.furniture),
    stage: str(r.stage),
    status: str(r.status),
    assignedTo: str(r.assigned_to),
    source: str(r.source),
    comments: str(r.comments),
    createdAt: iso(r.created_at),
    updatedAt: iso(r.updated_at),
  };
}

export type RequirementQuery = {
  q: string;
  page: number;
  pageSize: number;
  purpose: "" | "Buy" | "Rent";
  category: "" | "Residential" | "Commercial";
  status: string;
  assignedTo: string;
  beds: string;
  contactCode: string;
};

export function parseRequirementQuery(url: URL): RequirementQuery {
  const get = (k: string) => url.searchParams.get(k)?.trim() ?? "";
  const pageSize = [10, 25, 50, 100].includes(Number(get("pageSize"))) ? Number(get("pageSize")) : 25;
  const page = Math.min(Math.max(Number.parseInt(get("page"), 10) || 1, 1), 100000);
  const purpose = get("purpose");
  const category = get("category");
  const contactCode = get("contactCode");
  return {
    q: get("q").slice(0, 100),
    page,
    pageSize,
    purpose: purpose === "Buy" || purpose === "Rent" ? purpose : "",
    category: category === "Residential" || category === "Commercial" ? category : "",
    status: get("status").slice(0, 40),
    assignedTo: get("assignedTo").slice(0, 1000),
    beds: /^\d{1,2}$/.test(get("beds")) ? get("beds") : "",
    contactCode: /^[\w-]{1,40}$/.test(contactCode) ? contactCode : "",
  };
}

const SEARCH = ["enquiry_code", "client_name", "mobile", "alt_mobile", "email", "areas", "locality", "preferred_projects", "comments"];

export async function listRequirements(pool: Pool, query: RequirementQuery): Promise<RequirementListResponse> {
  const where: string[] = ["deleted_at IS NULL"];
  const values: unknown[] = [];
  const add = (v: unknown) => `$${values.push(v)}`;
  if (query.contactCode) where.push(`contact_code = ${add(query.contactCode)}`);
  if (query.purpose) where.push(`purpose = ${add(query.purpose)}`);
  if (query.category) where.push(`category = ${add(query.category)}`);
  if (query.status) where.push(`status = ${add(query.status)}`);
  if (query.assignedTo) where.push(`regexp_split_to_array(btrim(assigned_to), '[[:space:]]*,[[:space:]]*') && ${add(query.assignedTo.split(",").map((name) => name.trim()).filter(Boolean))}::text[]`);
  // Beds is stored as the old CRM's list, e.g. "2,3".
  if (query.beds) where.push(`${add(query.beds)} = ANY(string_to_array(replace(beds, ' ', ''), ','))`);
  if (query.q) {
    const term = add(`%${query.q.replace(/[\\%_]/g, (m) => `\\${m}`)}%`);
    where.push(`(${SEARCH.map((c) => `${c} ILIKE ${term}`).join(" OR ")})`);
  }
  const sqlWhere = `WHERE ${where.join(" AND ")}`;

  const [count, rows, assignees, statuses] = await Promise.all([
    pool.query(`SELECT count(*)::int AS n FROM propdesk.requirements ${sqlWhere}`, values),
    pool.query(
      `SELECT * FROM propdesk.requirements ${sqlWhere} ORDER BY created_at DESC, id
       LIMIT ${query.pageSize} OFFSET ${(query.page - 1) * query.pageSize}`,
      values,
    ),
    pool.query("SELECT DISTINCT btrim(person) AS v FROM propdesk.requirements CROSS JOIN LATERAL unnest(string_to_array(assigned_to, ',')) AS people(person) WHERE deleted_at IS NULL AND btrim(person) <> '' ORDER BY 1 LIMIT 200"),
    pool.query("SELECT DISTINCT status AS v FROM propdesk.requirements WHERE deleted_at IS NULL AND status <> '' ORDER BY 1 LIMIT 50"),
  ]);
  return {
    items: rows.rows.map(toRequirement),
    total: count.rows[0].n,
    page: query.page,
    pageSize: query.pageSize,
    options: { assignees: assignees.rows.map((r) => r.v), statuses: statuses.rows.map((r) => r.v) },
  };
}
