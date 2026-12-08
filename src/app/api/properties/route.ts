import { EMPTY_PROPERTY as EXPORT_SAMPLE, validatePropertyInput, type PropertyInput } from "@/lib/properties";
import { MAX_EXPORT_ROWS } from "@/lib/csv";
import { csvResponse, wantsCsv } from "@/server/csv";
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
  const query = parseListQuery(new URL(request.url));
  if (wantsCsv(request)) {
    if (!access.isManager) return jsonError("Only a manager can export.", 403);
    const { items } = await listProperties(access.pool, { ...query, page: 1, pageSize: MAX_EXPORT_ROWS });
    const keys = Object.keys(EXPORT_SAMPLE) as (keyof PropertyInput)[];
    // "carpetAreaSqft" → "Carpet area sqft"
    const label = (k: string) => k.replace(/([A-Z])/g, " $1").toLowerCase().replace(/^./, (c) => c.toUpperCase());
    return csvResponse(
      "properties",
      ["Property code", ...keys.map(label), "Created"],
      items.map((p) => [p.propertyCode, ...keys.map((k) => p[k]), p.createdAt.slice(0, 10)]),
    );
  }
  const result = await listProperties(access.pool, query);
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
