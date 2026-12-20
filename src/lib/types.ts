import type { MemberRole } from "@/db/schema";
import type { SessionKind } from "./scoring";

export type Member = {
  id: number;
  name: string;
  slug: string;
  color: string;
  weeklyGoal: number;
  role: MemberRole;
};

export type WorkspaceSettings = {
  circleName: string;
  weeklyGoal: number;
  tilawaRate: number;
  hifzRate: number;
  masteryBonus: number;
};

export type MemberStats = Member & {
  totalPoints: number;
  weekPoints: number;
  totalVerses: number;
  weekVerses: number;
  hifzVerses: number;
  tilawaVerses: number;
  weekMinutes: number;
  streak: number;
  averageMastery: number | null;
  sessionCount: number;
};

export type SessionEntry = {
  id: number;
  memberId: number;
  memberName: string;
  memberColor: string;
  kind: SessionKind;
  startSurah: number;
  startAyah: number;
  endSurah: number;
  endAyah: number;
  verseCount: number;
  minutes: number;
  mastery: number | null;
  points: number;
  note: string;
  origin: "manual" | "sample" | string;
  occurredAt: string;
};

export type BookmarkEntry = {
  id: number;
  memberId: number;
  memberName: string;
  memberColor: string;
  surah: number;
  ayah: number;
  label: string;
  createdAt: string;
  updatedAt: string;
};

export type ProgressEntry = {
  memberId: number;
  surah: number;
  ayah: number;
  updatedAt: string;
};

export type TimelineEntry = {
  date: string;
  label: string;
  total: number;
  values: Record<string, number>;
};

export type DashboardData = {
  /** Le membre connecté (déduit de la session par le serveur, jamais choisi dans le navigateur). */
  viewer: { memberId: number; role: MemberRole };
  settings: WorkspaceSettings;
  members: MemberStats[];
  sessions: SessionEntry[];
  bookmarks: BookmarkEntry[];
  progress: ProgressEntry[];
  timeline: TimelineEntry[];
  group: {
    totalPoints: number;
    weekPoints: number;
    totalVerses: number;
    weekVerses: number;
    hifzVerses: number;
    weekMinutes: number;
    sessionCount: number;
    goalPercent: number;
    sampleCount: number;
  };
  updatedAt: string;
};

export type QuranVerse = {
  number: number;
  key: string;
  arabic: string;
  translation: string | null;
  page: number | null;
  juz: number | null;
};

export type QuranChapterPayload = {
  surah: number;
  verses: QuranVerse[];
  audioUrl: string | null;
  reciter: string | null;
  source: "quran.com" | "cache" | "local";
  translation: string;
};
