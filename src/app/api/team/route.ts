import type { Pool } from "pg";
import { MIN_PASSWORD_LENGTH, createStaffAccount } from "@/server/auth.mjs";
import { assignableRolesFor, type StaffRoleName, type TeamMember, type TeamResponse } from "@/lib/team";
import { authorize, jsonError } from "@/server/properties";

const noStore = { "Cache-Control": "private, no-store" };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function callerRole(pool: Pool, userId: string) {
  const result = await pool.query<{ role: string | null; email: string }>("SELECT role, email FROM propdesk_user WHERE id = $1", [userId]);
  return result.rows[0] ?? { role: null, email: "" };
}

/** The caller's own account; admins and sub-admins also get the staff list. */
export async function GET(request: Request) {
  const access = await authorize(request, { mutation: false });
  if (access instanceof Response) return access;
  const { role, email } = await callerRole(access.pool, access.userId);
  const assignableRoles = assignableRolesFor(role ?? "");
  const canManage = assignableRoles.length > 0;
  const members = canManage
    ? (await access.pool.query<{ id: string; name: string; email: string; role: string | null; createdAt: Date }>(
      `SELECT id, name, email, role, "createdAt" FROM propdesk_user ORDER BY "createdAt" DESC LIMIT 500`,
    )).rows.map((u): TeamMember => ({
      id: u.id, name: u.name, email: u.email, role: (u.role ?? "sales") as StaffRoleName, createdAt: new Date(u.createdAt).toISOString(),
    }))
    : [];
  const body: TeamResponse = {
    me: { name: access.userName, email, role: (role ?? "sales") as StaffRoleName },
    canManage,
    assignableRoles,
    members,
  };
  return Response.json(body, { headers: noStore });
}

/** Create a staff login. Admin: any role. Sub-admin: sales or manager. Body: { name, email, password, role }. */
export async function POST(request: Request) {
  const access = await authorize(request, { mutation: true });
  if (access instanceof Response) return access;
  const { role: myRole } = await callerRole(access.pool, access.userId);
  const allowed = assignableRolesFor(myRole ?? "");
  if (!allowed.length) return jsonError("Only an admin or sub-admin can add team members.", 403);

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const role = typeof body?.role === "string" ? body.role : "sales";
  if (!name || name.length > 100) return jsonError("Enter a name (up to 100 characters).", 400);
  if (!EMAIL.test(email) || email.length > 254) return jsonError("Enter a valid email address.", 400);
  if (password.length < MIN_PASSWORD_LENGTH || password.length > 128) {
    return jsonError(`Password must be ${MIN_PASSWORD_LENGTH}–128 characters.`, 400);
  }
  if (!allowed.includes(role as StaffRoleName)) return jsonError("You can't give that role.", 403);

  try {
    const user = await createStaffAccount({ email, name, password, role });
    return Response.json(user, { status: 201, headers: noStore });
  } catch (error) {
    if (error instanceof Error && error.message === "EMAIL_TAKEN") return jsonError("That email already has an account.", 409);
    console.error("Creating staff account failed:", error instanceof Error ? error.name : "unknown error");
    return jsonError("Could not create the account. Please try again.", 500);
  }
}
