import { countVerses, validateRange } from "./quran";

export type SessionKind = "tilawa" | "hifz";

export type ScoreRules = {
  tilawaRate: number;
  hifzRate: number;
  masteryBonus: number;
};

export function calculatePoints(
  kind: SessionKind,
  verseCount: number,
  mastery: number | null,
  rules: ScoreRules,
) {
  if (kind === "hifz") {
    const safeMastery = Math.min(5, Math.max(1, mastery ?? 3));
    return verseCount * rules.hifzRate + safeMastery * rules.masteryBonus;
  }
  return verseCount * rules.tilawaRate;
}

export function buildSessionValues(input: {
  kind: SessionKind;
  startSurah: number;
  startAyah: number;
  endSurah: number;
  endAyah: number;
  mastery: number | null;
  rules: ScoreRules;
}) {
  const error = validateRange(input.startSurah, input.startAyah, input.endSurah, input.endAyah);
  if (error) return { error } as const;
  const verseCount = countVerses(input.startSurah, input.startAyah, input.endSurah, input.endAyah);
  if (verseCount > 1000) return { error: "Enregistrez au maximum 1 000 versets par session." } as const;
  return {
    verseCount,
    points: calculatePoints(input.kind, verseCount, input.mastery, input.rules),
  } as const;
}

export function startOfWeek(date = new Date()) {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  const day = result.getDay();
  const difference = day === 0 ? -6 : 1 - day;
  result.setDate(result.getDate() + difference);
  return result;
}

export function dayKey(value: Date | string) {
  const date = typeof value === "string" ? new Date(value) : value;
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function calculateStreak(dates: (Date | string)[]) {
  const days = new Set(dates.map(dayKey));
  if (days.size === 0) return 0;
  const cursor = new Date();
  cursor.setHours(12, 0, 0, 0);
  if (!days.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(dayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}
