CREATE TYPE "public"."tournament_source" AS ENUM('LIMITLESS');--> statement-breakpoint
ALTER TYPE "public"."import_job_kind" ADD VALUE 'LIMITLESS_TOURNAMENT';--> statement-breakpoint
CREATE TABLE "tournament_entries" (
	"user_id" text NOT NULL,
	"tournament_id" uuid NOT NULL,
	"team_id" uuid NOT NULL,
	"player" text NOT NULL,
	"player_name" text NOT NULL,
	"followed" boolean DEFAULT false NOT NULL,
	"placing" integer,
	"wins" integer DEFAULT 0 NOT NULL,
	"losses" integer DEFAULT 0 NOT NULL,
	"ties" integer DEFAULT 0 NOT NULL,
	"dropped_round" integer,
	"synced_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tournament_entries_user_id_tournament_id_pk" PRIMARY KEY("user_id","tournament_id"),
	CONSTRAINT "tournament_entries_record_non_negative" CHECK (least("tournament_entries"."wins", "tournament_entries"."losses", "tournament_entries"."ties") >= 0)
);
--> statement-breakpoint
CREATE TABLE "tournaments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source" "tournament_source" NOT NULL,
	"external_id" text NOT NULL,
	"name" text NOT NULL,
	"format_id" text NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"players" integer DEFAULT 0 NOT NULL,
	"organizer" text,
	"url" text NOT NULL,
	"phases" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"finished_at" timestamp with time zone,
	"synced_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "matches" ADD COLUMN "tournament_id" uuid;--> statement-breakpoint
ALTER TABLE "matches" ADD COLUMN "tournament_round_key" text;--> statement-breakpoint
ALTER TABLE "tournament_entries" ADD CONSTRAINT "tournament_entries_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tournament_entries" ADD CONSTRAINT "tournament_entries_tournament_id_tournaments_id_fk" FOREIGN KEY ("tournament_id") REFERENCES "public"."tournaments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tournament_entries" ADD CONSTRAINT "tournament_entries_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tournaments" ADD CONSTRAINT "tournaments_format_id_formats_id_fk" FOREIGN KEY ("format_id") REFERENCES "public"."formats"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "tournament_entries_tournament_id_index" ON "tournament_entries" USING btree ("tournament_id");--> statement-breakpoint
CREATE INDEX "tournament_entries_followed_index" ON "tournament_entries" USING btree ("user_id") WHERE "tournament_entries"."followed";--> statement-breakpoint
CREATE UNIQUE INDEX "tournaments_source_external_unique" ON "tournaments" USING btree ("source","external_id");--> statement-breakpoint
CREATE INDEX "tournaments_starts_at_index" ON "tournaments" USING btree ("starts_at");--> statement-breakpoint
ALTER TABLE "matches" ADD CONSTRAINT "matches_tournament_id_tournaments_id_fk" FOREIGN KEY ("tournament_id") REFERENCES "public"."tournaments"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "matches_user_tournament_round_unique" ON "matches" USING btree ("user_id","tournament_id","tournament_round_key") WHERE "matches"."tournament_id" is not null;--> statement-breakpoint
ALTER TABLE "matches" ADD CONSTRAINT "matches_tournament_round_together" CHECK (("matches"."tournament_id" is null) = ("matches"."tournament_round_key" is null));