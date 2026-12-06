/**
 * pnpm db:reset — DESTRUCTIVE. Deletes every table, view, sequence and enum type in the
 * `public` schema of the database in DATABASE_URL (including _prisma_migrations), so that
 * `pnpm db:setup` can start from an empty database. Extensions (vector, pgcrypto) are kept.
 *
 * It lists what will be deleted and asks you to type the database name before doing anything.
 */
import path from "node:path";
import readline from "node:readline/promises";
import { config as loadEnv } from "dotenv";
import pg from "pg";

loadEnv({ path: path.resolve(import.meta.dirname, "../../../.env"), quiet: true });

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set in .env");
const client = new pg.Client({ connectionString: url, enableChannelBinding: url.includes("channel_binding=require") });
const q = (id: string) => `"${id.replace(/"/g, '""')}"`;

async function main() {
  await client.connect();
  const { rows: [{ db }] } = await client.query("select current_database() as db");

  const tables = (await client.query(`select tablename as name from pg_tables where schemaname = 'public' order by 1`)).rows;
  const views = (await client.query(`select viewname as name from pg_views where schemaname = 'public' order by 1`)).rows;
  // Exclude objects that belong to an extension (e.g. vector's own types)
  const types = (
    await client.query(`
      select t.typname as name from pg_type t
      join pg_namespace n on n.oid = t.typnamespace
      where n.nspname = 'public' and t.typtype in ('e', 'd', 'c')
        and not exists (select 1 from pg_depend d where d.objid = t.oid and d.deptype = 'e')
        and not exists (select 1 from pg_class c where c.reltype = t.oid and c.relkind in ('r','v','m','p','f'))
      order by 1`)
  ).rows;
  const sequences = (await client.query(`select sequencename as name from pg_sequences where schemaname = 'public' order by 1`)).rows;

  console.log(`\nDatabase: ${db}`);
  console.log(`Will DELETE from schema "public":`);
  console.log(`  ${tables.length} tables: ${tables.map((t) => t.name).join(", ") || "-"}`);
  console.log(`  ${views.length} views, ${sequences.length} sequences`);
  console.log(`  ${types.length} types: ${types.map((t) => t.name).join(", ") || "-"}`);
  console.log(`Extensions are kept.\n`);

  if (tables.length + views.length + types.length + sequences.length === 0) {
    console.log("Nothing to delete. The database is already empty.");
    return;
  }

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = (await rl.question(`This cannot be undone. Type the database name (${db}) to confirm: `)).trim();
  rl.close();
  if (answer !== db) {
    console.log("Cancelled. Nothing was deleted.");
    return;
  }

  await client.query("begin");
  try {
    for (const v of views) await client.query(`drop view if exists public.${q(v.name)} cascade`);
    for (const t of tables) await client.query(`drop table if exists public.${q(t.name)} cascade`);
    for (const s of sequences) await client.query(`drop sequence if exists public.${q(s.name)} cascade`);
    for (const t of types) await client.query(`drop type if exists public.${q(t.name)} cascade`);
    await client.query("commit");
  } catch (e) {
    await client.query("rollback");
    throw e;
  }
  console.log(`\nDone. "${db}" is empty. Next: pnpm db:setup`);
}

main()
  .catch((e) => {
    console.error(`Reset failed, nothing was changed: ${e.message}`);
    process.exitCode = 1;
  })
  .finally(() => client.end());
