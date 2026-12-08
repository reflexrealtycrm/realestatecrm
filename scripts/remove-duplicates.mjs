// Removes duplicate records found after the Leadrat imports.
// Usage: npm run db:remove-duplicates -- --backup <file.json> [--dry-run]
//
// - Contacts with the same name and mobile: keep the most complete one; leads and requirements
//   pointing at a removed copy are moved to the kept one. (soft delete)
// - Requirements with the same mobile, purpose, category, BHK, budget and areas: keep the latest. (soft delete)
// - Properties identical in title/building/project/unit/floor/price/rent/size: keep one,
//   preferring one linked to leads. (soft delete → Deleted tab)
// - Old near-empty properties (first Leadrat export, no sale/rent type) that exactly one detailed
//   "All Residential" property matches on price, floor and area: remove the empty one. (soft delete)
// - Leads with the same name and phone: keep the one with most notes/activity; drop the copy.
// Everything removed is written to the backup file first. All changes run in one transaction.
import { writeFile } from "node:fs/promises";
import { getServerServices } from "../src/server/auth.mjs";

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const backup = args.includes("--backup") ? args[args.indexOf("--backup") + 1] : "";
if (!dryRun && !backup) {
  console.error("Usage: npm run db:remove-duplicates -- --backup <file.json> [--dry-run]");
  process.exit(1);
}

const NAME = (col) => `regexp_replace(lower(regexp_replace(${col}, '^(mr|mrs|ms|dr|miss)\\.?\\s+', '', 'i')), '[^a-z0-9]', '', 'g')`;
const PHONE = (col) => `right(regexp_replace(${col}, '\\D', '', 'g'), 10)`;
const normName = (s) => String(s ?? "").replace(/^(mr|mrs|ms|dr|miss)\.?\s+/i, "").toLowerCase().replace(/[^a-z0-9]/g, "");
const normPhone = (s) => String(s ?? "").replace(/\D/g, "").slice(-10);

let pool;
try {
  pool = getServerServices().pool;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const saved = {};

    // ---- Contacts -------------------------------------------------------------------------
    // Rank inside each group: most filled fields first, then oldest.
    const contactDupes = await client.query(`
      WITH g AS (
        SELECT *, row_number() OVER (
          PARTITION BY ${NAME("coalesce(nullif(display_name,''), first_name || last_name)")}, ${PHONE("mobile")}
          ORDER BY (CASE WHEN email <> '' THEN 1 ELSE 0 END + CASE WHEN alt_mobile <> '' THEN 1 ELSE 0 END
                  + CASE WHEN comments <> '' THEN 1 ELSE 0 END + CASE WHEN company <> '' THEN 1 ELSE 0 END
                  + CASE WHEN city <> '' THEN 1 ELSE 0 END) DESC, created_at, id) AS rank,
          first_value(client_code) OVER (
          PARTITION BY ${NAME("coalesce(nullif(display_name,''), first_name || last_name)")}, ${PHONE("mobile")}
          ORDER BY (CASE WHEN email <> '' THEN 1 ELSE 0 END + CASE WHEN alt_mobile <> '' THEN 1 ELSE 0 END
                  + CASE WHEN comments <> '' THEN 1 ELSE 0 END + CASE WHEN company <> '' THEN 1 ELSE 0 END
                  + CASE WHEN city <> '' THEN 1 ELSE 0 END) DESC, created_at, id) AS keep_code
        FROM propdesk.contacts WHERE deleted_at IS NULL AND length(${PHONE("mobile")}) = 10)
      SELECT * FROM g WHERE rank > 1`);
    saved.contacts = contactDupes.rows;
    const codeMap = new Map(contactDupes.rows.map((r) => [r.client_code, r.keep_code]));
    if (contactDupes.rows.length) {
      await client.query("UPDATE propdesk.contacts SET deleted_at = now(), updated_by = 'duplicate cleanup' WHERE id = ANY($1::uuid[])",
        [contactDupes.rows.map((r) => r.id)]);
      for (const [from, to] of codeMap) {
        await client.query("UPDATE propdesk.requirements SET contact_code = $2 WHERE contact_code = $1", [from, to]);
      }
    }

    // ---- Requirements -----------------------------------------------------------------------
    const reqDupes = await client.query(`
      WITH g AS (
        SELECT *, row_number() OVER (
          PARTITION BY ${PHONE("mobile")}, purpose, category, beds, budget_min, budget_max, lower(areas)
          ORDER BY updated_at DESC, id) AS rank
        FROM propdesk.requirements WHERE deleted_at IS NULL AND length(${PHONE("mobile")}) = 10)
      SELECT * FROM g WHERE rank > 1`);
    saved.requirements = reqDupes.rows;
    if (reqDupes.rows.length) {
      await client.query("UPDATE propdesk.requirements SET deleted_at = now(), updated_by = 'duplicate cleanup' WHERE id = ANY($1::uuid[])",
        [reqDupes.rows.map((r) => r.id)]);
    }

    // ---- Properties: identical listings ----------------------------------------------------------
    const propDupes = await client.query(`
      WITH g AS (
        SELECT *, row_number() OVER (
          PARTITION BY lower(title), lower(building), lower(project), lower(unit_number), lower(floor_number),
                       price, expected_rent, area_sqft, carpet_area_sqft, category
          ORDER BY cardinality(interested_lead_ids) DESC, length(internal_comments) DESC, created_at, id) AS rank
        FROM propdesk.properties WHERE deleted_at IS NULL AND (title <> '' OR building <> '' OR project <> ''))
      SELECT * FROM g WHERE rank > 1 AND cardinality(interested_lead_ids) = 0`);
    // ---- Properties: old empty rows replaced by a detailed new row ---------------------------------
    const oldEmpty = await client.query(`
      WITH pairs AS (
        SELECT o.id AS old_id, n.id AS new_id FROM propdesk.properties n
        JOIN propdesk.properties o
          ON o.import_batch = 'leadrat-export-2026-12-07' AND o.property_for IS NULL AND o.deleted_at IS NULL
         AND cardinality(o.interested_lead_ids) = 0
         AND n.price = o.price AND n.floor_number <> '' AND n.floor_number = o.floor_number
         AND lower(split_part(o.location, ',', 1)) = lower(n.area_name)
        WHERE n.import_batch = 'leadrat-residential-2026-12-08' AND n.deleted_at IS NULL),
      one_to_one AS (
        SELECT old_id FROM pairs p
        WHERE (SELECT count(*) FROM pairs x WHERE x.new_id = p.new_id) = 1
          AND (SELECT count(*) FROM pairs y WHERE y.old_id = p.old_id) = 1)
      SELECT * FROM propdesk.properties WHERE id IN (SELECT old_id FROM one_to_one)`);
    const propIds = [...new Set([...propDupes.rows, ...oldEmpty.rows].map((r) => r.id))];
    saved.properties = [...propDupes.rows, ...oldEmpty.rows.filter((r) => !propDupes.rows.some((p) => p.id === r.id))];
    if (propIds.length) {
      await client.query("UPDATE propdesk.properties SET deleted_at = now(), updated_by = 'duplicate cleanup' WHERE id = ANY($1::uuid[])",
        [propIds]);
    }

    // ---- Leads (stored as one JSON array) --------------------------------------------------------
    const leadsRow = await client.query("SELECT revision, records FROM propdesk.collections WHERE name = 'leads' FOR UPDATE");
    let leadsRemoved = [];
    let leadsRelinked = 0;
    if (leadsRow.rowCount) {
      const records = leadsRow.rows[0].records ?? [];
      const weight = (l) => (l.notes?.length ?? 0) * 10 + (l.activities?.length ?? 0) + (l.contactCode ? 5 : 0);
      const groups = new Map();
      for (const lead of records) {
        const phone = normPhone(lead.phone);
        if (phone.length !== 10) continue;
        const key = `${normName(lead.name)}|${phone}`;
        groups.set(key, [...(groups.get(key) ?? []), lead]);
      }
      const drop = new Set();
      for (const group of groups.values()) {
        if (group.length < 2) continue;
        group.sort((a, b) => weight(b) - weight(a));
        group.slice(1).forEach((l) => drop.add(l.id));
      }
      leadsRemoved = records.filter((l) => drop.has(l.id));
      const next = records.filter((l) => !drop.has(l.id)).map((l) => {
        const code = l.contactCode && codeMap.get(l.contactCode);
        const possible = (l.possibleContactCodes ?? []).map((c) => codeMap.get(c) ?? c);
        const changedPossible = possible.some((c, i) => c !== l.possibleContactCodes[i]);
        if (!code && !changedPossible) return l;
        leadsRelinked += 1;
        return { ...l, ...(code ? { contactCode: code } : {}), ...(changedPossible ? { possibleContactCodes: [...new Set(possible)] } : {}) };
      });
      if (leadsRemoved.length || leadsRelinked) {
        await client.query(
          "UPDATE propdesk.collections SET records = $1::jsonb, revision = revision + 1, updated_at = now() WHERE name = 'leads'",
          [JSON.stringify(next)]);
      }
    }
    saved.leads = leadsRemoved;

    if (!dryRun) await writeFile(backup, JSON.stringify(saved));
    await client.query(dryRun ? "ROLLBACK" : "COMMIT");
    console.log(`${dryRun ? "Dry run — nothing saved. Would remove" : "Removed"}:`);
    console.log(`  contacts ${saved.contacts.length} (leads relinked: ${leadsRelinked})`);
    console.log(`  requirements ${saved.requirements.length}`);
    console.log(`  properties ${propIds.length} (identical ${propDupes.rows.length}, old empty replaced ${oldEmpty.rows.length})`);
    console.log(`  leads ${saved.leads.length}`);
    if (!dryRun) console.log(`Backup: ${backup}`);
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
} catch (error) {
  console.error("Duplicate cleanup failed:", error.message ?? error);
  process.exitCode = 1;
} finally {
  await pool?.end();
}
