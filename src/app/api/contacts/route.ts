import { validateContactInput } from "@/lib/contacts";
import { CONTACT_INPUT_COLUMNS, contactValues, listContacts, parseContactQuery, toContact } from "@/server/contacts";
import { authorize, jsonError } from "@/server/properties";

const noStore = { "Cache-Control": "private, no-store" };

/** List/search contacts. `?codes=A,B` fetches specific contacts (used by lead linking). */
export async function GET(request: Request) {
  const access = await authorize(request, { mutation: false });
  if (access instanceof Response) return access;
  const result = await listContacts(access.pool, parseContactQuery(new URL(request.url)));
  return Response.json(result, { headers: noStore });
}

export async function POST(request: Request) {
  const access = await authorize(request, { mutation: true });
  if (access instanceof Response) return access;
  const parsed = validateContactInput(await request.json().catch(() => null));
  if (!parsed.ok) return jsonError(parsed.error, 400);
  const columns = [...CONTACT_INPUT_COLUMNS, "created_by", "updated_by"];
  const placeholders = columns.map((_, i) => `$${i + 1}`).join(", ");
  const result = await access.pool.query(
    `INSERT INTO propdesk.contacts (${columns.join(", ")}) VALUES (${placeholders}) RETURNING *`,
    [...contactValues(parsed.value), access.userName, access.userName],
  );
  return Response.json(toContact(result.rows[0]), { status: 201, headers: noStore });
}
