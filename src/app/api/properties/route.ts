import { validatePropertyInput } from "@/lib/properties";
import {
  INPUT_COLUMNS,
  authorize,
  inputValues,
  jsonError,
  listProperties,
  parseListQuery,
  toRecord,
} from "@/server/properties";

const noStore = { "Cache-Control": "private, no-store" };

export async function GET(request: Request) {
  const access = await authorize(request, { mutation: false });
  if (access instanceof Response) return access;
  const result = await listProperties(access.pool, parseListQuery(new URL(request.url)));
  return Response.json(result, { headers: noStore });
}

export async function POST(request: Request) {
  const access = await authorize(request, { mutation: true });
  if (access instanceof Response) return access;
  const parsed = validatePropertyInput(await request.json().catch(() => null));
  if (!parsed.ok) return jsonError(parsed.error, 400);
  const columns = [...INPUT_COLUMNS, "created_by", "updated_by"];
  const placeholders = columns.map((_, i) => `$${i + 1}`).join(", ");
  const result = await access.pool.query(
    `INSERT INTO propdesk.properties (${columns.join(", ")}) VALUES (${placeholders}) RETURNING *`,
    [...inputValues(parsed.value), access.userName, access.userName],
  );
  return Response.json(toRecord(result.rows[0]), { status: 201, headers: noStore });
}
