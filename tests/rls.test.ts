/**
 * Sécurité de la base : l'API Data de Supabase (clé publique) ne doit rien pouvoir lire ni écrire.
 * On rejoue les vraies migrations avec les rôles anon / authenticated, comme sur Supabase.
 */
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { createTestDatabase } from "./helpers/db";

const TABLES = ["members", "settings", "sessions", "bookmarks", "reading_progress"];
let client: PGlite;

beforeAll(async () => {
  ({ client } = await createTestDatabase());
  await client.exec(`
    insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000001', 'a@b.c');
    insert into members (user_id, role, name, slug) values ('00000000-0000-0000-0000-000000000001', 'owner', 'Sara', 'sara');
  `);
});

describe("RLS & privilèges", () => {
  it("RLS est activé sur toutes les tables de l'application", async () => {
    const result = await client.query<{ relname: string; relrowsecurity: boolean }>(
      "select relname, relrowsecurity from pg_class where relname = any($1) and relkind = 'r'",
      [TABLES],
    );
    expect(result.rows).toHaveLength(TABLES.length);
    for (const row of result.rows) expect(row.relrowsecurity, row.relname).toBe(true);
  });

  it.each(["anon", "authenticated"])("le rôle %s n'a aucun privilège sur les tables", async (role) => {
    for (const table of TABLES) {
      const result = await client.query<{ ok: boolean }>(
        `select (has_table_privilege('${role}', 'public.${table}', 'select')
              or has_table_privilege('${role}', 'public.${table}', 'insert')
              or has_table_privilege('${role}', 'public.${table}', 'update')
              or has_table_privilege('${role}', 'public.${table}', 'delete')) as ok`,
      );
      expect(result.rows[0].ok, `${role} sur ${table}`).toBe(false);
    }
  });

  it("une lecture avec la clé publique (rôle anon) est refusée", async () => {
    await client.exec("set role anon");
    try {
      await expect(client.query("select * from public.members")).rejects.toThrow(/permission denied/i);
      await expect(client.query("insert into public.settings (id) values (1)")).rejects.toThrow(/permission denied/i);
    } finally {
      await client.exec("reset role");
    }
  });

  it("même un utilisateur connecté (rôle authenticated) ne voit rien via l'API Data", async () => {
    await client.exec("set role authenticated");
    try {
      await expect(client.query("select * from public.sessions")).rejects.toThrow(/permission denied/i);
    } finally {
      await client.exec("reset role");
    }
  });

  it("le rôle de l'application (postgres) continue de fonctionner", async () => {
    const result = await client.query<{ count: number }>("select count(*)::int as count from public.members");
    expect(result.rows[0].count).toBe(1);
  });
});

describe("contraintes d'intégrité", () => {
  it("refuse un type de session, une maîtrise ou une durée invalides directement en base", async () => {
    const base = "insert into sessions (member_id, kind, start_surah, start_ayah, end_surah, end_ayah, verse_count, points, minutes, mastery)";
    await expect(client.query(`${base} values (1, 'admin', 1, 1, 1, 1, 1, 1, 0, null)`)).rejects.toThrow();
    await expect(client.query(`${base} values (1, 'hifz', 1, 1, 1, 1, 1, 1, 0, 9)`)).rejects.toThrow();
    await expect(client.query(`${base} values (1, 'tilawa', 1, 1, 1, 1, 1, 1, 5000, null)`)).rejects.toThrow();
    await expect(client.query(`${base} values (1, 'tilawa', 1, 1, 1, 1, 0, 1, 0, null)`)).rejects.toThrow();
    await expect(client.query(`${base} values (1, 'tilawa', 1, 1, 1, 1, 1, 1, 10, null)`)).resolves.toBeDefined();
  });
  it("un seul cercle (settings.id = 1)", async () => {
    await expect(client.query("insert into settings (id) values (2)")).rejects.toThrow();
  });
});
