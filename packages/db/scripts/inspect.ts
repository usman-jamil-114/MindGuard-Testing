/**
 * pnpm db:inspect — READ-ONLY. Lists what already exists in the database from DATABASE_URL:
 * schemas, tables (with row counts), enum types, and Prisma migration history.
 * Changes nothing.
 */
import path from "node:path";
import { config as loadEnv } from "dotenv";
import pg from "pg";

loadEnv({ path: path.resolve(import.meta.dirname, "../../../.env"), quiet: true });

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set in .env");
const client = new pg.Client({ connectionString: url, enableChannelBinding: url.includes("channel_binding=require") });

async function main() {
  await client.connect();
  const db = await client.query("select current_database() as db, version() as v");
  console.log(`Database: ${db.rows[0].db}\n${String(db.rows[0].v).split(",")[0]}\n`);

  const tables = await client.query(`
    select table_schema, table_name from information_schema.tables
    where table_type = 'BASE TABLE' and table_schema not in ('pg_catalog', 'information_schema')
    order by table_schema, table_name`);
  console.log(`Tables (${tables.rowCount}):`);
  for (const t of tables.rows) {
    const c = await client.query(`select count(*)::int as n from "${t.table_schema}"."${t.table_name}"`);
    console.log(`  ${t.table_schema}.${t.table_name}  — ${c.rows[0].n} rows`);
  }

  const enums = await client.query(`
    select n.nspname as schema, t.typname as name from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where t.typtype = 'e' order by 1, 2`);
  console.log(`\nEnum types (${enums.rowCount}): ${enums.rows.map((e) => e.name).join(", ") || "none"}`);

  const ext = await client.query("select extname from pg_extension order by 1");
  console.log(`Extensions: ${ext.rows.map((e) => e.extname).join(", ")}`);

  const hasMig = tables.rows.some((t) => t.table_name === "_prisma_migrations");
  if (hasMig) {
    const m = await client.query(
      `select migration_name, finished_at is not null as finished, rolled_back_at is not null as rolled_back from _prisma_migrations order by started_at`,
    );
    console.log("\nPrisma migrations:");
    for (const r of m.rows) console.log(`  ${r.migration_name}  finished=${r.finished} rolled_back=${r.rolled_back}`);
  }
}

main()
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  })
  .finally(() => client.end());
