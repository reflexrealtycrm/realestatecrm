import { isTeamName } from "@/lib/team";
import type { Pool } from "pg";
import { getServerServices, normalizeRole } from "@/server/auth.mjs";

type LeadRecord = { id: string; owner?: unknown };
type Placement = { id: string; beforeId: string | null };

const collections = new Set(["leads", "integrations", "calls", "messages", "invoices", "properties"]);

async function authorize(request: Request, context: RouteContext<"/api/crm/[collection]">) {
  const { collection } = await context.params;
  if (!process.env.DATABASE_URL || !collections.has(collection)) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  const { auth, pool } = getServerServices();
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return Response.json({ error: "Sign in required" }, { status: 401 });
  const rawRole = (session.user as { role?: unknown }).role;
  const role = normalizeRole(rawRole);
  if (collection === "properties" && role !== "manager") {
    return Response.json({ error: "Use the assigned property inventory." }, { status: 403 });
  }
  return {
    collection, pool: pool as Pool, user: session.user, role,
    rawRole: typeof rawRole === "string" ? rawRole : null,
  };
}

/** Sales staff only ever see, and may only save, leads they own. */
function isOwnLead(record: LeadRecord, userName: string) {
  return record.owner === userName;
}

export async function GET(request: Request, context: RouteContext<"/api/crm/[collection]">) {
  const access = await authorize(request, context);
  if (access instanceof Response) return access;
  const result = await access.pool.query(
    "SELECT records, revision FROM propdesk.collections WHERE name = $1",
    [access.collection],
  );
  if (!result.rowCount) return Response.json({ error: "Database setup required" }, { status: 503 });
  const row = result.rows[0] as { records: LeadRecord[]; revision: number };
  const isLeads = access.collection === "leads";
  const staff = isLeads
    ? await access.pool.query<{ name: string; role: string | null; team: string | null }>(
      "SELECT DISTINCT name, role, to_jsonb(u)->>'team' AS team FROM propdesk_user u ORDER BY name",
    )
    : null;
  const payload = {
    revision: row.revision,
    records: isLeads && access.role === "sales"
      ? row.records.filter((record) => isOwnLead(record, access.user.name))
      : row.records,
    user: access.user.name,
    role: access.role,
    ...(staff && {
      staffTeams: staff.rows.flatMap(({ name, team }) =>
        isTeamName(team) && (access.role === "manager" || name === access.user.name) ? [{ name, team }] : [],
      ),
      staff: staff.rows.map(({ name }) => name),
      salesStaff: staff.rows.filter(({ role }) => normalizeRole(role) === "sales").map(({ name }) => name),
    }),
  };
  const headers = { "Cache-Control": "private, no-store" };
  if (!isLeads) return Response.json(payload, { headers });

  // Large lead lists must also remain readable after a revision conflict.
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  let offset = 0;
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      const end = Math.min(offset + 64 * 1024, bytes.length);
      controller.enqueue(bytes.subarray(offset, end));
      offset = end;
      if (offset === bytes.length) controller.close();
    },
  });
  return new Response(body, { headers: { ...headers, "Content-Type": "application/json" } });
}

const invalidRecords = () => Response.json({ error: "Invalid CRM records" }, { status: 400 });
const forbiddenLead = () => Response.json({ error: "Only a manager can take over leads." }, { status: 403 });

export function PUT(request: Request, context: RouteContext<"/api/crm/[collection]">) {
  return saveCollection(request, context, false);
}

export function PATCH(request: Request, context: RouteContext<"/api/crm/[collection]">) {
  return saveCollection(request, context, true);
}

async function saveCollection(
  request: Request,
  context: RouteContext<"/api/crm/[collection]">,
  patch: boolean,
) {
  const origin = new URL(process.env.BETTER_AUTH_URL ?? "http://127.0.0.1:3001").origin;
  if (request.headers.get("origin") !== origin) {
    return Response.json({ error: "Invalid request origin" }, { status: 403 });
  }
  const access = await authorize(request, context);
  if (access instanceof Response) return access;
  if (patch && access.collection !== "leads") return new Response(null, { status: 405 });
  const data = await request.json().catch(() => null);
  if (!Number.isInteger(data?.revision) || data.revision < 0 ||
      !Array.isArray(data.records) || data.records.length > 10000) {
    return invalidRecords();
  }
  const ids = new Set<string>();
  for (const record of data.records) {
    if (!record || typeof record.id !== "string" || !record.id || ids.has(record.id) ||
      (access.collection === "leads" &&
        (!["notes", "tasks", "activities", "extraInfo", "files"].every((key) =>
          Array.isArray(record[key])) || typeof record.name !== "string"))) {
      return invalidRecords();
    }
    ids.add(record.id);
  }
  const removedIds = new Set<string>();
  const placements: Placement[] = [];
  const placedIds = new Set<string>();
  if (patch) {
    if (!Array.isArray(data.removedIds) || data.removedIds.length > 10000 ||
        !Array.isArray(data.placements) || data.placements.length > 10000) return invalidRecords();
    for (const id of data.removedIds) {
      if (typeof id !== "string" || !id || ids.has(id) || removedIds.has(id)) return invalidRecords();
      removedIds.add(id);
    }
    for (const placement of data.placements) {
      if (!placement || typeof placement.id !== "string" || !placement.id ||
          (placement.beforeId !== null && (typeof placement.beforeId !== "string" || !placement.beforeId)) ||
          placement.beforeId === placement.id || placedIds.has(placement.id) || removedIds.has(placement.id)) {
        return invalidRecords();
      }
      placedIds.add(placement.id);
      placements.push({ id: placement.id, beforeId: placement.beforeId });
    }
  }

  const conflict = () =>
    Response.json({ error: "Another staff member saved changes. Refresh before editing." }, { status: 409 });

  // Turning integrations on or off is a manager decision; the Settings tab is hidden from sales too.
  if (access.collection === "integrations" && access.role !== "manager") {
    return Response.json({ error: "Only a manager can change integrations." }, { status: 403 });
  }

  if (access.collection !== "leads") {
    const result = await access.pool.query(
      `UPDATE propdesk.collections
       SET records = $1::jsonb, revision = revision + 1, updated_at = now()
       WHERE name = $2 AND revision = $3 RETURNING revision`,
      [JSON.stringify(data.records), access.collection, data.revision],
    );
    return result.rowCount ? Response.json(result.rows[0]) : conflict();
  }

  // Serialize changes with the original saves, imports and integration writers.
  const userName = access.user.name;
  const isManager = access.role === "manager";
  const submitted = data.records as LeadRecord[];
  if (!isManager && submitted.some((record) => !isOwnLead(record, userName))) {
    return Response.json({ error: "Only a manager can assign leads to other staff." }, { status: 403 });
  }
  const client = await access.pool.connect();
  try {
    await client.query("BEGIN");
    const current = await client.query<{ records: LeadRecord[]; revision: number }>(
      "SELECT records, revision FROM propdesk.collections WHERE name = 'leads' FOR UPDATE",
    );
    const row = current.rows[0];
    if (!row || row.revision !== data.revision) {
      await client.query("ROLLBACK");
      return conflict();
    }
    const visible = isManager ? row.records : row.records.filter((r) => isOwnLead(r, userName));
    const others = isManager ? [] : row.records.filter((r) => !isOwnLead(r, userName));
    const otherIds = new Set(others.map((record) => record.id));
    if (submitted.some((record) => otherIds.has(record.id)) ||
        [...removedIds, ...placedIds].some((id) => otherIds.has(id))) {
      await client.query("ROLLBACK");
      return forbiddenLead();
    }

    const removed = visible.filter((record) => patch ? removedIds.has(record.id) : !ids.has(record.id));
    let order: string[] | null = null;
    if (patch) {
      const currentIds = new Set(row.records.map(({ id }) => id));
      const allowedIds = new Set(visible.filter(({ id }) => !removedIds.has(id)).map(({ id }) => id));
      for (const id of ids) allowedIds.add(id);
      if (submitted.some(({ id }) => !currentIds.has(id) && !placedIds.has(id)) ||
          placements.some(({ id, beforeId }) => !allowedIds.has(id) || (beforeId !== null && !allowedIds.has(beforeId))) ||
          row.records.length - removed.length + submitted.filter(({ id }) => !currentIds.has(id)).length > 10000) {
        await client.query("ROLLBACK");
        return invalidRecords();
      }
      if (placements.length) {
        order = row.records.filter(({ id }) => !removedIds.has(id)).map(({ id }) => id);
        for (const { id } of submitted) if (!currentIds.has(id)) order.push(id);
        for (const { id, beforeId } of placements) {
          order.splice(order.indexOf(id), 1);
          order.splice(beforeId === null ? order.length : order.indexOf(beforeId), 0, id);
        }
      }
    } else if (submitted.length + others.length > 10000) {
      await client.query("ROLLBACK");
      return invalidRecords();
    }
    if (removed.length) {
      await client.query(
        `INSERT INTO propdesk.deleted_leads
           (id, record, lead_name, owner, deleted_by_id, deleted_by_name, deleted_by_role)
         SELECT r->>'id', r, coalesce(r->>'name', ''), r->>'owner', $2, $3, $4
         FROM jsonb_array_elements($1::jsonb) AS r
         ON CONFLICT (id) DO UPDATE SET record = EXCLUDED.record, lead_name = EXCLUDED.lead_name,
           owner = EXCLUDED.owner, deleted_by_id = EXCLUDED.deleted_by_id,
           deleted_by_name = EXCLUDED.deleted_by_name, deleted_by_role = EXCLUDED.deleted_by_role,
           deleted_at = now(), reviewed_at = NULL`,
        [JSON.stringify(removed), access.user.id, userName, access.rawRole],
      );
    }
    const updated = patch
      ? await client.query(
        `WITH current_records AS (
           SELECT entry.record, entry.record->>'id' AS id, entry.position
           FROM propdesk.collections,
                jsonb_array_elements(records) WITH ORDINALITY AS entry(record, position)
           WHERE name = 'leads'
         ), changes AS (
           SELECT record, record->>'id' AS id FROM jsonb_array_elements($1::jsonb) AS record
         ), final_order AS (
           SELECT id, position FROM unnest($3::text[]) WITH ORDINALITY AS ids(id, position)
           UNION ALL
           SELECT id, position FROM current_records WHERE $3 IS NULL AND NOT (id = ANY($2::text[]))
         )
         UPDATE propdesk.collections
         SET records = (
           SELECT coalesce(jsonb_agg(coalesce(changes.record, current_records.record) ORDER BY final_order.position), '[]'::jsonb)
           FROM final_order
           LEFT JOIN current_records USING (id)
           LEFT JOIN changes USING (id)
         ), revision = revision + 1, updated_at = now()
         WHERE name = 'leads' RETURNING revision`,
        [JSON.stringify(submitted), [...removedIds], order],
      )
      : await client.query(
        `UPDATE propdesk.collections
         SET records = $1::jsonb, revision = revision + 1, updated_at = now()
         WHERE name = 'leads' RETURNING revision`,
        [JSON.stringify([...submitted, ...others])],
      );
    await client.query("COMMIT");
    return Response.json(updated.rows[0]);
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}
