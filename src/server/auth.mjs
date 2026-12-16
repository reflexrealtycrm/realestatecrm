import { betterAuth } from "better-auth";
import pg from "pg";

let services;

export const STAFF_ROLES = ["admin", "subadmin", "manager", "sales"];

/** Seniors answer staff questions in the help bot, and see every lead like a manager. */
export const SENIOR_ROLES = ["admin", "subadmin"];

export function isSeniorRole(role) {
  return SENIOR_ROLES.includes(role);
}

/**
 * Lead access level. Admin, subadmin and manager see and assign every lead;
 * anything else (including unknown values) gets the least-privileged "sales" access.
 */
export function normalizeRole(role) {
  return role === "manager" || isSeniorRole(role) ? "manager" : "sales";
}

export function getServerServices() {
  if (services) return services;
  const connectionString = process.env.DATABASE_URL;
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!connectionString || !secret || secret.length < 32) {
    throw new Error("Set DATABASE_URL and a BETTER_AUTH_SECRET of at least 32 characters.");
  }
  const pool = new pg.Pool({ connectionString, max: 5, connectionTimeoutMillis: 5000 });
  pool.on("error", () => console.error("An idle CRM database connection failed."));
  const auth = betterAuth({
    database: pool,
    user: {
      modelName: "propdesk_user",
      // "manager" sees and assigns every lead; "sales" works only their own leads.
      // input: false stops anyone from choosing their own role through the auth API.
      additionalFields: {
        role: { type: "string", required: false, defaultValue: "sales", input: false },
      },
    },
    session: { modelName: "propdesk_session" },
    account: { modelName: "propdesk_account" },
    verification: { modelName: "propdesk_verification" },
    secret,
    baseURL: process.env.BETTER_AUTH_URL ?? "http://127.0.0.1:3001",
    emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: MIN_PASSWORD_LENGTH },
  });
  services = { auth, pool };
  return services;
}

export const MIN_PASSWORD_LENGTH = 12;

/**
 * Creates a staff login. Public sign-up stays disabled; this temporarily allows it for one call.
 * Throws Error("EMAIL_TAKEN") if the email already has an account.
 * @param {{ email: string, name: string, password: string, role: string, team?: string | null }} staff
 */
export async function createStaffAccount({ email, name, password, role, team = null }) {
  if (!STAFF_ROLES.includes(role)) throw new Error("INVALID_ROLE");
  const { auth, pool } = getServerServices();
  const normalizedEmail = email.trim().toLowerCase();
  const existing = await pool.query("SELECT 1 FROM propdesk_user WHERE lower(email) = $1", [normalizedEmail]);
  if (existing.rowCount) throw new Error("EMAIL_TAKEN");
  const provisioningAuth = betterAuth({
    ...auth.options,
    emailAndPassword: { ...auth.options.emailAndPassword, disableSignUp: false },
  });
  const { user } = await provisioningAuth.api.signUpEmail({
    body: { email: normalizedEmail, name: name.trim(), password },
  });
  // The role field is not accepted from sign-up input, so set it directly.
  if (team === null) {
    await pool.query("UPDATE propdesk_user SET role = $1 WHERE id = $2", [role, user.id]);
  } else {
    await pool.query("UPDATE propdesk_user SET role = $1, team = $2 WHERE id = $3", [role, team, user.id]);
  }
  return { id: user.id, email: normalizedEmail, name: name.trim(), role, team };
}
