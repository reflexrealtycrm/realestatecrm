import type { Pool } from "pg";
import { getServerServices, isSeniorRole, normalizeRole } from "@/server/auth.mjs";
import {
  FURNISHINGS,
  PROPERTY_CATEGORIES,
  PROPERTY_FOR,
  PROPERTY_VIEWS,
  type PropertyCategory,
  type PropertyFor,
  type PropertyInput,
  type PropertyListResponse,
  type PropertyRecord,
  type PropertyView,
} from "@/lib/properties";

export type Access = { pool: Pool; userId: string; userName: string; isManager: boolean; isSenior: boolean };

export function jsonError(error: string, status: number) {
  return Response.json({ error }, { status, headers: { "Cache-Control": "private, no-store" } });
}

/** Signed-in staff only. Mutations must also come from the CRM's own origin (CSRF guard). */
export async function authorize(request: Request, { mutation }: { mutation: boolean }): Promise<Access | Response> {
  if (!process.env.DATABASE_URL) return jsonError("This feature needs the database.", 503);
  if (mutation) {
    const origin = new URL(process.env.BETTER_AUTH_URL ?? "http://127.0.0.1:3001").origin;
    if (request.headers.get("origin") !== origin) return jsonError("Invalid request origin", 403);
  }
  const { auth, pool } = getServerServices();
  let session;
  try {
    session = await auth.api.getSession({ headers: request.headers });
  } catch {
    // Usually the database is unreachable (no internet, or it is waking up).
    return jsonError("Can't reach the database. Check your internet connection and try again.", 503);
  }
  if (!session) return jsonError("Sign in required", 401);
  const rawRole = (session.user as { role?: unknown }).role;
  return {
    pool: pool as Pool,
    userId: session.user.id,
    userName: session.user.name,
    isManager: normalizeRole(rawRole) === "manager",
    isSenior: isSeniorRole(rawRole),
  };
}

/** Editable fields and their database columns: the single source for INSERT/UPDATE/SELECT mapping. */
export const FIELD_COLUMNS: Record<keyof PropertyInput, string> = {
  propertyFor: "property_for",
  category: "category",
  subType: "sub_type",
  title: "title",
  project: "project",
  status: "status",
  assignedTo: "assigned_to",
  bhk: "bhk",
  bathrooms: "bathrooms",
  areaSqft: "area_sqft",
  carpetAreaSqft: "carpet_area_sqft",
  terraceArea: "terrace_area",
  plotAreaUnit: "plot_area_unit",
  floorNumber: "floor_number",
  totalFloors: "total_floors",
  wing: "wing",
  unitNumber: "unit_number",
  building: "building",
  furnishing: "furnishing",
  parking: "parking",
  carParkings: "car_parkings",
  facing: "facing",
  price: "price",
  expectedRent: "expected_rent",
  gst: "gst",
  street: "street",
  locality: "locality",
  landmark: "landmark",
  areaName: "area_name",
  city: "city",
  state: "state",
  country: "country",
  location: "location",
  ownerId: "owner_id",
  ownerName: "owner_name",
  brokerId: "broker_id",
  brokerEmail: "broker_email",
  ownerMobile: "owner_mobile",
  ownerEmail: "owner_email",
  sourceChannel: "source_channel",
  brokerFirstName: "broker_first_name",
  brokerMobile: "broker_mobile",
  internalComments: "internal_comments",
  description: "description",
};

const FIELDS = Object.keys(FIELD_COLUMNS) as (keyof PropertyInput)[];

export function propertyWriteFields(property: PropertyInput, includeAssignee: boolean) {
  const fields = includeAssignee ? FIELDS : FIELDS.filter((field) => field !== "assignedTo");
  return { columns: fields.map((field) => FIELD_COLUMNS[field]), values: fields.map((field) => property[field]) };
}

export async function resolvePropertyAssignee(access: Access, id: unknown, legacyName = "") {
  if (!access.isManager) return { id: access.userId, name: access.userName };
  if (id === "" || (id === undefined && !legacyName)) return { id: null, name: "" };
  if (id !== undefined && (typeof id !== "string" || id.length > 100)) {
    return jsonError("Choose a valid staff member.", 400);
  }
  const result = await access.pool.query<{ id: string; name: string }>(
    id === undefined
      ? "SELECT id, name FROM propdesk_user WHERE lower(trim(name)) = lower(trim($1)) LIMIT 2"
      : "SELECT id, name FROM propdesk_user WHERE id = $1",
    [id ?? legacyName],
  );
  return result.rows.length === 1 ? result.rows[0] : jsonError("Choose a staff member with a CRM account.", 400);
}

export function propertyScope(access: Access, params: unknown[]) {
  if (access.isManager) return "TRUE";
  return `deleted_at IS NULL AND assigned_user_id = $${params.push(access.userId)}`;
}

// pg returns bigint/numeric as strings; convert those columns back to numbers.
const NUMERIC_COLUMNS = new Set(["bhk", "price", "expected_rent"]);

export function toRecord(row: Record<string, unknown>): PropertyRecord {
  const fields = Object.fromEntries(FIELDS.map((f) => {
    const column = FIELD_COLUMNS[f];
    const value = row[column];
    return [f, NUMERIC_COLUMNS.has(column) && value !== null ? Number(value) : value];
  })) as PropertyInput;
  const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : null);
  return {
    ...fields,
    id: row.id as string,
    assignedUserId: (row.assigned_user_id as string | null) ?? null,
    propertyCode: row.property_code as string,
    interestedLeadIds: row.interested_lead_ids as string[],
    createdAt: iso(row.created_at) ?? "",
    createdBy: row.created_by as string,
    updatedAt: iso(row.updated_at) ?? "",
    updatedBy: row.updated_by as string,
    deletedAt: iso(row.deleted_at),
  };
}

const VIEW_SQL: Record<PropertyView, string> = {
  all: "deleted_at IS NULL",
  active: "deleted_at IS NULL AND status = 'Active'",
  inactive: "deleted_at IS NULL AND status = 'Inactive'",
  sold: "deleted_at IS NULL AND status = 'Sold'",
  rented: "deleted_at IS NULL AND status = 'Rented'",
  deleted: "deleted_at IS NOT NULL",
};

export type ListQuery = {
  view: PropertyView;
  sort: "recent" | "priceAsc" | "priceDesc";
  category: PropertyCategory | "all";
  q: string;
  page: number;
  pageSize: number;
  leadId: string;
  id: string;
  propertyFor: PropertyFor | "";
  city: string;
  assignedTo: string;
  furnishing: string;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function parseListQuery(url: URL): ListQuery {
  const get = (key: string) => (url.searchParams.get(key) ?? "").trim();
  const pick = <T extends string>(value: string, allowed: readonly T[]) =>
    (allowed.includes(value as T) ? (value as T) : "");
  return {
    view: pick(get("view"), PROPERTY_VIEWS) || "all",
    sort: pick(get("sort"), ["priceAsc", "priceDesc"] as const) || "recent",
    category: pick(get("category"), PROPERTY_CATEGORIES) || "all",
    q: get("q").slice(0, 100),
    page: Math.max(1, Number.parseInt(get("page"), 10) || 1),
    pageSize: Math.min(100, Math.max(1, Number.parseInt(get("pageSize"), 10) || 10)),
    leadId: get("leadId").slice(0, 64),
    id: UUID.test(get("id")) ? get("id") : "",
    propertyFor: pick(get("propertyFor"), PROPERTY_FOR),
    city: get("city").slice(0, 80),
    assignedTo: get("assignedTo").slice(0, 120),
    furnishing: pick(get("furnishing"), FURNISHINGS),
  };
}

const SEARCH_COLUMNS = [
  "property_code", "title", "project", "location", "locality", "area_name", "city", "street", "landmark",
  "building", "unit_number", "sub_type", "owner_id", "owner_mobile", "broker_mobile", "broker_first_name",
];

/**
 * One page of properties plus tab/pill counts and filter options. Search is a
 * case-insensitive substring match over the main text and contact fields.
 */
export async function listProperties(access: Access, query: ListQuery): Promise<PropertyListResponse> {
  const { pool } = access;
  const params: unknown[] = [];
  const scope = propertyScope(access, params);
  const scopeParams = [...params];
  const add = (value: unknown) => {
    params.push(value);
    return `$${params.length}`;
  };
  const filters = [scope];
  if (query.q) {
    const p = add(`%${query.q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
    filters.push(`(${SEARCH_COLUMNS.map((c) => `${c} ILIKE ${p}`).join(" OR ")})`);
  }
  if (query.leadId) filters.push(`interested_lead_ids @> ARRAY[${add(query.leadId)}]::text[]`);
  if (query.id) filters.push(`id = ${add(query.id)}`);
  if (query.propertyFor) filters.push(`property_for = ${add(query.propertyFor)}`);
  if (query.city) filters.push(`city = ${add(query.city)}`);
  if (query.assignedTo) filters.push(`assigned_to = ${add(query.assignedTo)}`);
  if (query.furnishing) filters.push(`furnishing = ${add(query.furnishing)}`);
  const base = filters.join(" AND ");

  const categorySql = query.category === "all" ? "TRUE" : `category = ${add(query.category)}`;
  const viewSql = VIEW_SQL[query.view];

  // Tab counts respect filters + category; category counts respect filters + tab.
  const countsSql = `
    SELECT
      ${PROPERTY_VIEWS.map((v) => `count(*) FILTER (WHERE ${VIEW_SQL[v]} AND ${categorySql}) AS "v_${v}"`).join(",\n      ")},
      count(*) FILTER (WHERE ${viewSql}) AS "c_all",
      ${PROPERTY_CATEGORIES.map((c) => `count(*) FILTER (WHERE ${viewSql} AND category = '${c}') AS "c_${c}"`).join(",\n      ")}
    FROM propdesk.properties WHERE ${base}`;

  const where = `${base} AND ${viewSql} AND ${categorySql}`;
  const pageParams = [...params, query.pageSize, (query.page - 1) * query.pageSize];
  const recentOrder = query.view === "deleted" ? "deleted_at DESC, id" : "created_at DESC, id";
  const order = query.sort === "recent"
    ? recentOrder
    : `coalesce(nullif(price, 0), nullif(expected_rent, 0)) ${query.sort === "priceAsc" ? "ASC" : "DESC"} NULLS LAST, ${recentOrder}`;

  const [counts, total, items, options] = await Promise.all([
    pool.query<Record<string, string>>(countsSql, params),
    pool.query<{ total: string }>(`SELECT count(*) AS total FROM propdesk.properties WHERE ${where}`, params),
    pool.query<Record<string, unknown>>(
      `SELECT * FROM propdesk.properties WHERE ${where} ORDER BY ${order}
       LIMIT $${pageParams.length - 1} OFFSET $${pageParams.length}`,
      pageParams,
    ),
    pool.query<{ kind: string; value: string }>(
      `SELECT 'city' AS kind, city AS value FROM propdesk.properties WHERE ${scope} AND deleted_at IS NULL AND city <> '' GROUP BY city
       UNION ALL
       SELECT 'assignee', assigned_to FROM propdesk.properties WHERE ${scope} AND deleted_at IS NULL AND assigned_to <> '' GROUP BY assigned_to
       ORDER BY 2 LIMIT 1000`,
      scopeParams,
    ),
  ]);
  const c = counts.rows[0];
  return {
    items: items.rows.map(toRecord),
    total: Number(total.rows[0].total),
    page: query.page,
    pageSize: query.pageSize,
    counts: {
      views: Object.fromEntries(PROPERTY_VIEWS.map((v) => [v, Number(c[`v_${v}`])])) as Record<PropertyView, number>,
      categories: {
        all: Number(c.c_all),
        ...Object.fromEntries(PROPERTY_CATEGORIES.map((cat) => [cat, Number(c[`c_${cat}`])])),
      } as Record<"all" | PropertyCategory, number>,
    },
    options: {
      cities: options.rows.filter((r) => r.kind === "city").map((r) => r.value),
      assignees: options.rows.filter((r) => r.kind === "assignee").map((r) => r.value),
    },
  };
}
