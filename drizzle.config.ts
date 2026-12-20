import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

// drizzle-kit ne lit pas .env.local tout seul (c'est Next.js qui le fait).
config({ path: [".env.local", ".env"] });

// Les migrations utilisent de préférence DATABASE_URL_MIGRATE : le « Session pooler »
// de Supabase (port 5432) ou la connexion directe. Le « Transaction pooler » (6543)
// reste réservé au runtime de l'application.
const url = process.env.DATABASE_URL_MIGRATE ?? process.env.DATABASE_URL;

if (!url) {
  throw new Error("Définissez DATABASE_URL_MIGRATE (ou DATABASE_URL) avant de lancer drizzle-kit.");
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url },
  // Ne gérer que le schéma `public` : les schémas `auth`, `storage`… appartiennent à Supabase.
  schemaFilter: ["public"],
});
