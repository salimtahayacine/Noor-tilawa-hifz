import { describe, expect, it } from "vitest";
import { safeNextPath } from "./redirect";

describe("safeNextPath (anti open-redirect)", () => {
  it("garde les chemins internes", () => {
    expect(safeNextPath("/journal")).toBe("/journal");
    expect(safeNextPath("/lire?surah=18&verse=10")).toBe("/lire?surah=18&verse=10");
  });
  it("retombe sur la valeur par défaut pour tout le reste", () => {
    for (const bad of ["https://evil.com", "//evil.com", "/\\evil.com", "javascript:alert(1)", "evil.com", "", null, undefined, "/\t/evil.com", "/%0d%0a", "\n/evil"]) {
      const result = safeNextPath(bad as string | null | undefined);
      expect(result === "/" || result.startsWith("/")).toBe(true);
      expect(result.startsWith("//")).toBe(false);
    }
    expect(safeNextPath("https://evil.com")).toBe("/");
    expect(safeNextPath("//evil.com")).toBe("/");
    expect(safeNextPath("/\\evil.com")).toBe("/");
    expect(safeNextPath("javascript:alert(1)", "/x")).toBe("/x");
  });
  it("refuse les chemins qui deviennent « // » après normalisation (., .., %2e)", () => {
    for (const bad of ["/.//evil.com", "/..//evil.com", "/a/..//evil.com", "/%2e//evil.com", "/./\\evil.com", "/%2E%2E//evil.com"]) {
      expect(safeNextPath(bad, "/safe"), bad).toBe("/safe");
    }
  });
  it("ne renvoie jamais un résultat commençant par « // » ni un chemin /login ou /auth", () => {
    const samples = ["/", "/journal", "/x/../y", "/a//b", "///evil.com", "/login", "/login?next=/login", "/auth/callback"];
    for (const value of samples) {
      const result = safeNextPath(value, "/");
      expect(result.startsWith("//"), value).toBe(false);
      expect(/^\/(login|auth)/.test(result), value).toBe(false);
    }
  });
});
