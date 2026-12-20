import type { PoolConfig } from "pg";

type Env = Record<string, string | undefined>;

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

/**
 * Construit la configuration du Pool `pg` à partir de DATABASE_URL.
 *
 * Choix adaptés à Vercel (serverless) + pooler Supabase :
 * - `max` = 1 par défaut : le pool vit dans l'instance de fonction ; le vrai pooling est fait
 *   par Supavisor (Transaction pooler, port 6543). Plusieurs instances x plusieurs connexions
 *   épuiseraient vite les connexions Postgres.
 * - `sslmode` retiré de l'URL : `pg` interprète `sslmode=require` comme « vérifier le certificat »
 *   (verify-full) et échoue sur la chaîne de certificats Supabase. On fixe donc `ssl` nous-mêmes :
 *     • DATABASE_SSL_CA fourni  -> chiffrement + vérification du certificat (recommandé),
 *     • sinon                   -> chiffrement sans vérification (= `require` de la doc Supabase),
 *     • hôte local              -> pas de SSL (développement).
 * - pas de requêtes préparées nommées : le Transaction pooler ne les supporte pas, et
 *   drizzle + node-postgres n'en crée pas sauf appel explicite à `.prepare()` (à éviter).
 */
export function buildPoolConfig(env: Env = process.env): PoolConfig {
  const raw = env.DATABASE_URL?.trim();
  if (!raw) {
    throw new Error("DATABASE_URL est requise (voir .env.example).");
  }

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error(
      "DATABASE_URL est invalide. Si le mot de passe contient des caractères spéciaux (@ : / ? # %), encodez-le en URL (encodeURIComponent).",
    );
  }
  if (url.protocol !== "postgres:" && url.protocol !== "postgresql:") {
    throw new Error("DATABASE_URL doit commencer par postgresql://");
  }

  const sslmode = url.searchParams.get("sslmode");
  url.searchParams.delete("sslmode");

  const isLocal = LOCAL_HOSTS.has(url.hostname);
  const ca = env.DATABASE_SSL_CA?.replace(/\\n/g, "\n").trim();

  let ssl: PoolConfig["ssl"];
  if (sslmode === "disable" || (isLocal && !sslmode && !ca)) {
    ssl = false;
  } else if (ca) {
    ssl = { ca, rejectUnauthorized: true };
  } else {
    ssl = { rejectUnauthorized: false };
  }

  const parsedMax = Number(env.DATABASE_POOL_MAX);
  const max = Number.isInteger(parsedMax) && parsedMax >= 1 && parsedMax <= 10 ? parsedMax : 1;

  return {
    connectionString: url.toString(),
    ssl,
    max,
    // Libère vite les connexions inactives : en serverless, une instance gelée garde sinon un socket mort.
    idleTimeoutMillis: 5_000,
    connectionTimeoutMillis: 10_000,
    allowExitOnIdle: true,
  };
}
