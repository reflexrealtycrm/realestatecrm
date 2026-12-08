import { listRequirements, parseRequirementQuery } from "@/server/requirements";
import { authorize } from "@/server/properties";

/** List/search client requirements. `?contactCode=CLIENT_123` returns one contact's requirements. */
export async function GET(request: Request) {
  const access = await authorize(request, { mutation: false });
  if (access instanceof Response) return access;
  const result = await listRequirements(access.pool, parseRequirementQuery(new URL(request.url)));
  return Response.json(result, { headers: { "Cache-Control": "private, no-store" } });
}
