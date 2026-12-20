import {
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const members = pgTable("members", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  color: text("color").notNull().default("#d8b36a"),
  weeklyGoal: integer("weekly_goal").notNull().default(250),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const settings = pgTable("settings", {
  id: integer("id").primaryKey().default(1),
  circleName: text("circle_name").notNull().default("Cercle Noor"),
  weeklyGoal: integer("weekly_goal").notNull().default(500),
  tilawaRate: integer("tilawa_rate").notNull().default(10),
  hifzRate: integer("hifz_rate").notNull().default(25),
  masteryBonus: integer("mastery_bonus").notNull().default(5),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sessions = pgTable("sessions", {
  id: serial("id").primaryKey(),
  memberId: integer("member_id")
    .notNull()
    .references(() => members.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(),
  startSurah: integer("start_surah").notNull(),
  startAyah: integer("start_ayah").notNull(),
  endSurah: integer("end_surah").notNull(),
  endAyah: integer("end_ayah").notNull(),
  verseCount: integer("verse_count").notNull(),
  minutes: integer("minutes").notNull().default(0),
  mastery: integer("mastery"),
  points: integer("points").notNull(),
  note: text("note").notNull().default(""),
  origin: text("origin").notNull().default("manual"),
  occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const bookmarks = pgTable(
  "bookmarks",
  {
    id: serial("id").primaryKey(),
    memberId: integer("member_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    surah: integer("surah").notNull(),
    ayah: integer("ayah").notNull(),
    label: text("label").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("bookmark_member_verse_unique").on(table.memberId, table.surah, table.ayah)],
);

export const readingProgress = pgTable("reading_progress", {
  id: serial("id").primaryKey(),
  memberId: integer("member_id")
    .notNull()
    .unique()
    .references(() => members.id, { onDelete: "cascade" }),
  surah: integer("surah").notNull().default(1),
  ayah: integer("ayah").notNull().default(1),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type MemberRow = typeof members.$inferSelect;
export type SessionRow = typeof sessions.$inferSelect;
export type BookmarkRow = typeof bookmarks.$inferSelect;
export type SettingsRow = typeof settings.$inferSelect;
