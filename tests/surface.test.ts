/**
 * Filet de sécurité : TOUTE route API doit passer par une garde d'authentification.
 * Si quelqu'un ajoute demain une route sans garde, ce test échoue.
 */
import { readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { globSync } from "node:fs";
import { describe, expect, it } from "vitest";

const API_DIR = join(process.cwd(), "src/app/api");
const PUBLIC_ROUTES = new Set(["health/route.ts"]); // sonde minimale, ne renvoie aucune donnée
const GUARDS = /requireActor|requireOwner|getVerifiedUser/;

const routes = globSync("**/route.ts", { cwd: API_DIR });

describe("surface d'attaque de l'API", () => {
  it("trouve bien les routes", () => {
    expect(routes.length).toBeGreaterThan(10);
  });

  it.each(routes.sort())("%s est protégée", (route) => {
    if (PUBLIC_ROUTES.has(route)) return;
    const source = readFileSync(join(API_DIR, route), "utf8");
    expect(source, `${relative(process.cwd(), join(API_DIR, route))} n'appelle aucune garde`).toMatch(GUARDS);
  });

  it("aucune route ne lit memberId / userId dans le corps de la requête", () => {
    for (const route of routes) {
      const source = readFileSync(join(API_DIR, route), "utf8");
      expect(source, route).not.toMatch(/body\.(memberId|userId|role)/);
    }
  });

  it("l'ancienne route ouverte POST /api/members (ajout sans compte) n'existe plus", () => {
    expect(routes).not.toContain("members/route.ts");
  });

  it("les routes qui modifient des données vérifient l'origine (requireActor(request))", () => {
    for (const route of routes) {
      const source = readFileSync(join(API_DIR, route), "utf8");
      if (!/export async function (POST|PATCH|PUT|DELETE)/.test(source)) continue;
      if (route === "join/route.ts") {
        expect(source).toMatch(/isSameOrigin\(request\)/);
        continue;
      }
      expect(source, route).toMatch(/require(Actor|Owner)\(request\)/);
    }
  });
});
