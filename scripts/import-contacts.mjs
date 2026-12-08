// Imports the old CRM's "All Contacts" export into propdesk.contacts.
// Usage: npm run db:import-contacts -- <file.json> <batch-name>
// The file is a JSON array of rows keyed by the export's headings
// ("Client Code", "Client ID", "Mobile No.", "Email", ... "Last Updated").
// A batch already present is skipped; a Client Code that already exists is left untouched.
import { readFile } from "node:fs/promises";
import { getServerServices } from "../src/server/auth.mjs";
import { CONTACTS_SCHEMA_SQL } from "../src/server/contacts-schema.mjs";

const [file, batch] = process.argv.slice(2);
if (!file || !batch || !/^[\w.-]{3,60}$/.test(batch)) {
  console.error("Usage: npm run db:import-contacts -- <file.json> <batch-name>");
  process.exit(1);
}

const HEADINGS = {
  client_code: "Client Code",
  display_name: "Client ID",
  first_name: "First Name",
  last_name: "Last Name",
  designation: "Designation",
  company: "Company Name",
  mobile: "Mobile No.",
  alt_mobile: "Alternative Mobile",
  office_phone: "Office Phone",
  other_phone: "Other Phone",
  email: "Email",
  office_email: "Office Email",
  alt_email: "Alternative Email",
  area: "Area",
  city: "City",
  state: "State",
  country: "Country",
  source_channel: "Source Channel",
  comments: "Comments",
  assigned_to: "Assigned To",
  created_by: "Created By",
  updated_by: "Last Updated By",
};
const COLUMNS = [...Object.keys(HEADINGS), "registration_date", "created_at", "updated_at", "import_batch"];
const CHUNK = 1000;

const text = (v, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// "13-01-2022" → "2022-01-13"; impossible years (the old CRM has "04-02-0012") → null.
function toDate(v) {
  const m = /^(\d{2})-(\d{2})-(\d{4})/.exec(text(v));
  if (!m || Number(m[3]) < 1990 || Number(m[3]) > 2100) return null;
  return `${m[3]}-${m[2]}-${m[1]}`;
}
// "13-01-2022 18:44:31" (India time) → ISO timestamp.
function toTimestamp(v) {
  const m = /^(\d{2})-(\d{2})-(\d{4}) (\d{2}):(\d{2}):(\d{2})$/.exec(text(v));
  if (!m || Number(m[3]) < 1990) return null;
  return `${m[3]}-${m[2]}-${m[1]}T${m[4]}:${m[5]}:${m[6]}+05:30`;
}

function row(r) {
  return [
    ...Object.entries(HEADINGS).map(([col, h]) => text(r[h], col === "comments" ? 4000 : 200)),
    toDate(r["Registration Date"]),
    toTimestamp(r["Created"]),
    toTimestamp(r["Last Updated"]) ?? toTimestamp(r["Created"]),
    batch,
  ];
}

let pool;
try {
  const records = JSON.parse(await readFile(file, "utf8"));
  if (!Array.isArray(records)) throw new Error("The file must contain a JSON array.");
  const usable = records.filter((r) => text(r["Client Code"]) && (text(r["Client ID"]) || text(r["First Name"])));
  pool = getServerServices().pool;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(614975390)");
    await client.query(CONTACTS_SCHEMA_SQL);
    const existing = await client.query(
      "SELECT count(*)::int AS n FROM propdesk.contacts WHERE import_batch = $1", [batch]);
    if (existing.rows[0].n > 0) {
      await client.query("ROLLBACK");
      console.log(`Batch "${batch}" is already imported (${existing.rows[0].n} rows). Nothing changed.`);
    } else {
      let inserted = 0;
      for (let start = 0; start < usable.length; start += CHUNK) {
        const values = [];
        const tuples = usable.slice(start, start + CHUNK).map((r) => {
          const base = values.length;
          values.push(...row(r));
          // created_at/updated_at fall back to now() when the export has no usable date.
          return `(${COLUMNS.map((c, i) => (c === "created_at" || c === "updated_at"
            ? `COALESCE($${base + i + 1}::timestamptz, now())`
            : `$${base + i + 1}`)).join(", ")})`;
        });
        const result = await client.query(
          `INSERT INTO propdesk.contacts (${COLUMNS.join(", ")}) VALUES ${tuples.join(", ")}
           ON CONFLICT (client_code) DO NOTHING`,
          values,
        );
        inserted += result.rowCount;
        console.log(`Processed ${Math.min(start + CHUNK, usable.length)} / ${usable.length}`);
      }
      // Keep generated codes clear of imported ones.
      await client.query(`SELECT setval('propdesk.contact_code_seq', GREATEST(
        (SELECT COALESCE(max(substring(client_code FROM '^CLIENT_(\\d+)$')::bigint), 0) FROM propdesk.contacts) + 1,
        (SELECT last_value FROM propdesk.contact_code_seq)), false)`);
      await client.query("COMMIT");
      console.log(`Done: ${inserted} contacts imported as batch "${batch}" (${records.length - usable.length} empty rows skipped, ${usable.length - inserted} codes already present).`);
    }
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
} catch (error) {
  console.error("Contact import failed:", error.message ?? error);
  process.exitCode = 1;
} finally {
  await pool?.end();
}
