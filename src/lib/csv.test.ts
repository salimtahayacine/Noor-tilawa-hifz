import { describe, expect, it } from "vitest";
import { csvCell } from "./csv";

describe("csvCell", () => {
  it("double les guillemets et entoure de guillemets", () => {
    expect(csvCell('dit "ok"')).toBe('"dit ""ok"""');
  });
  it("null devient vide, les nombres restent tels quels", () => {
    expect(csvCell(null)).toBe('""');
    expect(csvCell(-5)).toBe('"-5"');
  });
  it("neutralise l'injection de formule (= + - @)", () => {
    expect(csvCell("=HYPERLINK(\"http://evil\")")).toBe('"\'=HYPERLINK(""http://evil"")"');
    expect(csvCell("+1")).toBe('"\'+1"');
    expect(csvCell("-1")).toBe('"\'-1"');
    expect(csvCell("@SUM(A1)")).toBe('"\'@SUM(A1)"');
  });
});
