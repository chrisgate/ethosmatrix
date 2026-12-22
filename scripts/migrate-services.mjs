// Runs once per database (recorded in the migrations table): applies the client's service changes to an existing database.
//  - "Development" is no longer named as a service; "Consultancy and Project Management" takes its place
//  - the standalone "Development" card is replaced by "Consultancy and Project Management"
// Only the old wording is replaced, so other edits made in /admin are kept.
// The Docker image runs it on every start, so later edits made in /admin are never overwritten again.
// Locally: node --env-file=.env.local scripts/migrate-services.mjs
import { readFileSync } from "node:fs";
import pg from "pg";

const NAME = "2026-12-services-and-address";
const client = new pg.Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 10000 });
await client.connect();
await client.query(readFileSync(new URL("../lib/schema.sql", import.meta.url), "utf8"));

// new WhatsApp number, recorded separately so it also reaches databases that already ran the changes below.
// One statement, so it is recorded only if it runs, and never overwrites a later edit in /admin.
const wa = await client.query(
  `WITH run AS (
     INSERT INTO migrations (name) SELECT $1 WHERE EXISTS (SELECT 1 FROM settings) ON CONFLICT DO NOTHING RETURNING 1
   )
   UPDATE settings SET value=$2 WHERE key='whatsapp' AND EXISTS (SELECT 1 FROM run)`,
  ["2026-12-whatsapp-number", "2348176900000"],
);
if (wa.rowCount) console.log("WhatsApp number updated");

// all or nothing; the lock stops two containers starting together from both running it
await client.query("BEGIN");
await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [NAME]);
const done = (await client.query("SELECT 1 FROM migrations WHERE name=$1", [NAME])).rowCount;
// an empty database (content not imported yet) is left unrecorded, so a later start still applies it
const empty = !(await client.query("SELECT 1 FROM settings LIMIT 1")).rowCount;
if (done || empty) {
  console.log(done ? "migration already applied" : "no content yet, migration skipped");
  await client.query("COMMIT");
  await client.end();
  process.exit(0);
}

const pmDesc = "We offer professional **Consultancy services** to guide clients in informed property decisions and strategic investments, alongside comprehensive **Project Management** to oversee planning, coordination, budgeting, and timely delivery.";
await client.query(
  `UPDATE services SET title='Consultancy and Project Management', subtitle='Consultancy/Project Management', slug='consultancy',
     description=$1, intro=$2, scope=$3, related_category='Project Management'
   WHERE slug='development'`,
  [pmDesc, pmDesc.replace(/\*\*/g, ""), "Consultancy services\nProject Management"],
);

// construction: drop the Development sentence and scope item
for (const [old, next] of [
  [", alongside **Development**, from concept creation and feasibility studies to execution and completion.", "."],
  [", alongside Development, from concept creation and feasibility studies to execution and completion.", "."],
]) {
  await client.query("UPDATE services SET description=replace(description,$1,$2), intro=replace(intro,$1,$2) WHERE slug='construction'", [old, next]);
}
await client.query("UPDATE services SET scope=btrim(replace(scope,'Development',''), E'\\r\\n') WHERE slug='construction'");

// real estate: drop "& Development" and the Property Development text
await client.query(
  `UPDATE services SET title=replace(title,' & Development',''), subtitle=replace(subtitle,'/Property Development',''),
     scope=btrim(replace(scope,'Property Development',''), E'\\r\\n') WHERE slug='real-estate'`,
);
for (const old of [
  " Our **Property Development** service covers planning, development, and execution of residential and commercial projects, delivering value-driven and sustainable real estate solutions.",
  " Our Property Development service covers planning, development, and execution of residential and commercial projects, delivering value-driven and sustainable real estate solutions.",
]) {
  await client.query("UPDATE services SET description=replace(description,$1,''), intro=replace(intro,$1,'') WHERE slug='real-estate'", [old]);
}

// settings: summary lines, footer list and quote form options
for (const [key, old, next] of [
  ["seo_description", "design, construction and property development", "design, construction, consultancy and project management"],
  ["blog_intro", "design, construction and property development", "design, construction, consultancy and project management"],
  ["footer_services", "Property Development", "Consultancy and Project Management"],
  ["quote_types", "Project Management\nReal Estate Consultancy\nProperty Development\n", "Consultancy and Project Management\nReal Estate Consultancy\n"],
]) {
  // textareas saved from /admin may use CRLF line breaks
  await client.query("UPDATE settings SET value=replace(replace(value, E'\\r', ''), $2, $3) WHERE key=$1 AND strpos(replace(value, E'\\r', ''), $2) > 0", [key, old, next]);
}

// every list of services uses the client's four names
for (const [key, value] of [
  ["footer_services", "Architectural Design\nConstruction Services\nReal Estate Services\nConsultancy and Project Management"],
  ["quote_types", "Architectural Design\nConstruction Services\nReal Estate Services\nConsultancy and Project Management\nOther"],
]) {
  await client.query("UPDATE settings SET value=$2 WHERE key=$1", [key, value]);
}

// sentences that name the services (only the old wording is replaced)
for (const [old, next] of [
  [
    "architectural design, construction, consultancy and project management",
    "architectural design, construction services, real estate services, and consultancy and project management"
  ],
  [
    "Architectural design, construction, real estate, consultancy and project management",
    "Architectural design, construction services, real estate services, and consultancy and project management"
  ],
  [
    "design, construction, consultancy and project management",
    "architectural design, construction services, real estate services, and consultancy and project management"
  ],
  [
    "design, construction, consultancy or project management",
    "architectural design, construction services, real estate services, or consultancy and project management"
  ],
  [
    "offers a comprehensive range of services, from design and planning to construction and finishing",
    "offers architectural design, construction services, real estate services, and consultancy and project management"
  ],
  [
    "offering a comprehensive range of services, from design and planning to construction and finishing",
    "offering architectural design, construction services, real estate services, and consultancy and project management"
  ],
  [
    "design, planning, construction and finishing",
    "architectural design, construction services, real estate services, and consultancy and project management"
  ],
  [
    "covers conceptual design, architectural design, construction and project management",
    "covers architectural design, construction services, real estate services, and consultancy and project management"
  ]
]) {
  await client.query("UPDATE settings SET value=replace(value,$1,$2) WHERE strpos(value,$1) > 0", [old, next]);
  await client.query("UPDATE faqs SET answer=replace(answer,$1,$2) WHERE strpos(answer,$1) > 0", [old, next]);
}

// new office address and map location; FAQ answers that quote the old address follow
const address = "112 Muritala Mohammed Way, Ebute Meta, Lagos";
const { rows: [was] } = await client.query("SELECT value FROM settings WHERE key='address'");
if (was?.value && was.value !== address) {
  await client.query("UPDATE faqs SET answer=replace(answer,$1,$2) WHERE strpos(answer,$1) > 0", [was.value, address]);
}
for (const [key, value] of [["address", address], ["map_query", "112 Murtala Muhammed Way, Ebute Metta, Lagos, Nigeria"]]) {
  await client.query("UPDATE settings SET value=$2 WHERE key=$1", [key, value]);
}

await client.query("INSERT INTO migrations (name) VALUES ($1)", [NAME]);
await client.query("COMMIT");
console.log("services updated");
await client.end();
