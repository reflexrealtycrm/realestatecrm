import { PROPERTY_STATUSES, validatePropertyInput, type PropertyStatus } from "@/lib/properties";
import { authorize, jsonError, propertyScope, propertyWriteFields, resolvePropertyAssignee, toRecord } from "@/server/properties";

const noStore = { "Cache-Control": "private, no-store" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * PATCH body, one of:
 * - { property: PropertyInput }      full edit (any staff)
 * - { status: "Active" | ... }       quick status change (any staff)
 * - { interestedLeadIds: string[] }  lead links (any staff)
 * - { restore: true }                undo a delete (managers only)
 */
export async function PATCH(request: Request, context: RouteContext<"/api/properties/[id]">) {
  const access = await authorize(request, { mutation: true });
  if (access instanceof Response) return access;
  const { id } = await context.params;
  if (!UUID.test(id)) return jsonError("Property not found", 404);
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError("Invalid request", 400);

  let sql: string;
  let values: unknown[];
  if ("property" in body) {
    const parsed = validatePropertyInput(body.property);
    if (!parsed.ok) return jsonError(parsed.error, 400);
    const assigneeId = (body.property as { assignedUserId?: unknown }).assignedUserId;
    if (assigneeId !== undefined && !access.isManager) return jsonError("Only a manager can assign properties.", 403);
    const assignee = assigneeId === undefined ? null : await resolvePropertyAssignee(access, assigneeId);
    if (assignee instanceof Response) return assignee;
    const fields = propertyWriteFields(
      assignee ? { ...parsed.value, assignedTo: assignee.name } : parsed.value,
      assignee !== null,
    );
    const columns = assignee ? [...fields.columns, "assigned_user_id"] : fields.columns;
    values = [id, access.userName, ...fields.values, ...(assignee ? [assignee.id] : [])];
    sql = `UPDATE propdesk.properties SET ${columns.map((c, i) => `${c} = $${i + 3}`).join(", ")},
      updated_by = $2, updated_at = now() WHERE id = $1 AND deleted_at IS NULL`;
  } else if ("status" in body) {
    if (!PROPERTY_STATUSES.includes(body.status as PropertyStatus)) return jsonError("Choose a valid status.", 400);
    sql = "UPDATE propdesk.properties SET status = CASE WHEN property_for = 'Rent' AND $2 = 'Sold' THEN 'Rented' WHEN property_for = 'Sale' AND $2 = 'Rented' THEN 'Sold' ELSE $2 END, updated_by = $3, updated_at = now() WHERE id = $1 AND deleted_at IS NULL";
    values = [id, body.status, access.userName];
  } else if ("interestedLeadIds" in body) {
    const ids = body.interestedLeadIds;
    if (!Array.isArray(ids) || ids.length > 200 ||
      !ids.every((x) => typeof x === "string" && x.length > 0 && x.length <= 64)) {
      return jsonError("Invalid lead list.", 400);
    }
    sql = "UPDATE propdesk.properties SET interested_lead_ids = $2, updated_by = $3, updated_at = now() WHERE id = $1 AND deleted_at IS NULL";
    values = [id, [...new Set(ids as string[])], access.userName];
  } else if (body.restore === true) {
    if (!access.isManager) return jsonError("Only a manager can restore properties.", 403);
    sql = "UPDATE propdesk.properties SET deleted_at = NULL, updated_by = $2, updated_at = now() WHERE id = $1 AND deleted_at IS NOT NULL";
    values = [id, access.userName];
  } else {
    return jsonError("Nothing to update.", 400);
  }

  const scope = propertyScope(access, values);
  const result = await access.pool.query(`${sql} AND ${scope} RETURNING *`, values);
  if (!result.rowCount) return jsonError("Property not found", 404);
  return Response.json(toRecord(result.rows[0]), { headers: noStore });
}

/** Soft delete: the row moves to the Deleted tab and a manager can restore it. */
export async function DELETE(request: Request, context: RouteContext<"/api/properties/[id]">) {
  const access = await authorize(request, { mutation: true });
  if (access instanceof Response) return access;
  if (!access.isManager) return jsonError("Only a manager can delete properties.", 403);
  const { id } = await context.params;
  if (!UUID.test(id)) return jsonError("Property not found", 404);
  const result = await access.pool.query(
    "UPDATE propdesk.properties SET deleted_at = now(), updated_by = $2, updated_at = now() WHERE id = $1 AND deleted_at IS NULL",
    [id, access.userName],
  );
  if (!result.rowCount) return jsonError("Property not found", 404);
  return new Response(null, { status: 204 });
}
