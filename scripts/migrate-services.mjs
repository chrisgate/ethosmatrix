// One-off, safe to re-run: applies the client's service changes to an existing database.
//  - "Real Estate Services" becomes "Real Estate Services & Development"
//  - "Development" moves under Construction Services
//  - the standalone "Development" card is replaced by "Consultancy and Project Management"
// Usage: node --env-file=.env.local scripts/migrate-services.mjs   (in Coolify: set DATABASE_URL, run `node scripts/migrate-services.mjs`)
import pg from "pg";

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const strip = (s) => s.replace(/\*\*/g, "");

const conDesc = "Our construction services ensure quality, efficiency, and durability at every stage. We handle **Renovation** and **Remodeling** to upgrade and transform existing spaces, alongside **Development**, from concept creation and feasibility studies to execution and completion.";
await pool.query(
  "UPDATE services SET description=$1, intro=$2, scope=$3 WHERE slug='construction'",
  [conDesc, strip(conDesc), "Renovation\nRemodeling\nDevelopment"],
);

await pool.query(
  "UPDATE services SET title='Real Estate Services & Development', subtitle='Consultancy Services/Property Development' WHERE slug='real-estate'",
);

const pmDesc = "We offer professional **Consultancy services** to guide clients in informed property decisions and strategic investments, alongside comprehensive **Project Management** to oversee planning, coordination, budgeting, and timely delivery.";
await pool.query(
  `UPDATE services SET title='Consultancy and Project Management', subtitle='Consultancy/Project Management', slug='consultancy',
     description=$1, intro=$2, scope=$3, related_category='Project Management'
   WHERE slug IN ('development','consultancy')`,
  [pmDesc, strip(pmDesc), "Consultancy services\nProject Management"],
);
console.log("services updated");
await pool.end();
