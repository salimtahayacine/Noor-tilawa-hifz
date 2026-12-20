import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";

const MIGRATIONS_DIR = join(process.cwd(), "drizzle");

/**
 * Vraie base Postgres en mémoire (PGlite) + les VRAIES migrations du dossier drizzle/.
 * On simule seulement ce que Supabase fournit : le schéma `auth.users` et les rôles anon / authenticated.
 */
export async function createTestDatabase() {
  const client = new PGlite();
  await client.exec(`
    create schema auth;
    create table auth.users (id uuid primary key default gen_random_uuid(), email text);
    create role anon nologin;
    create role authenticated nologin;
    grant usage on schema public to anon, authenticated;
    grant usage on schema auth to anon, authenticated;
  `);
  // Comme sur Supabase : les privilèges par défaut donnent tout à anon/authenticated sur les futures tables.
  await client.exec(`
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant all on sequences to anon, authenticated;
  `);

  const files = readdirSync(MIGRATIONS_DIR).filter((file) => file.endsWith(".sql")).sort();
  for (const file of files) {
    const sql = readFileSync(join(MIGRATIONS_DIR, file), "utf8");
    for (const statement of sql.split("--> statement-breakpoint")) {
      if (statement.trim()) await client.exec(statement);
    }
  }

  return { client, db: drizzle(client) };
}

export async function addAuthUser(client: PGlite, email: string) {
  const result = await client.query<{ id: string }>("insert into auth.users (email) values ($1) returning id", [email]);
  return result.rows[0].id;
}
