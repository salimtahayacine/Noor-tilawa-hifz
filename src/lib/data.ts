import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { bookmarks, members, readingProgress, sessions, settings } from "@/db/schema";
import type {
  BookmarkEntry,
  DashboardData,
  MemberStats,
  ProgressEntry,
  SessionEntry,
  TimelineEntry,
} from "./types";
import { calculatePoints, calculateStreak, dayKey, startOfWeek, type SessionKind } from "./scoring";
import { countVerses } from "./quran";

let seedPromise: Promise<void> | null = null;

const sampleSessions: Array<{
  member: number;
  kind: SessionKind;
  range: [number, number, number, number];
  minutes: number;
  mastery: number | null;
  note: string;
  daysAgo: number;
}> = [
  { member: 0, kind: "tilawa", range: [18, 1, 18, 12], minutes: 14, mastery: null, note: "Lecture du vendredi, début de la caverne.", daysAgo: 6 },
  { member: 1, kind: "hifz", range: [1, 1, 1, 7], minutes: 22, mastery: 4, note: "Reprise de la Fatiha avec attention sur les arrêts.", daysAgo: 6 },
  { member: 0, kind: "hifz", range: [67, 1, 67, 5], minutes: 28, mastery: 4, note: "Cinq premiers versets récités sans le mushaf.", daysAgo: 5 },
  { member: 1, kind: "tilawa", range: [19, 1, 19, 18], minutes: 18, mastery: null, note: "Lecture posée après la prière du matin.", daysAgo: 5 },
  { member: 0, kind: "tilawa", range: [36, 1, 36, 20], minutes: 19, mastery: null, note: "Reprendre au verset 21 lors de la prochaine session.", daysAgo: 4 },
  { member: 1, kind: "hifz", range: [112, 1, 114, 6], minutes: 26, mastery: 5, note: "Les trois dernières sourates enchaînées deux fois.", daysAgo: 4 },
  { member: 0, kind: "hifz", range: [67, 6, 67, 10], minutes: 31, mastery: 3, note: "Consolider la transition entre les versets 8 et 9.", daysAgo: 3 },
  { member: 1, kind: "tilawa", range: [24, 35, 24, 40], minutes: 12, mastery: null, note: "Lecture autour du verset de la Lumière.", daysAgo: 3 },
  { member: 0, kind: "tilawa", range: [2, 255, 2, 257], minutes: 9, mastery: null, note: "Ayat al-Kursi et les deux versets suivants.", daysAgo: 2 },
  { member: 1, kind: "hifz", range: [93, 1, 93, 11], minutes: 24, mastery: 4, note: "Ad-Duha mémorisée, révision prévue demain.", daysAgo: 2 },
  { member: 0, kind: "hifz", range: [78, 1, 78, 10], minutes: 27, mastery: 4, note: "Nouvelle portion validée avec le binôme.", daysAgo: 1 },
  { member: 1, kind: "tilawa", range: [3, 190, 3, 200], minutes: 15, mastery: null, note: "Fin de journée, onze versets avec traduction.", daysAgo: 1 },
  { member: 0, kind: "tilawa", range: [55, 1, 55, 16], minutes: 16, mastery: null, note: "Lecture en écoutant la récitation de Mishari Alafasy.", daysAgo: 0 },
  { member: 1, kind: "hifz", range: [94, 1, 94, 8], minutes: 20, mastery: 5, note: "Ash-Sharh récitée trois fois sans hésitation.", daysAgo: 0 },
];

async function seed() {
  await db.insert(settings).values({ id: 1 }).onConflictDoNothing();
  const existing = await db.select().from(members).orderBy(members.id);
  if (existing.length > 0) return;

  const inserted = await db
    .insert(members)
    .values([
      { name: "Yasmine", slug: "yasmine", color: "#d8b36a", weeklyGoal: 250 },
      { name: "Omar", slug: "omar", color: "#78bda2", weeklyGoal: 250 },
    ])
    .returning();

  const rules = { tilawaRate: 10, hifzRate: 25, masteryBonus: 5 };
  for (const item of sampleSessions) {
    const member = inserted[item.member];
    if (!member) continue;
    const [startSurah, startAyah, endSurah, endAyah] = item.range;
    const verseCount = countVerses(startSurah, startAyah, endSurah, endAyah);
    const occurredAt = new Date();
    occurredAt.setHours(20 - item.member, 15, 0, 0);
    occurredAt.setDate(occurredAt.getDate() - item.daysAgo);
    await db.insert(sessions).values({
      memberId: member.id,
      kind: item.kind,
      startSurah,
      startAyah,
      endSurah,
      endAyah,
      verseCount,
      minutes: item.minutes,
      mastery: item.kind === "hifz" ? item.mastery : null,
      points: calculatePoints(item.kind, verseCount, item.mastery, rules),
      note: item.note,
      origin: "sample",
      occurredAt,
    });
  }

  const sampleBookmarks = [
    { member: 0, surah: 18, ayah: 10, label: "À relire avec sa traduction" },
    { member: 0, surah: 67, ayah: 2, label: "Portion de hifz en cours" },
    { member: 1, surah: 24, ayah: 35, label: "Verset de la Lumière" },
    { member: 1, surah: 2, ayah: 255, label: "Lecture du soir" },
  ];
  for (const bookmark of sampleBookmarks) {
    const member = inserted[bookmark.member];
    if (!member) continue;
    await db.insert(bookmarks).values({
      memberId: member.id,
      surah: bookmark.surah,
      ayah: bookmark.ayah,
      label: bookmark.label,
    });
  }

  if (inserted[0] && inserted[1]) {
    await db.insert(readingProgress).values([
      { memberId: inserted[0].id, surah: 55, ayah: 16 },
      { memberId: inserted[1].id, surah: 3, ayah: 200 },
    ]);
  }
}

export async function ensureSeed() {
  if (!seedPromise) {
    seedPromise = seed().catch((error) => {
      seedPromise = null;
      throw error;
    });
  }
  await seedPromise;
}

export async function getDashboardData(): Promise<DashboardData> {
  await ensureSeed();
  const [settingsRow] = await db.select().from(settings).where(eq(settings.id, 1)).limit(1);
  if (!settingsRow) throw new Error("Paramètres du cercle introuvables");

  const [memberRows, sessionRows, bookmarkRows, progressRows] = await Promise.all([
    db.select().from(members).orderBy(members.id),
    db.select().from(sessions).orderBy(desc(sessions.occurredAt), desc(sessions.id)),
    db.select().from(bookmarks).orderBy(desc(bookmarks.updatedAt)),
    db.select().from(readingProgress),
  ]);

  const memberMap = new Map(memberRows.map((member) => [member.id, member]));
  const weekStart = startOfWeek();
  const sessionEntries: SessionEntry[] = sessionRows.map((session) => {
    const member = memberMap.get(session.memberId);
    return {
      id: session.id,
      memberId: session.memberId,
      memberName: member?.name ?? "Participant",
      memberColor: member?.color ?? "#d8b36a",
      kind: session.kind as SessionKind,
      startSurah: session.startSurah,
      startAyah: session.startAyah,
      endSurah: session.endSurah,
      endAyah: session.endAyah,
      verseCount: session.verseCount,
      minutes: session.minutes,
      mastery: session.mastery,
      points: session.points,
      note: session.note,
      origin: session.origin,
      occurredAt: session.occurredAt.toISOString(),
    };
  });

  const memberStats: MemberStats[] = memberRows.map((member) => {
    const own = sessionEntries.filter((session) => session.memberId === member.id);
    const ownWeek = own.filter((session) => new Date(session.occurredAt) >= weekStart);
    const hifz = own.filter((session) => session.kind === "hifz");
    const masteryValues = hifz.map((session) => session.mastery).filter((value): value is number => value !== null);
    return {
      id: member.id,
      name: member.name,
      slug: member.slug,
      color: member.color,
      weeklyGoal: member.weeklyGoal,
      totalPoints: own.reduce((sum, session) => sum + session.points, 0),
      weekPoints: ownWeek.reduce((sum, session) => sum + session.points, 0),
      totalVerses: own.reduce((sum, session) => sum + session.verseCount, 0),
      weekVerses: ownWeek.reduce((sum, session) => sum + session.verseCount, 0),
      hifzVerses: hifz.reduce((sum, session) => sum + session.verseCount, 0),
      tilawaVerses: own.filter((session) => session.kind === "tilawa").reduce((sum, session) => sum + session.verseCount, 0),
      weekMinutes: ownWeek.reduce((sum, session) => sum + session.minutes, 0),
      streak: calculateStreak(own.map((session) => session.occurredAt)),
      averageMastery: masteryValues.length
          ? Math.round((masteryValues.reduce((sum, value) => sum + value, 0) / masteryValues.length) * 10) / 10
          : null,
      sessionCount: own.length,
    };
  });

  const bookmarkEntries: BookmarkEntry[] = bookmarkRows.map((bookmark) => {
    const member = memberMap.get(bookmark.memberId);
    return {
      id: bookmark.id,
      memberId: bookmark.memberId,
      memberName: member?.name ?? "Participant",
      memberColor: member?.color ?? "#d8b36a",
      surah: bookmark.surah,
      ayah: bookmark.ayah,
      label: bookmark.label,
      createdAt: bookmark.createdAt.toISOString(),
      updatedAt: bookmark.updatedAt.toISOString(),
    };
  });

  const progressEntries: ProgressEntry[] = progressRows.map((progress) => ({
    memberId: progress.memberId,
    surah: progress.surah,
    ayah: progress.ayah,
    updatedAt: progress.updatedAt.toISOString(),
  }));

  const timeline: TimelineEntry[] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = new Date();
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() - offset);
    const key = dayKey(date);
    const values: Record<string, number> = {};
    for (const member of memberRows) values[String(member.id)] = 0;
    for (const session of sessionEntries) {
      if (dayKey(session.occurredAt) === key) {
        values[String(session.memberId)] = (values[String(session.memberId)] ?? 0) + session.points;
      }
    }
    timeline.push({
      date: key,
      label: new Intl.DateTimeFormat("fr-FR", { weekday: "short" }).format(date).replace(".", ""),
      total: Object.values(values).reduce((sum, value) => sum + value, 0),
      values,
    });
  }

  const weekSessions = sessionEntries.filter((session) => new Date(session.occurredAt) >= weekStart);
  const weekVerses = weekSessions.reduce((sum, session) => sum + session.verseCount, 0);

  return {
    settings: {
      circleName: settingsRow.circleName,
      weeklyGoal: settingsRow.weeklyGoal,
      tilawaRate: settingsRow.tilawaRate,
      hifzRate: settingsRow.hifzRate,
      masteryBonus: settingsRow.masteryBonus,
    },
    members: memberStats,
    sessions: sessionEntries,
    bookmarks: bookmarkEntries,
    progress: progressEntries,
    timeline,
    group: {
      totalPoints: sessionEntries.reduce((sum, session) => sum + session.points, 0),
      weekPoints: weekSessions.reduce((sum, session) => sum + session.points, 0),
      totalVerses: sessionEntries.reduce((sum, session) => sum + session.verseCount, 0),
      weekVerses,
      hifzVerses: sessionEntries.filter((session) => session.kind === "hifz").reduce((sum, session) => sum + session.verseCount, 0),
      weekMinutes: weekSessions.reduce((sum, session) => sum + session.minutes, 0),
      sessionCount: sessionEntries.length,
      goalPercent: Math.min(100, Math.round((weekVerses / Math.max(1, settingsRow.weeklyGoal)) * 100)),
      sampleCount: sessionEntries.filter((session) => session.origin === "sample").length,
    },
    updatedAt: new Date().toISOString(),
  };
}

export async function getSettingsRow() {
  await ensureSeed();
  const [row] = await db.select().from(settings).where(eq(settings.id, 1)).limit(1);
  if (!row) throw new Error("Paramètres introuvables");
  return row;
}

export async function databaseReady() {
  await db.execute(sql`select 1`);
}
