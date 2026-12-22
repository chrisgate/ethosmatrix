// One-off, safe to re-run: applies the client's service changes to an existing database.
//  - "Development" is no longer named as a service; "Consultancy and Project Management" takes its place
//  - the standalone "Development" card is replaced by "Consultancy and Project Management"
// Only the old wording is replaced, so other edits made in /admin are kept.
// Usage: node --env-file=.env.local scripts/migrate-services.mjs   (in Coolify: set DATABASE_URL, run `node scripts/migrate-services.mjs`)
import pg from "pg";

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

const pmDesc = "We offer professional **Consultancy services** to guide clients in informed property decisions and strategic investments, alongside comprehensive **Project Management** to oversee planning, coordination, budgeting, and timely delivery.";
await pool.query(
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
  await pool.query("UPDATE services SET description=replace(description,$1,$2), intro=replace(intro,$1,$2) WHERE slug='construction'", [old, next]);
}
await pool.query("UPDATE services SET scope=btrim(replace(scope,'Development',''), E'\\r\\n') WHERE slug='construction'");

// real estate: drop "& Development" and the Property Development text
await pool.query(
  `UPDATE services SET title=replace(title,' & Development',''), subtitle=replace(subtitle,'/Property Development',''),
     scope=btrim(replace(scope,'Property Development',''), E'\\r\\n') WHERE slug='real-estate'`,
);
for (const old of [
  " Our **Property Development** service covers planning, development, and execution of residential and commercial projects, delivering value-driven and sustainable real estate solutions.",
  " Our Property Development service covers planning, development, and execution of residential and commercial projects, delivering value-driven and sustainable real estate solutions.",
]) {
  await pool.query("UPDATE services SET description=replace(description,$1,''), intro=replace(intro,$1,'') WHERE slug='real-estate'", [old]);
}

// settings: summary lines, footer list and quote form options
for (const [key, old, next] of [
  ["seo_description", "design, construction and property development", "design, construction, consultancy and project management"],
  ["blog_intro", "design, construction and property development", "design, construction, consultancy and project management"],
  ["footer_services", "Property Development", "Consultancy and Project Management"],
  ["quote_types", "Project Management\nReal Estate Consultancy\nProperty Development\n", "Consultancy and Project Management\nReal Estate Consultancy\n"],
]) {
  // textareas saved from /admin may use CRLF line breaks
  await pool.query("UPDATE settings SET value=replace(replace(value, E'\\r', ''), $2, $3) WHERE key=$1 AND strpos(replace(value, E'\\r', ''), $2) > 0", [key, old, next]);
}

// every list of services uses the client's four names
for (const [key, value] of [
  ["footer_services", "Architectural Design\nConstruction Services\nReal Estate Services\nConsultancy and Project Management"],
  ["quote_types", "Architectural Design\nConstruction Services\nReal Estate Services\nConsultancy and Project Management\nOther"],
]) {
  await pool.query("UPDATE settings SET value=$2 WHERE key=$1", [key, value]);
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
  await pool.query("UPDATE settings SET value=replace(value,$1,$2) WHERE strpos(value,$1) > 0", [old, next]);
  await pool.query("UPDATE faqs SET answer=replace(answer,$1,$2) WHERE strpos(answer,$1) > 0", [old, next]);
}

// new office address and map location; FAQ answers that quote the old address follow
const address = "112 Muritala Mohammed Way, Ebute Meta, Lagos";
const { rows: [was] } = await pool.query("SELECT value FROM settings WHERE key='address'");
if (was?.value && was.value !== address) {
  await pool.query("UPDATE faqs SET answer=replace(answer,$1,$2) WHERE strpos(answer,$1) > 0", [was.value, address]);
}
for (const [key, value] of [["address", address], ["map_query", "112 Murtala Muhammed Way, Ebute Metta, Lagos, Nigeria"]]) {
  await pool.query("UPDATE settings SET value=$2 WHERE key=$1", [key, value]);
}

console.log("services updated");
await pool.end();
