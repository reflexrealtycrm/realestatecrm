import { betterAuth } from "better-auth";
import pg from "pg";

let services;

export const STAFF_ROLES = ["manager", "sales"];

/** Anything other than an explicit "manager" gets the least-privileged role. */
export function normalizeRole(role) {
  return role === "manager" ? "manager" : "sales";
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
    emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 12 },
  });
  services = { auth, pool };
  return services;
}
