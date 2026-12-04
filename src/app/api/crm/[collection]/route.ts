import type { Pool } from "pg";
import { getServerServices } from "@/server/auth.mjs";

const collections = new Set(["leads", "integrations", "calls", "messages", "invoices", "properties"]);

async function authorize(request: Request, context: RouteContext<"/api/crm/[collection]">) {
  const { collection } = await context.params;
  if (!process.env.DATABASE_URL || !collections.has(collection)) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  const { auth, pool } = getServerServices();
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return Response.json({ error: "Sign in required" }, { status: 401 });
  return { collection, pool: pool as Pool, user: session.user };
}

export async function GET(request: Request, context: RouteContext<"/api/crm/[collection]">) {
  const access = await authorize(request, context);
  if (access instanceof Response) return access;
  const result = await access.pool.query(
    "SELECT records, revision FROM propdesk.collections WHERE name = $1",
    [access.collection],
  );
  if (!result.rowCount) return Response.json({ error: "Database setup required" }, { status: 503 });
  const staff = access.collection === "leads"
    ? await access.pool.query<{ name: string }>("SELECT DISTINCT name FROM propdesk_user ORDER BY name")
    : null;
  return Response.json({
    ...result.rows[0],
    user: access.user.name,
    ...(staff && { staff: staff.rows.map(({ name }) => name) }),
  }, {
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function PUT(request: Request, context: RouteContext<"/api/crm/[collection]">) {
  const origin = new URL(process.env.BETTER_AUTH_URL ?? "http://127.0.0.1:3001").origin;
  if (request.headers.get("origin") !== origin) {
    return Response.json({ error: "Invalid request origin" }, { status: 403 });
  }
  const access = await authorize(request, context);
  if (access instanceof Response) return access;
  const data = await request.json().catch(() => null);
  if (!Number.isInteger(data?.revision) || data.revision < 0 ||
      !Array.isArray(data.records) || data.records.length > 10000) {
    return Response.json({ error: "Invalid CRM records" }, { status: 400 });
  }
  const ids = new Set<string>();
  for (const record of data.records) {
    if (!record || typeof record.id !== "string" || !record.id || ids.has(record.id) ||
      (access.collection === "leads" &&
        (!["notes", "tasks", "activities", "extraInfo", "files"].every((key) =>
          Array.isArray(record[key])) || typeof record.name !== "string"))) {
      return Response.json({ error: "Invalid CRM records" }, { status: 400 });
    }
    ids.add(record.id);
  }
  const result = await access.pool.query(
    `UPDATE propdesk.collections
     SET records = $1::jsonb, revision = revision + 1, updated_at = now()
     WHERE name = $2 AND revision = $3 RETURNING revision`,
    [JSON.stringify(data.records), access.collection, data.revision],
  );
  if (!result.rowCount) {
    return Response.json({ error: "Another staff member saved changes. Refresh before editing." }, { status: 409 });
  }
  return Response.json(result.rows[0]);
}
