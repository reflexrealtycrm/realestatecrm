import { createHash, timingSafeEqual } from "node:crypto";
import type { Pool } from "pg";
import type { Lead } from "@/lib/data";
import { getServerServices } from "@/server/auth.mjs";
import { mergeRepeatEnquiry, phoneKey, toMagicBricksLead } from "@/server/magicbricks";

// MagicBricks pushes each new enquiry here (POST, JSON body, "API-Key" header),
// in the same format it used for Leadrat. Replies: 200 saved, 400 bad data, 401 wrong key.

const MAX_BODY_BYTES = 64 * 1024;
const MAX_LEADS = 10000;

const failure = (error: string, status: number) =>
  Response.json({ status: "Failure", error }, { status });

function keyMatches(given: string | null, expected: string) {
  if (!given) return false;
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(given.trim()), digest(expected));
}

export async function POST(request: Request) {
  const expected = process.env.MAGICBRICKS_API_KEY?.trim();
  if (!process.env.DATABASE_URL || !expected || expected.length < 24) {
    return failure("MagicBricks integration is not set up.", 503);
  }
  if (!keyMatches(request.headers.get("api-key"), expected)) return failure("Invalid API-Key.", 401);

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return failure("Request is too large.", 413);
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return failure("Body must be valid JSON.", 400);
  }
  const parsed = toMagicBricksLead(body);
  if (!parsed.ok) return failure(parsed.error, 400);

  const pool = getServerServices().pool as Pool;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const current = await client.query<{ records: Lead[] }>(
      "SELECT records FROM propdesk.collections WHERE name = 'leads' FOR UPDATE",
    );
    if (!current.rowCount) {
      await client.query("ROLLBACK");
      return failure("CRM database is not set up.", 503);
    }
    const leads = current.rows[0].records;
    const nowIso = new Date().toISOString();
    const index = leads.findIndex((lead) => phoneKey(lead.phone ?? "") === parsed.phoneKey);
    let saved: Lead;
    let next: Lead[];
    if (index >= 0) {
      saved = mergeRepeatEnquiry(leads[index], parsed.lead, nowIso);
      next = leads.map((lead, i) => (i === index ? saved : lead));
    } else {
      if (leads.length >= MAX_LEADS) {
        await client.query("ROLLBACK");
        return failure("Lead limit reached.", 507);
      }
      // Give the lead to the named staff member when the name matches one.
      const staff = parsed.primaryUser
        ? await client.query<{ name: string }>(
          "SELECT name FROM propdesk_user WHERE lower(name) = lower($1) LIMIT 1",
          [parsed.primaryUser],
        )
        : null;
      saved = { ...parsed.lead, owner: staff?.rows[0]?.name ?? "" };
      next = [saved, ...leads];
    }
    await client.query(
      `UPDATE propdesk.collections
       SET records = $1::jsonb, revision = revision + 1, updated_at = now()
       WHERE name = 'leads'`,
      [JSON.stringify(next)],
    );
    await client.query("COMMIT");
    return Response.json({ status: "Success", leadId: saved.id, duplicate: index >= 0 });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("MagicBricks lead could not be saved.", error instanceof Error ? error.message : "");
    return failure("Could not save the lead.", 500);
  } finally {
    client.release();
  }
}
