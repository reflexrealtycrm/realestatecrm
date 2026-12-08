import { validateContactInput } from "@/lib/contacts";
import { CONTACT_INPUT_COLUMNS, contactValues, toContact } from "@/server/contacts";
import { authorize, jsonError } from "@/server/properties";

const noStore = { "Cache-Control": "private, no-store" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Full edit of a contact (any signed-in staff). Body: { contact: ContactInput }. */
export async function PATCH(request: Request, context: RouteContext<"/api/contacts/[id]">) {
  const access = await authorize(request, { mutation: true });
  if (access instanceof Response) return access;
  const { id } = await context.params;
  if (!UUID.test(id)) return jsonError("Contact not found", 404);
  const body = (await request.json().catch(() => null)) as { contact?: unknown } | null;
  const parsed = validateContactInput(body?.contact);
  if (!parsed.ok) return jsonError(parsed.error, 400);
  const sets = CONTACT_INPUT_COLUMNS.map((c, i) => `${c} = $${i + 3}`).join(", ");
  const result = await access.pool.query(
    `UPDATE propdesk.contacts SET ${sets}, updated_by = $2, updated_at = now() WHERE id = $1 RETURNING *`,
    [id, access.userName, ...contactValues(parsed.value)],
  );
  if (!result.rowCount) return jsonError("Contact not found", 404);
  return Response.json(toContact(result.rows[0]), { headers: noStore });
}
