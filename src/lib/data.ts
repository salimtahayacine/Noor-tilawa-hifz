import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { bookmarks, members, readingProgress, sessions, settings } from "@/db/schema";
import type { Actor } from "./auth/policy";
import type {
  BookmarkEntry,
  DashboardData,
  MemberStats,
  ProgressEntry,
  SessionEntry,
  TimelineEntry,
} from "./types";
import { calculateStreak, dayKey, startOfWeek, type SessionKind } from "./scoring";

/** Réglages du cercle ; la ligne est créée à la demande (cercle hérité d'avant l'authentification). */
export async function getSettingsRow() {
  await db.insert(settings).values({ id: 1 }).onConflictDoNothing();
  const [row] = await db.select().from(settings).where(eq(settings.id, 1)).limit(1);
  if (!row) throw new Error("Paramètres introuvables");
  return row;
}

/**
 * Données du tableau de bord pour un membre déjà authentifié (`viewer`).
 * N'expose ni e-mails, ni identifiants Supabase, ni code d'invitation.
 */
export async function getDashboardData(viewer: Actor): Promise<DashboardData> {
  const settingsRow = await getSettingsRow();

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
      role: member.role,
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
    viewer: { memberId: viewer.id, role: viewer.role },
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

export async function databaseReady() {
  await db.execute(sql`select 1`);
}
