import { describe, expect, it } from "vitest";
import { buildPoolConfig } from "./connection";

const supabase = "postgresql://postgres.abcd:p%40ss@aws-0-eu-west-3.pooler.supabase.com:6543/postgres";

describe("buildPoolConfig", () => {
  it("exige DATABASE_URL", () => {
    expect(() => buildPoolConfig({})).toThrow(/DATABASE_URL/);
  });
  it("refuse une URL invalide ou d'un autre protocole", () => {
    expect(() => buildPoolConfig({ DATABASE_URL: "n'importe quoi" })).toThrow();
    expect(() => buildPoolConfig({ DATABASE_URL: "mysql://u:p@h/db" })).toThrow(/postgresql/);
  });
  it("serverless : 1 connexion par instance, SSL chiffré sans vérification par défaut", () => {
    const config = buildPoolConfig({ DATABASE_URL: supabase });
    expect(config.max).toBe(1);
    expect(config.ssl).toEqual({ rejectUnauthorized: false });
    expect(config.idleTimeoutMillis).toBeLessThanOrEqual(10_000);
  });
  it("vérifie le certificat si DATABASE_SSL_CA est fourni", () => {
    const config = buildPoolConfig({ DATABASE_URL: supabase, DATABASE_SSL_CA: "-----BEGIN CERTIFICATE-----\\nABC\\n-----END CERTIFICATE-----" });
    expect(config.ssl).toMatchObject({ rejectUnauthorized: true });
    expect((config.ssl as { ca: string }).ca).toContain("\nABC\n");
  });
  it("retire sslmode de l'URL (sinon pg impose verify-full)", () => {
    const config = buildPoolConfig({ DATABASE_URL: `${supabase}?sslmode=require` });
    expect(config.connectionString).not.toContain("sslmode");
  });
  it("pas de SSL en local", () => {
    expect(buildPoolConfig({ DATABASE_URL: "postgresql://postgres:postgres@127.0.0.1:5432/app" }).ssl).toBe(false);
    expect(buildPoolConfig({ DATABASE_URL: "postgresql://postgres:postgres@localhost:5432/app" }).ssl).toBe(false);
  });
  it("DATABASE_POOL_MAX est borné", () => {
    expect(buildPoolConfig({ DATABASE_URL: supabase, DATABASE_POOL_MAX: "4" }).max).toBe(4);
    expect(buildPoolConfig({ DATABASE_URL: supabase, DATABASE_POOL_MAX: "500" }).max).toBe(1);
    expect(buildPoolConfig({ DATABASE_URL: supabase, DATABASE_POOL_MAX: "abc" }).max).toBe(1);
  });
});
