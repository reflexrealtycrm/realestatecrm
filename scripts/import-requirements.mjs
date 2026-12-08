// Imports the old CRM's enquiry exports ("All Residential Sale Req", "All Residential Lease Req",
// "All Commercial") into propdesk.requirements.
// Usage: npm run db:import-requirements -- <batch-name> <file.json> [more.json ...]
// Each file is a JSON array of rows keyed by the export's headings. Rows whose Enquiry ID
// already exists are left untouched, so re-running is safe.
import { readFile } from "node:fs/promises";
import { getServerServices } from "../src/server/auth.mjs";
import { CONTACTS_SCHEMA_SQL } from "../src/server/contacts-schema.mjs";
import { REQUIREMENTS_SCHEMA_SQL } from "../src/server/requirements-schema.mjs";

const [batch, ...files] = process.argv.slice(2);
if (!batch || !/^[\w.-]{3,60}$/.test(batch) || files.length === 0) {
  console.error("Usage: npm run db:import-requirements -- <batch-name> <file.json> [more.json ...]");
  process.exit(1);
}

const text = (v, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const digits10 = (v) => text(v).replace(/\D/g, "").slice(-10);

// The old CRM mixes full rupee amounts with shorthand ("1.25" = 1.25 Cr to buy, 1.25 L to rent)
// and uses huge numbers (649999900000) to mean "no limit".
function money(v, purpose) {
  const n = Number(text(v));
  if (!Number.isFinite(n) || n <= 0 || n >= 1e11) return null;
  if (n < 100) return Math.round(n * (purpose === "Buy" ? 1e7 : 1e5));
  return Math.round(n);
}
function sqft(v) {
  const n = Number(text(v));
  return Number.isFinite(n) && n >= 50 && n < 1e6 ? Math.round(n) : null;
}
// "15-01-2022 13:01:57" (India time) → ISO timestamp.
function toTimestamp(v) {
  const m = /^(\d{2})-(\d{2})-(\d{4}) (\d{2}):(\d{2}):(\d{2})$/.exec(text(v));
  if (!m || Number(m[3]) < 1990) return null;
  return `${m[3]}-${m[2]}-${m[1]}T${m[4]}:${m[5]}:${m[6]}+05:30`;
}

const COLUMNS = [
  "enquiry_code", "purpose", "category", "property_type", "client_name", "mobile", "alt_mobile", "email",
  "contact_code", "beds", "budget_min", "budget_max", "area_min", "area_max", "areas", "locality", "city",
  "preferred_projects", "furniture", "stage", "status", "assigned_to", "source", "sub_source", "comments",
  "created_by", "updated_by", "import_batch", "created_at", "updated_at",
];

function toRow(r, contactByMobile) {
  const purpose = text(r["Enquiry For"]) === "Lease" ? "Rent" : "Buy";
  // Only the residential exports have a Beds column.
  const category = "Beds" in r ? "Residential" : "Commercial";
  const low = purpose === "Rent" ? r["Rent Downside"] : r["Cost Downside"];
  const high = purpose === "Rent" ? r["Rent Upside"] : r["Cost Upside"];
  const mobile = text(r["Owner Mobile"], 40);
  const comments = [text(r["Internal comments(private)"], 4000), text(r["Comments"], 4000),
    text(r["External Comments(public comments that will be shown on agent search)"], 4000)]
    .filter(Boolean).join("\n");
  return [
    text(r["Enquiry ID"], 60), purpose, category, text(r["Enquiry Type"]), text(r["Client"]), mobile,
    text(r["Alternate Mobile"], 40), text(r["Owner Email ID"]),
    contactByMobile.get(digits10(mobile)) ?? null,
    text(r["Beds"], 40), money(low, purpose), money(high, purpose),
    sqft(r["Total Area Downside"] || r["Carpet Area Downside"]), sqft(r["Total Area Upside"] || r["Carpet Area Upside"]),
    text(r["Area/Suburb"], 1000), text(r["Locality"]), text(r["Preferred City"]), text(r["Preferred Projects"], 1000),
    text(r["Furniture"]), text(r["Stage"]), text(r["Status"]), text(r["Assigned To"]), text(r["Source"]),
    text(r["Sub Source"]), comments, text(r["Created By"]), text(r["Last Updated By"]), batch,
    toTimestamp(r["Created"]), toTimestamp(r["Last Updated"]) ?? toTimestamp(r["Created"]),
  ];
}

let pool;
try {
  const records = [];
  for (const file of files) {
    const rows = JSON.parse(await readFile(file, "utf8"));
    if (!Array.isArray(rows)) throw new Error(`${file} must contain a JSON array.`);
    records.push(...rows.filter((r) => text(r["Enquiry ID"]) && text(r["Enquiry For"])));
  }
  pool = getServerServices().pool;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(614975391)");
    await client.query(CONTACTS_SCHEMA_SQL);
    await client.query(REQUIREMENTS_SCHEMA_SQL);

    // Link to a contact only when exactly one contact has that mobile (main or alternate).
    const contacts = await client.query(
      "SELECT client_code, mobile, alt_mobile FROM propdesk.contacts WHERE mobile <> '' OR alt_mobile <> ''");
    const codesByMobile = new Map();
    for (const c of contacts.rows) {
      for (const m of new Set([digits10(c.mobile), digits10(c.alt_mobile)])) {
        if (m.length !== 10) continue;
        codesByMobile.set(m, (codesByMobile.get(m) ?? new Set()).add(c.client_code));
      }
    }
    const contactByMobile = new Map(
      [...codesByMobile].filter(([, codes]) => codes.size === 1).map(([m, codes]) => [m, [...codes][0]]));

    let inserted = 0;
    let linked = 0;
    const CHUNK = 500;
    for (let start = 0; start < records.length; start += CHUNK) {
      const values = [];
      const tuples = records.slice(start, start + CHUNK).map((r) => {
        const base = values.length;
        const row = toRow(r, contactByMobile);
        values.push(...row);
        return `(${COLUMNS.map((c, i) => (c === "created_at" || c === "updated_at"
          ? `COALESCE($${base + i + 1}::timestamptz, now())`
          : `$${base + i + 1}`)).join(", ")})`;
      });
      const result = await client.query(
        `INSERT INTO propdesk.requirements (${COLUMNS.join(", ")}) VALUES ${tuples.join(", ")}
         ON CONFLICT (enquiry_code) DO NOTHING RETURNING contact_code`,
        values,
      );
      inserted += result.rowCount;
      linked += result.rows.filter((row) => row.contact_code).length;
    }
    await client.query("COMMIT");
    console.log(`Done: ${inserted} requirements imported as batch "${batch}", ${linked} linked to a contact, ${records.length - inserted} already present.`);
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
} catch (error) {
  console.error("Requirement import failed:", error.message ?? error);
  process.exitCode = 1;
} finally {
  await pool?.end();
}
