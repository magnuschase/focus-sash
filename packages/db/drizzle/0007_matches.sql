CREATE TYPE "public"."match_result" AS ENUM('WIN', 'LOSS', 'TIE');--> statement-breakpoint
CREATE TYPE "public"."match_source" AS ENUM('SHOWDOWN', 'CHAMPIONS_MANUAL', 'LIMITLESS', 'POKEDATA');--> statement-breakpoint
CREATE TYPE "public"."pick_side" AS ENUM('SELF', 'OPPONENT');--> statement-breakpoint
CREATE TYPE "public"."revision_source" AS ENUM('USER', 'IMPORT', 'SYNC');--> statement-breakpoint
CREATE TABLE "game_picks" (
	"game_id" uuid NOT NULL,
	"side" "pick_side" NOT NULL,
	"pick_order" smallint NOT NULL,
	"species_id" text NOT NULL,
	"mega_evolved" boolean DEFAULT false NOT NULL,
	"mega_turn" smallint,
	CONSTRAINT "game_picks_game_id_side_pick_order_pk" PRIMARY KEY("game_id","side","pick_order"),
	CONSTRAINT "game_picks_order_range" CHECK ("game_picks"."pick_order" between 1 and 4),
	CONSTRAINT "game_picks_mega_turn" CHECK ("game_picks"."mega_turn" is null or ("game_picks"."mega_evolved" and "game_picks"."mega_turn" > 0))
);
--> statement-breakpoint
CREATE TABLE "games" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"match_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"game_number" smallint NOT NULL,
	"result" "match_result",
	"replay_id" text,
	"played_at" timestamp with time zone,
	"notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "games_number_range" CHECK ("games"."game_number" between 1 and 3)
);
--> statement-breakpoint
CREATE TABLE "match_revisions" (
	"match_id" uuid NOT NULL,
	"revision" integer NOT NULL,
	"source" "revision_source" NOT NULL,
	"author_id" text,
	"snapshot" jsonb NOT NULL,
	"diff" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "match_revisions_match_id_revision_pk" PRIMARY KEY("match_id","revision"),
	CONSTRAINT "match_revisions_revision_positive" CHECK ("match_revisions"."revision" > 0)
);
--> statement-breakpoint
CREATE TABLE "matches" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"team_id" uuid NOT NULL,
	"format_id" text NOT NULL,
	"source" "match_source" NOT NULL,
	"opponent_name" text NOT NULL,
	"round_label" text,
	"best_of" smallint NOT NULL,
	"result" "match_result",
	"played_at" timestamp with time zone NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "matches_id_user_unique" UNIQUE("id","user_id"),
	CONSTRAINT "matches_best_of" CHECK ("matches"."best_of" in (1, 3)),
	CONSTRAINT "matches_version_positive" CHECK ("matches"."version" > 0),
	CONSTRAINT "matches_opponent_name_length" CHECK (char_length("matches"."opponent_name") between 1 and 100)
);
--> statement-breakpoint
CREATE TABLE "opponent_team_members" (
	"match_id" uuid NOT NULL,
	"slot" smallint NOT NULL,
	"species_id" text NOT NULL,
	"item" text,
	"ability" text,
	"nature" text,
	"moves" text[] DEFAULT '{}'::text[] NOT NULL,
	CONSTRAINT "opponent_team_members_match_id_slot_pk" PRIMARY KEY("match_id","slot"),
	CONSTRAINT "opponent_team_members_slot_range" CHECK ("opponent_team_members"."slot" between 1 and 6),
	CONSTRAINT "opponent_team_members_moves_max_4" CHECK (coalesce(array_length("opponent_team_members"."moves", 1), 0) <= 4)
);
--> statement-breakpoint
ALTER TABLE "game_picks" ADD CONSTRAINT "game_picks_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_picks" ADD CONSTRAINT "game_picks_species_id_species_id_fk" FOREIGN KEY ("species_id") REFERENCES "public"."species"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "games" ADD CONSTRAINT "games_replay_id_replays_id_fk" FOREIGN KEY ("replay_id") REFERENCES "public"."replays"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "games" ADD CONSTRAINT "games_match_id_user_id_matches_id_user_id_fk" FOREIGN KEY ("match_id","user_id") REFERENCES "public"."matches"("id","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_revisions" ADD CONSTRAINT "match_revisions_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_revisions" ADD CONSTRAINT "match_revisions_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matches" ADD CONSTRAINT "matches_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matches" ADD CONSTRAINT "matches_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matches" ADD CONSTRAINT "matches_format_id_formats_id_fk" FOREIGN KEY ("format_id") REFERENCES "public"."formats"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "opponent_team_members" ADD CONSTRAINT "opponent_team_members_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "opponent_team_members" ADD CONSTRAINT "opponent_team_members_species_id_species_id_fk" FOREIGN KEY ("species_id") REFERENCES "public"."species"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "game_picks_game_side_species_unique" ON "game_picks" USING btree ("game_id","side","species_id");--> statement-breakpoint
CREATE UNIQUE INDEX "game_picks_one_mega_per_side" ON "game_picks" USING btree ("game_id","side") WHERE "game_picks"."mega_evolved";--> statement-breakpoint
CREATE UNIQUE INDEX "games_match_number_unique" ON "games" USING btree ("match_id","game_number");--> statement-breakpoint
CREATE UNIQUE INDEX "games_user_replay_unique" ON "games" USING btree ("user_id","replay_id");--> statement-breakpoint
CREATE INDEX "matches_user_id_played_at_index" ON "matches" USING btree ("user_id","played_at");--> statement-breakpoint
CREATE INDEX "matches_team_id_index" ON "matches" USING btree ("team_id");--> statement-breakpoint
CREATE UNIQUE INDEX "opponent_team_members_match_species_unique" ON "opponent_team_members" USING btree ("match_id","species_id");