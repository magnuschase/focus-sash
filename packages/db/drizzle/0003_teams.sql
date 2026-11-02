CREATE TYPE "public"."player_platform" AS ENUM('SHOWDOWN', 'LIMITLESS', 'RK9');--> statement-breakpoint
CREATE TABLE "player_aliases" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"platform" "player_platform" NOT NULL,
	"handle" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "team_members" (
	"team_id" uuid NOT NULL,
	"slot" smallint NOT NULL,
	"species_id" text NOT NULL,
	"nickname" text,
	"item" text,
	"ability" text,
	"nature" text,
	"evs" jsonb,
	"ivs" jsonb,
	"moves" text[] DEFAULT '{}'::text[] NOT NULL,
	CONSTRAINT "team_members_team_id_slot_pk" PRIMARY KEY("team_id","slot"),
	CONSTRAINT "team_members_slot_range" CHECK ("team_members"."slot" between 1 and 6),
	CONSTRAINT "team_members_moves_max_4" CHECK (coalesce(array_length("team_members"."moves", 1), 0) <= 4)
);
--> statement-breakpoint
CREATE TABLE "teams" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"format_id" text NOT NULL,
	"name" text NOT NULL,
	"paste_url" text,
	"paste_text" text,
	"is_active" boolean DEFAULT false NOT NULL,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "teams_archived_not_active" CHECK (not ("teams"."is_active" and "teams"."archived_at" is not null)),
	CONSTRAINT "teams_name_length" CHECK (char_length("teams"."name") between 1 and 60)
);
--> statement-breakpoint
ALTER TABLE "player_aliases" ADD CONSTRAINT "player_aliases_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_members" ADD CONSTRAINT "team_members_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_members" ADD CONSTRAINT "team_members_species_id_species_id_fk" FOREIGN KEY ("species_id") REFERENCES "public"."species"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "teams" ADD CONSTRAINT "teams_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "teams" ADD CONSTRAINT "teams_format_id_formats_id_fk" FOREIGN KEY ("format_id") REFERENCES "public"."formats"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "player_aliases_user_platform_handle_unique" ON "player_aliases" USING btree ("user_id","platform",lower("handle"));--> statement-breakpoint
CREATE UNIQUE INDEX "team_members_team_species_unique" ON "team_members" USING btree ("team_id","species_id");--> statement-breakpoint
CREATE INDEX "teams_user_id_index" ON "teams" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "teams_one_active_per_user" ON "teams" USING btree ("user_id") WHERE "teams"."is_active";