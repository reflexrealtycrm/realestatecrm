import { betterAuth } from "better-auth";
import pg from "pg";

let services;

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
    user: { modelName: "propdesk_user" },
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
