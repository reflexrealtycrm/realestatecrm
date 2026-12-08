import { validateRequirementInput } from "@/lib/requirements";
import { REQUIREMENT_COLUMN_LIST, requirementValues, stageFor, toRequirement } from "@/server/requirements";
import { authorize, jsonError } from "@/server/properties";

const noStore = { "Cache-Control": "private, no-store" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * PATCH body, one of (any signed-in staff):
 * - { requirement: RequirementInput }  full edit
 * - { close: "Won" | "Dead" }          close the requirement
 * - { reopen: true }                   set it back to Active
 */
export async function PATCH(request: Request, context: RouteContext<"/api/requirements/[id]">) {
  const access = await authorize(request, { mutation: true });
  if (access instanceof Response) return access;
  const { id } = await context.params;
  if (!UUID.test(id)) return jsonError("Requirement not found", 404);
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError("Invalid request", 400);

  let sql: string;
  let values: unknown[];
  if ("requirement" in body) {
    const parsed = validateRequirementInput(body.requirement);
    if (!parsed.ok) return jsonError(parsed.error, 400);
    const sets = [...REQUIREMENT_COLUMN_LIST, "stage"].map((c, i) => `${c} = $${i + 3}`).join(", ");
    sql = `UPDATE propdesk.requirements SET ${sets}, updated_by = $2, updated_at = now()
           WHERE id = $1 AND deleted_at IS NULL RETURNING *`;
    values = [id, access.userName, ...requirementValues(parsed.value), stageFor(parsed.value.status)];
  } else if (body.close === "Won" || body.close === "Dead" || body.reopen === true) {
    const status = body.reopen === true ? "Active" : (body.close as string);
    sql = `UPDATE propdesk.requirements SET status = $2, stage = $3, updated_by = $4, updated_at = now()
           WHERE id = $1 AND deleted_at IS NULL RETURNING *`;
    values = [id, status, stageFor(status), access.userName];
  } else {
    return jsonError("Nothing to update.", 400);
  }
  const result = await access.pool.query(sql, values);
  if (!result.rowCount) return jsonError("Requirement not found", 404);
  return Response.json(toRequirement(result.rows[0]), { headers: noStore });
}

/** Soft delete (managers only): hidden from lists, restorable from the database. */
export async function DELETE(request: Request, context: RouteContext<"/api/requirements/[id]">) {
  const access = await authorize(request, { mutation: true });
  if (access instanceof Response) return access;
  if (!access.isManager) return jsonError("Only a manager can remove requirements.", 403);
  const { id } = await context.params;
  if (!UUID.test(id)) return jsonError("Requirement not found", 404);
  const result = await access.pool.query(
    "UPDATE propdesk.requirements SET deleted_at = now(), updated_by = $2, updated_at = now() WHERE id = $1 AND deleted_at IS NULL",
    [id, access.userName],
  );
  if (!result.rowCount) return jsonError("Requirement not found", 404);
  return new Response(null, { status: 204 });
}
