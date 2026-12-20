import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { authUsers } from "drizzle-orm/supabase";

export type MemberRole = "owner" | "member";

// Un membre = un compte Supabase Auth (user_id) dans le cercle.
// L'identité ne vient JAMAIS du navigateur : le serveur la déduit de la session vérifiée.
export const members = pgTable(
  "members",
  {
    id: serial("id").primaryKey(),
    // null uniquement pour d'anciennes lignes créées avant l'authentification.
    userId: uuid("user_id")
      .unique()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    role: text("role").$type<MemberRole>().notNull().default("member"),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    color: text("color").notNull().default("#d8b36a"),
    weeklyGoal: integer("weekly_goal").notNull().default(250),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    // Un seul propriétaire par cercle, garanti par la base (pas seulement par le code).
    uniqueIndex("members_single_owner").on(table.role).where(sql`${table.role} = 'owner'`),
    check("members_role_check", sql`${table.role} in ('owner', 'member')`),
  ],
);

export const settings = pgTable(
  "settings",
  {
    id: integer("id").primaryKey().default(1),
    circleName: text("circle_name").notNull().default("Cercle Noor"),
    weeklyGoal: integer("weekly_goal").notNull().default(500),
    tilawaRate: integer("tilawa_rate").notNull().default(10),
    hifzRate: integer("hifz_rate").notNull().default(25),
    masteryBonus: integer("mastery_bonus").notNull().default(5),
    // Code secret partagé par le propriétaire pour rejoindre le cercle (jamais envoyé aux non-propriétaires).
    inviteCode: text("invite_code"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [check("settings_singleton", sql`${table.id} = 1`)],
);

export const sessions = pgTable(
  "sessions",
  {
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
  },
  (table) => [
    index("sessions_member_idx").on(table.memberId),
    index("sessions_occurred_idx").on(table.occurredAt),
    check("sessions_kind_check", sql`${table.kind} in ('tilawa', 'hifz')`),
    check("sessions_mastery_check", sql`${table.mastery} is null or ${table.mastery} between 1 and 5`),
    check("sessions_minutes_check", sql`${table.minutes} between 0 and 1440`),
    check("sessions_verse_count_check", sql`${table.verseCount} between 1 and 1000`),
  ],
);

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
