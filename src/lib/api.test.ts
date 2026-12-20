import { describe, expect, it } from "vitest";
import { asInteger, asText, parseId, readJson } from "./api";

describe("asInteger", () => {
  it("accepte les entiers", () => {
    expect(asInteger(5)).toBe(5);
    expect(asInteger("12")).toBe(12);
    expect(asInteger(" 7 ")).toBe(7);
    expect(asInteger("-3")).toBe(-3);
  });
  it("refuse tout le reste (piège Number('') === 0)", () => {
    for (const bad of ["", " ", null, undefined, "12abc", "1.5", 1.5, NaN, "1e3", {}, [], true, "0x10", "99999999999"]) {
      expect(asInteger(bad)).toBeNull();
    }
  });
});

describe("parseId", () => {
  it("n'accepte que des chiffres", () => {
    expect(parseId("42")).toBe(42);
    for (const bad of ["", "-1", "1 OR 1=1", "1;drop table members", "abc", "1.5", "9999999999"]) expect(parseId(bad)).toBeNull();
  });
});

describe("asText", () => {
  it("coupe et nettoie ; non-texte -> vide", () => {
    expect(asText("  salam  ", 10)).toBe("salam");
    expect(asText("abcdef", 3)).toBe("abc");
    expect(asText(42, 10)).toBe("");
    expect(asText(null, 10)).toBe("");
  });
});

describe("readJson", () => {
  it("renvoie null pour un corps invalide, vide ou non-objet", async () => {
    const make = (body: string) => new Request("https://x.test", { method: "POST", body });
    expect(await readJson(make("{"))).toBeNull();
    expect(await readJson(make(""))).toBeNull();
    expect(await readJson(make("[1,2]"))).toBeNull();
    expect(await readJson(make("null"))).toBeNull();
    expect(await readJson(make('{"a":1}'))).toEqual({ a: 1 });
  });
});
