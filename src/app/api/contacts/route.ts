import { validateContactInput } from "@/lib/contacts";
import { CONTACT_INPUT_COLUMNS, contactValues, listContacts, parseContactQuery, toContact } from "@/server/contacts";
import { authorize, jsonError } from "@/server/properties";
import { csvResponse, wantsCsv } from "@/server/csv";
import { MAX_EXPORT_ROWS } from "@/lib/csv";

const noStore = { "Cache-Control": "private, no-store" };

/** List/search contacts. `?codes=A,B` fetches specific contacts (used by lead linking). */
export async function GET(request: Request) {
  const access = await authorize(request, { mutation: false });
  if (access instanceof Response) return access;
  const query = parseContactQuery(new URL(request.url));
  if (wantsCsv(request)) {
    if (!access.isManager) return jsonError("Only a manager can export.", 403);
    const { items } = await listContacts(access.pool, { ...query, page: 1, pageSize: MAX_EXPORT_ROWS });
    return csvResponse("contacts", [
      "Client code", "Client", "First name", "Last name", "Company", "Designation", "Mobile", "Alternate mobile",
      "Office phone", "Email", "Alternate email", "Area", "City", "State", "Source", "Assigned to", "Comments", "Registered", "Created",
    ], items.map((c) => [
      c.clientCode, c.displayName, c.firstName, c.lastName, c.company, c.designation, c.mobile, c.altMobile,
      c.officePhone, c.email, c.altEmail, c.area, c.city, c.state, c.sourceChannel, c.assignedTo, c.comments,
      c.registrationDate, c.createdAt.slice(0, 10),
    ]));
  }
  const result = await listContacts(access.pool, query);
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
