import { describe, expect, it } from "vitest";
import { SURAHS, TOTAL_QURAN_VERSES, countVerses, formatRange, normalizeSearch, validateRange } from "./quran";

describe("référentiel du Coran", () => {
  it("114 sourates et 6236 versets au total", () => {
    expect(SURAHS).toHaveLength(114);
    expect(SURAHS.reduce((sum, surah) => sum + surah.verses, 0)).toBe(TOTAL_QURAN_VERSES);
  });
  it("ids consécutifs 1..114", () => {
    SURAHS.forEach((surah, index) => expect(surah.id).toBe(index + 1));
  });
});

describe("validateRange / countVerses", () => {
  it("accepte une plage valide", () => {
    expect(validateRange(1, 1, 1, 7)).toBeNull();
    expect(countVerses(1, 1, 1, 7)).toBe(7);
  });
  it("refuse sourate 0, 115, versets 0 et hors limites, fin avant début", () => {
    expect(validateRange(0, 1, 1, 1)).not.toBeNull();
    expect(validateRange(115, 1, 115, 1)).not.toBeNull();
    expect(validateRange(1, 0, 1, 1)).not.toBeNull();
    expect(validateRange(1, 1, 1, 8)).not.toBeNull();
    expect(validateRange(2, 5, 1, 3)).not.toBeNull();
    expect(validateRange(1, 1.5, 1, 3)).not.toBeNull();
  });
  it("compte un seul verset", () => {
    expect(countVerses(2, 255, 2, 255)).toBe(1);
  });
});

describe("formatRange / normalizeSearch", () => {
  it("formate une plage dans une sourate et entre sourates", () => {
    expect(formatRange(1, 1, 1, 7)).toBe("Al-Fatiha · 1–7");
    expect(formatRange(112, 1, 114, 6)).toBe("Al-Ikhlas 1 → An-Nas 6");
  });
  it("normalise les accents et apostrophes", () => {
    expect(normalizeSearch("  Al-Ma'idah ")).toBe("almaidah");
    expect(normalizeSearch("Médine")).toBe("medine");
  });
});
