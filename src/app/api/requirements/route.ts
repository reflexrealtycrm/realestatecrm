import { validateRequirementInput } from "@/lib/requirements";
import {
  REQUIREMENT_COLUMN_LIST,
  listRequirements,
  parseRequirementQuery,
  requirementValues,
  stageFor,
  toRequirement,
} from "@/server/requirements";
import { authorize, jsonError } from "@/server/properties";
import { csvResponse, wantsCsv } from "@/server/csv";
import { MAX_EXPORT_ROWS } from "@/lib/csv";

const noStore = { "Cache-Control": "private, no-store" };

/** List/search client requirements. `?contactCode=CLIENT_123` returns one contact's requirements. */
export async function GET(request: Request) {
  const access = await authorize(request, { mutation: false });
  if (access instanceof Response) return access;
  const query = parseRequirementQuery(new URL(request.url));
  if (wantsCsv(request)) {
    if (!access.isManager) return jsonError("Only a manager can export.", 403);
    const { items } = await listRequirements(access.pool, { ...query, page: 1, pageSize: MAX_EXPORT_ROWS });
    return csvResponse("requirements", [
      "Code", "Client", "Mobile", "Email", "Contact code", "Buy/Rent", "Category", "Property type", "BHK",
      "Budget from", "Budget up to", "Areas", "City", "Status", "Stage", "Assigned to", "Source", "Notes", "Created",
    ], items.map((r) => [
      r.enquiryCode, r.clientName, r.mobile, r.email, r.contactCode, r.purpose, r.category, r.propertyType, r.beds,
      r.budgetMin, r.budgetMax, r.areas, r.city, r.status, r.stage, r.assignedTo, r.source, r.comments, r.createdAt.slice(0, 10),
    ]));
  }
  const result = await listRequirements(access.pool, query);
  return Response.json(result, { headers: noStore });
}

/** Add a requirement (any signed-in staff). Body: RequirementInput. */
export async function POST(request: Request) {
  const access = await authorize(request, { mutation: true });
  if (access instanceof Response) return access;
  const parsed = validateRequirementInput(await request.json().catch(() => null));
  if (!parsed.ok) return jsonError(parsed.error, 400);
  const columns = [...REQUIREMENT_COLUMN_LIST, "stage", "created_by", "updated_by"];
  const values = [...requirementValues(parsed.value), stageFor(parsed.value.status), access.userName, access.userName];
  const result = await access.pool.query(
    `INSERT INTO propdesk.requirements (${columns.join(", ")})
     VALUES (${columns.map((_, i) => `$${i + 1}`).join(", ")}) RETURNING *`,
    values,
  );
  return Response.json(toRequirement(result.rows[0]), { status: 201, headers: noStore });
}
