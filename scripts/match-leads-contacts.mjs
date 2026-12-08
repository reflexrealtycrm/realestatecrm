// Links leads to contacts by name and fills in missing phone/email/city.
// Usage: npm run db:match-leads-contacts [-- --dry-run]
// Rules (names compared without titles like "Mr."/"Ms.", brackets, punctuation or case):
// - all same-name contacts share one mobile number → link it and fill the lead's empty fields;
// - same-name contacts have different numbers → keep them as "possible contacts" for staff to pick.
// Leads already linked, or already offered choices, are left alone, so re-running is safe.
import { getServerServices } from "../src/server/auth.mjs";

const dryRun = process.argv.includes("--dry-run");
const TITLE = /^(mr|mrs|ms|miss|dr|shri|smt|prof|m\/s)\b\.?\s*/;

function normalizeName(value) {
  let s = String(value ?? "").toLowerCase().trim().replace(/\(.*?\)/g, "");
  for (let i = 0; i < 2; i++) s = s.replace(TITLE, "").trim();
  return s.replace(/[^a-z ]/g, " ").split(/\s+/).filter(Boolean).join(" ");
}
const lastTen = (phone) => phone.replace(/\D/g, "").slice(-10);
const filled = (c) => Object.values(c).filter((v) => typeof v === "string" && v.trim()).length;

let pool;
try {
  pool = getServerServices().pool;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const contacts = (await client.query(
      `SELECT client_code, display_name, first_name, last_name, mobile, email, city, company FROM propdesk.contacts`,
    )).rows;
    const byName = new Map();
    for (const c of contacts) {
      for (const key of new Set([normalizeName(c.display_name), normalizeName(`${c.first_name} ${c.last_name}`)])) {
        if (!key) continue;
        if (!byName.has(key)) byName.set(key, new Map());
        byName.get(key).set(c.client_code, c);
      }
    }

    const current = await client.query("SELECT records FROM propdesk.collections WHERE name = 'leads' FOR UPDATE");
    const leads = current.rows[0].records;
    const now = new Date().toISOString();
    const stats = { linked: 0, possible: 0, none: 0, skipped: 0 };

    for (const lead of leads) {
      if (lead.contactCode || lead.possibleContactCodes?.length) { stats.skipped++; continue; }
      const matches = [...(byName.get(normalizeName(lead.name))?.values() ?? [])];
      if (matches.length === 0) { stats.none++; continue; }
      const phones = new Set(matches.map((c) => lastTen(c.mobile)).filter(Boolean));
      if (phones.size <= 1 && (phones.size === 1 || matches.length === 1)) {
        // One person: prefer the record that has the number and the most details.
        const best = matches.sort((a, b) => Number(Boolean(b.mobile)) - Number(Boolean(a.mobile)) || filled(b) - filled(a))[0];
        lead.contactCode = best.client_code;
        if (!lead.phone && best.mobile) lead.phone = best.mobile;
        if (!lead.email && best.email) lead.email = best.email;
        if (!lead.city && best.city) lead.city = best.city;
        lead.activities = [
          { id: `act-contact-${best.client_code}`, kind: "field_change", actor: "Contacts import", title: `Linked to contact ${best.client_code}`, timestamp: now },
          ...lead.activities,
        ];
        stats.linked++;
      } else {
        lead.possibleContactCodes = matches.filter((c) => c.mobile).map((c) => c.client_code).slice(0, 20);
        stats.possible++;
      }
    }

    console.log(stats);
    if (dryRun) {
      await client.query("ROLLBACK");
      console.log("Dry run: nothing saved.");
    } else {
      await client.query(
        "UPDATE propdesk.collections SET records = $1::jsonb, revision = revision + 1, updated_at = now() WHERE name = 'leads'",
        [JSON.stringify(leads)],
      );
      await client.query("COMMIT");
      console.log("Saved.");
    }
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
} finally {
  await pool?.end();
}
