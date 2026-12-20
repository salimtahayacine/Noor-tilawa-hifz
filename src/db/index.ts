import { attachDatabasePool } from "@vercel/functions";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { buildPoolConfig } from "./connection";

type Database = NodePgDatabase;

const globalForDb = globalThis as typeof globalThis & {
  __noorPool?: Pool;
  __noorDb?: Database;
};

function createDb(): Database {
  if (globalForDb.__noorDb) return globalForDb.__noorDb;
  const pool = new Pool(buildPoolConfig());
  // Une erreur sur une connexion inactive ne doit pas faire tomber le process.
  pool.on("error", (error) => console.error("Erreur du pool Postgres", error.message));
  // Vercel (Fluid compute) : ferme proprement les connexions inactives avant la mise en veille.
  attachDatabasePool(pool);
  const database = drizzle(pool);
  globalForDb.__noorPool = pool;
  globalForDb.__noorDb = database;
  return database;
}

/**
 * Client Drizzle créé à la première requête (et non à l'import) : `next build` n'a donc pas
 * besoin de DATABASE_URL, et une variable manquante donne une erreur claire à l'exécution.
 */
export const db: Database = new Proxy({} as Database, {
  get(_target, property) {
    const real = createDb();
    const value = Reflect.get(real, property, real);
    return typeof value === "function" ? value.bind(real) : value;
  },
});
