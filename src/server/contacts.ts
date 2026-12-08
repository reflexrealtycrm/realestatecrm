import type { Pool } from "pg";
import {
  CONTACT_FIELDS,
  type ContactField,
  type ContactInput,
  type ContactListResponse,
  type ContactRecord,
} from "@/lib/contacts";

export const CONTACT_COLUMNS: Record<ContactField, string> = {
  displayName: "display_name",
  firstName: "first_name",
  lastName: "last_name",
  designation: "designation",
  company: "company",
  mobile: "mobile",
  altMobile: "alt_mobile",
  officePhone: "office_phone",
  otherPhone: "other_phone",
  email: "email",
  officeEmail: "office_email",
  altEmail: "alt_email",
  area: "area",
  city: "city",
  state: "state",
  country: "country",
  sourceChannel: "source_channel",
  assignedTo: "assigned_to",
  comments: "comments",
  registrationDate: "registration_date",
};
export const CONTACT_INPUT_COLUMNS = CONTACT_FIELDS.map((f) => CONTACT_COLUMNS[f]);

export function contactValues(c: ContactInput) {
  return CONTACT_FIELDS.map((f) => (f === "registrationDate" ? c[f] || null : c[f]));
}

const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : String(v ?? ""));

export function toContact(row: Record<string, unknown>): ContactRecord {
  const record = Object.fromEntries(
    CONTACT_FIELDS.map((f) => [f, String(row[CONTACT_COLUMNS[f]] ?? "")]),
  ) as ContactInput;
  const reg = row.registration_date;
  record.registrationDate = reg instanceof Date
    ? `${reg.getFullYear()}-${String(reg.getMonth() + 1).padStart(2, "0")}-${String(reg.getDate()).padStart(2, "0")}`
    : "";
  return {
    ...record,
    id: String(row.id),
    clientCode: String(row.client_code),
    createdAt: iso(row.created_at),
    createdBy: String(row.created_by ?? ""),
    updatedAt: iso(row.updated_at),
    updatedBy: String(row.updated_by ?? ""),
  };
}

export type ContactQuery = {
  q: string;
  page: number;
  pageSize: number;
  assignedTo: string;
  source: string;
  codes: string[];
};

export function parseContactQuery(url: URL): ContactQuery {
  const get = (k: string) => url.searchParams.get(k)?.trim() ?? "";
  const pageSize = [10, 25, 50, 100].includes(Number(get("pageSize"))) ? Number(get("pageSize")) : 10;
  const page = Math.min(Math.max(Number.parseInt(get("page"), 10) || 1, 1), 100000);
  const codes = get("codes")
    .split(",")
    .map((c) => c.trim())
    .filter((c) => /^[\w-]{1,40}$/.test(c))
    .slice(0, 50);
  return { q: get("q").slice(0, 100), page, pageSize, assignedTo: get("assignedTo").slice(0, 80), source: get("source").slice(0, 80), codes };
}

const SEARCH = ["client_code", "display_name", "first_name", "last_name", "company", "mobile", "alt_mobile", "office_phone", "email", "alt_email", "city", "area"];

export async function listContacts(pool: Pool, query: ContactQuery): Promise<ContactListResponse> {
  const where: string[] = ["deleted_at IS NULL"];
  const values: unknown[] = [];
  const add = (v: unknown) => `$${values.push(v)}`;
  if (query.codes.length) where.push(`client_code = ANY(${add(query.codes)}::text[])`);
  if (query.q) {
    const term = add(`%${query.q.replace(/[\\%_]/g, (m) => `\\${m}`)}%`);
    where.push(`(${SEARCH.map((c) => `${c} ILIKE ${term}`).join(" OR ")})`);
  }
  if (query.assignedTo) where.push(`assigned_to = ${add(query.assignedTo)}`);
  if (query.source) where.push(`source_channel = ${add(query.source)}`);
  const sqlWhere = `WHERE ${where.join(" AND ")}`;

  const [count, rows, assignees, sources] = await Promise.all([
    pool.query(`SELECT count(*)::int AS n FROM propdesk.contacts ${sqlWhere}`, values),
    pool.query(
      `SELECT * FROM propdesk.contacts ${sqlWhere} ORDER BY created_at DESC, id
       LIMIT ${query.pageSize} OFFSET ${(query.page - 1) * query.pageSize}`,
      values,
    ),
    pool.query("SELECT DISTINCT assigned_to AS v FROM propdesk.contacts WHERE deleted_at IS NULL AND assigned_to <> '' ORDER BY 1 LIMIT 200"),
    pool.query("SELECT DISTINCT source_channel AS v FROM propdesk.contacts WHERE deleted_at IS NULL AND source_channel <> '' ORDER BY 1 LIMIT 200"),
  ]);
  return {
    items: rows.rows.map(toContact),
    total: count.rows[0].n,
    page: query.page,
    pageSize: query.pageSize,
    options: { assignees: assignees.rows.map((r) => r.v), sources: sources.rows.map((r) => r.v) },
  };
}
