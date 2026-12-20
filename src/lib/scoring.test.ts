import { describe, expect, it } from "vitest";
import { buildSessionValues, calculatePoints, calculateStreak, dayKey, startOfWeek } from "./scoring";

const rules = { tilawaRate: 10, hifzRate: 25, masteryBonus: 5 };

describe("calculatePoints", () => {
  it("tilawa : versets x taux", () => {
    expect(calculatePoints("tilawa", 10, null, rules)).toBe(100);
  });
  it("hifz : versets x taux + maîtrise x bonus", () => {
    expect(calculatePoints("hifz", 10, 4, rules)).toBe(10 * 25 + 4 * 5);
  });
  it("hifz : la maîtrise est bornée entre 1 et 5 (anti-triche)", () => {
    expect(calculatePoints("hifz", 1, 99, rules)).toBe(25 + 5 * 5);
    expect(calculatePoints("hifz", 1, -10, rules)).toBe(25 + 1 * 5);
  });
  it("hifz sans maîtrise : valeur neutre 3", () => {
    expect(calculatePoints("hifz", 1, null, rules)).toBe(25 + 3 * 5);
  });
});

describe("buildSessionValues", () => {
  it("compte les versets d'une plage qui traverse des sourates (Al-Ikhlas 1 → An-Nas 6 = 15)", () => {
    const result = buildSessionValues({ kind: "tilawa", startSurah: 112, startAyah: 1, endSurah: 114, endAyah: 6, mastery: null, rules });
    expect(result).toEqual({ verseCount: 15, points: 150 });
  });
  it("refuse une plage inversée", () => {
    const result = buildSessionValues({ kind: "tilawa", startSurah: 2, startAyah: 10, endSurah: 2, endAyah: 5, mastery: null, rules });
    expect("error" in result).toBe(true);
  });
  it("refuse un verset hors sourate", () => {
    const result = buildSessionValues({ kind: "tilawa", startSurah: 1, startAyah: 1, endSurah: 1, endAyah: 8, mastery: null, rules });
    expect("error" in result).toBe(true);
  });
  it("refuse plus de 1000 versets par session", () => {
    const result = buildSessionValues({ kind: "tilawa", startSurah: 2, startAyah: 1, endSurah: 7, endAyah: 206, mastery: null, rules });
    expect("error" in result).toBe(true);
  });
});

describe("dates", () => {
  it("la semaine commence le lundi à minuit", () => {
    const wednesday = new Date(2026, 11, 16, 15, 30); // mercredi 16 déc. 2026
    const start = startOfWeek(wednesday);
    expect(dayKey(start)).toBe("2026-12-14");
    expect(start.getHours()).toBe(0);
  });
  it("le dimanche appartient à la semaine qui a commencé le lundi précédent", () => {
    expect(dayKey(startOfWeek(new Date(2026, 11, 20, 10)))).toBe("2026-12-14");
  });
  it("série de jours consécutifs, qui continue si aujourd'hui est encore vide", () => {
    const day = (offset: number) => {
      const date = new Date();
      date.setHours(12, 0, 0, 0);
      date.setDate(date.getDate() - offset);
      return date;
    };
    expect(calculateStreak([day(0), day(1), day(2)])).toBe(3);
    expect(calculateStreak([day(1), day(2)])).toBe(2);
    expect(calculateStreak([day(3)])).toBe(0);
    expect(calculateStreak([])).toBe(0);
  });
});
