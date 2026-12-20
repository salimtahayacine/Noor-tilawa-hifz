import { describe, expect, it } from "vitest";
import { isSameOrigin } from "./origin";

const request = (headers: Record<string, string>) => new Request("https://noor.example/api/sessions", { method: "POST", headers });

describe("isSameOrigin (CSRF)", () => {
  it("accepte une requête du même site", () => {
    expect(isSameOrigin(request({ origin: "https://noor.example", host: "noor.example" }))).toBe(true);
    expect(isSameOrigin(request({ "sec-fetch-site": "same-origin" }))).toBe(true);
  });
  it("accepte un client sans en-tête Origin (curl, tests) : il n'a pas nos cookies de navigateur", () => {
    expect(isSameOrigin(request({}))).toBe(true);
  });
  it("refuse un autre site", () => {
    expect(isSameOrigin(request({ origin: "https://evil.example", host: "noor.example" }))).toBe(false);
    expect(isSameOrigin(request({ "sec-fetch-site": "cross-site" }))).toBe(false);
    expect(isSameOrigin(request({ "sec-fetch-site": "same-site" }))).toBe(false);
  });
  it("utilise x-forwarded-host derrière le proxy Vercel", () => {
    expect(isSameOrigin(request({ origin: "https://noor.example", host: "internal", "x-forwarded-host": "noor.example" }))).toBe(true);
  });
  it("refuse une origine illisible", () => {
    expect(isSameOrigin(request({ origin: "not a url", host: "noor.example" }))).toBe(false);
  });
});
