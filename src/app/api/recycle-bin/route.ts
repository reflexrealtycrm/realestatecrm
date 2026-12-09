import type { PoolClient } from "pg";
import { BIN_TYPES, type BinItem, type BinType } from "@/lib/recycle-bin";
import { authorize, jsonError } from "@/server/properties";

const noStore = { "Cache-Control": "private, no-store" };
const PER_TYPE_LIMIT = 200;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Soft-deleted rows in the SQL tables. Names come from this fixed map, never from input.
const SQL_TABLES = {
  property: { table: "propdesk.properties", name: "coalesce(nullif(title, ''), nullif(project, ''), nullif(location, ''), 'Untitled property')" },
  contact: { table: "propdesk.contacts", name: "coalesce(nullif(display_name, ''), nullif(trim(first_name || ' ' || last_name), ''), client_code)" },
  requirement: { table: "propdesk.requirements", name: "coalesce(nullif(client_name, ''), 'Unnamed client')" },
} as const;

type Row = { id: string; name: string; deleted_by: string; deleted_at: Date };

/** Everything deleted, newest first (managers and above: the people who can delete). */
export async function GET(request: Request) {
  const access = await authorize(request, { mutation: false });
  if (access instanceof Response) return access;
  if (!access.isManager) return jsonError("Only a manager can open the Recycle Bin.", 403);

  const leads = access.pool.query<Row>(
    `SELECT id, lead_name AS name, deleted_by_name AS deleted_by, deleted_at
     FROM propdesk.deleted_leads ORDER BY deleted_at DESC LIMIT ${PER_TYPE_LIMIT}`,
  );
  const others = (Object.keys(SQL_TABLES) as (keyof typeof SQL_TABLES)[]).map((type) =>
    access.pool.query<Row>(
      `SELECT id::text, ${SQL_TABLES[type].name} AS name, updated_by AS deleted_by, deleted_at
       FROM ${SQL_TABLES[type].table} WHERE deleted_at IS NOT NULL
       ORDER BY deleted_at DESC LIMIT ${PER_TYPE_LIMIT}`,
    ).then((result) => ({ type, rows: result.rows })),
  );
  const [leadRows, ...otherRows] = await Promise.all([leads, ...others]);
  const toItem = (type: BinType) => (row: Row): BinItem => ({
    type, id: row.id, name: row.name, deletedBy: row.deleted_by, deletedAt: row.deleted_at.toISOString(),
  });
  const items = [
    ...leadRows.rows.map(toItem("lead")),
    ...otherRows.flatMap(({ type, rows }) => rows.map(toItem(type))),
  ].sort((a, b) => b.deletedAt.localeCompare(a.deletedAt));
  return Response.json({ items }, { headers: noStore });
}

/** Restore one item. Body: { type, id }. */
export async function POST(request: Request) {
  const access = await authorize(request, { mutation: true });
  if (access instanceof Response) return access;
  if (!access.isManager) return jsonError("Only a manager can restore deleted items.", 403);
  const body = (await request.json().catch(() => null)) as { type?: unknown; id?: unknown } | null;
  const type = body?.type as BinType;
  const id = body?.id;
  if (!BIN_TYPES.includes(type) || typeof id !== "string" || !id || id.length > 200) {
    return jsonError("Invalid restore request", 400);
  }

  if (type !== "lead") {
    if (!UUID.test(id)) return jsonError("Item not found", 404);
    const result = await access.pool.query(
      `UPDATE ${SQL_TABLES[type].table} SET deleted_at = NULL, updated_by = $2, updated_at = now()
       WHERE id = $1 AND deleted_at IS NOT NULL`,
      [id, access.userName],
    );
    return result.rowCount ? new Response(null, { status: 204 }) : jsonError("Item not found", 404);
  }

  const client: PoolClient = await access.pool.connect();
  try {
    await client.query("BEGIN");
    const lead = await client.query<{ record: { id: string } }>(
      "DELETE FROM propdesk.deleted_leads WHERE id = $1 RETURNING record",
      [id],
    );
    if (!lead.rowCount) {
      await client.query("ROLLBACK");
      return jsonError("Item not found", 404);
    }
    // Skip if a lead with this id is already back in the list (restored twice, or re-created).
    const updated = await client.query(
      `UPDATE propdesk.collections
       SET records = jsonb_build_array($1::jsonb) || records, revision = revision + 1, updated_at = now()
       WHERE name = 'leads' AND NOT records @> jsonb_build_array(jsonb_build_object('id', $2::text))`,
      [JSON.stringify(lead.rows[0].record), id],
    );
    if (!updated.rowCount) {
      await client.query("ROLLBACK");
      return jsonError("A lead with this ID is already in the Leads list.", 409);
    }
    await client.query("COMMIT");
    return new Response(null, { status: 204 });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}
