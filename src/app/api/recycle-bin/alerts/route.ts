import type { DeleteAlert } from "@/lib/recycle-bin";
import { authorize } from "@/server/properties";

const noStore = { "Cache-Control": "private, no-store" };

type Row = { id: string; lead_name: string; owner: string | null; deleted_by_name: string; deleted_at: Date };

/** Leads deleted by sales staff that no admin/subadmin has dismissed yet. Others get an empty list. */
export async function GET(request: Request) {
  const access = await authorize(request, { mutation: false });
  if (access instanceof Response) return access;
  if (!access.isSenior) return Response.json({ alerts: [] }, { headers: noStore });
  const result = await access.pool.query<Row>(
    `SELECT id, lead_name, owner, deleted_by_name, deleted_at FROM propdesk.deleted_leads
     WHERE reviewed_at IS NULL AND deleted_by_role = 'sales'
     ORDER BY deleted_at DESC LIMIT 50`,
  );
  const alerts: DeleteAlert[] = result.rows.map((row) => ({
    id: row.id,
    leadName: row.lead_name,
    owner: row.owner,
    deletedBy: row.deleted_by_name,
    deletedAt: row.deleted_at.toISOString(),
  }));
  return Response.json({ alerts }, { headers: noStore });
}

/** Dismiss all current alerts (admin/subadmin). */
export async function PUT(request: Request) {
  const access = await authorize(request, { mutation: true });
  if (access instanceof Response) return access;
  if (!access.isSenior) return Response.json({ error: "Not allowed" }, { status: 403 });
  await access.pool.query(
    `UPDATE propdesk.deleted_leads SET reviewed_at = now()
     WHERE reviewed_at IS NULL AND deleted_by_role = 'sales'`,
  );
  return new Response(null, { status: 204 });
}
