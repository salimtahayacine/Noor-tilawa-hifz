CREATE TABLE "bookmarks" (
	"id" serial PRIMARY KEY NOT NULL,
	"member_id" integer NOT NULL,
	"surah" integer NOT NULL,
	"ayah" integer NOT NULL,
	"label" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "members" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" uuid,
	"role" text DEFAULT 'member' NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"color" text DEFAULT '#d8b36a' NOT NULL,
	"weekly_goal" integer DEFAULT 250 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "members_user_id_unique" UNIQUE("user_id"),
	CONSTRAINT "members_slug_unique" UNIQUE("slug"),
	CONSTRAINT "members_role_check" CHECK ("members"."role" in ('owner', 'member'))
);
--> statement-breakpoint
CREATE TABLE "reading_progress" (
	"id" serial PRIMARY KEY NOT NULL,
	"member_id" integer NOT NULL,
	"surah" integer DEFAULT 1 NOT NULL,
	"ayah" integer DEFAULT 1 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reading_progress_member_id_unique" UNIQUE("member_id")
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" serial PRIMARY KEY NOT NULL,
	"member_id" integer NOT NULL,
	"kind" text NOT NULL,
	"start_surah" integer NOT NULL,
	"start_ayah" integer NOT NULL,
	"end_surah" integer NOT NULL,
	"end_ayah" integer NOT NULL,
	"verse_count" integer NOT NULL,
	"minutes" integer DEFAULT 0 NOT NULL,
	"mastery" integer,
	"points" integer NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"origin" text DEFAULT 'manual' NOT NULL,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sessions_kind_check" CHECK ("sessions"."kind" in ('tilawa', 'hifz')),
	CONSTRAINT "sessions_mastery_check" CHECK ("sessions"."mastery" is null or "sessions"."mastery" between 1 and 5),
	CONSTRAINT "sessions_minutes_check" CHECK ("sessions"."minutes" between 0 and 1440),
	CONSTRAINT "sessions_verse_count_check" CHECK ("sessions"."verse_count" between 1 and 1000)
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"circle_name" text DEFAULT 'Cercle Noor' NOT NULL,
	"weekly_goal" integer DEFAULT 500 NOT NULL,
	"tilawa_rate" integer DEFAULT 10 NOT NULL,
	"hifz_rate" integer DEFAULT 25 NOT NULL,
	"mastery_bonus" integer DEFAULT 5 NOT NULL,
	"invite_code" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "settings_singleton" CHECK ("settings"."id" = 1)
);
--> statement-breakpoint
ALTER TABLE "bookmarks" ADD CONSTRAINT "bookmarks_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members" ADD CONSTRAINT "members_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reading_progress" ADD CONSTRAINT "reading_progress_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "bookmark_member_verse_unique" ON "bookmarks" USING btree ("member_id","surah","ayah");--> statement-breakpoint
CREATE UNIQUE INDEX "members_single_owner" ON "members" USING btree ("role") WHERE "members"."role" = 'owner';--> statement-breakpoint
CREATE INDEX "sessions_member_idx" ON "sessions" USING btree ("member_id");--> statement-breakpoint
CREATE INDEX "sessions_occurred_idx" ON "sessions" USING btree ("occurred_at");