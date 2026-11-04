CREATE TYPE "public"."planned_opponent_source" AS ENUM('MANUAL', 'FROM_MATCH', 'LIMITLESS');--> statement-breakpoint
CREATE TABLE "matchup_plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"planned_opponent_id" uuid NOT NULL,
	"position" smallint NOT NULL,
	"lead_a" text NOT NULL,
	"lead_b" text NOT NULL,
	"back_a" text,
	"back_b" text,
	"notes" text DEFAULT '' NOT NULL,
	CONSTRAINT "matchup_plans_position_unique" UNIQUE("planned_opponent_id","position"),
	CONSTRAINT "matchup_plans_position" CHECK ("matchup_plans"."position" >= 0),
	CONSTRAINT "matchup_plans_leads_differ" CHECK ("matchup_plans"."lead_a" <> "matchup_plans"."lead_b"),
	CONSTRAINT "matchup_plans_back_a_before_b" CHECK ("matchup_plans"."back_b" is null or "matchup_plans"."back_a" is not null)
);
--> statement-breakpoint
CREATE TABLE "planned_opponent_members" (
	"planned_opponent_id" uuid NOT NULL,
	"slot" smallint NOT NULL,
	"species_id" text NOT NULL,
	"item" text,
	"ability" text,
	"nature" text,
	"moves" text[] DEFAULT '{}'::text[] NOT NULL,
	CONSTRAINT "planned_opponent_members_planned_opponent_id_slot_pk" PRIMARY KEY("planned_opponent_id","slot"),
	CONSTRAINT "planned_opponent_members_slot_range" CHECK ("planned_opponent_members"."slot" between 1 and 6),
	CONSTRAINT "planned_opponent_members_moves_max_4" CHECK (coalesce(array_length("planned_opponent_members"."moves", 1), 0) <= 4)
);
--> statement-breakpoint
CREATE TABLE "planned_opponents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"team_id" uuid NOT NULL,
	"name" text NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"position" integer NOT NULL,
	"source" "planned_opponent_source" DEFAULT 'MANUAL' NOT NULL,
	"source_match_id" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "planned_opponents_name_length" CHECK (char_length("planned_opponents"."name") between 1 and 60),
	CONSTRAINT "planned_opponents_position" CHECK ("planned_opponents"."position" >= 0),
	CONSTRAINT "planned_opponents_version_positive" CHECK ("planned_opponents"."version" > 0)
);
--> statement-breakpoint
ALTER TABLE "matchup_plans" ADD CONSTRAINT "matchup_plans_planned_opponent_id_planned_opponents_id_fk" FOREIGN KEY ("planned_opponent_id") REFERENCES "public"."planned_opponents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matchup_plans" ADD CONSTRAINT "matchup_plans_lead_a_species_id_fk" FOREIGN KEY ("lead_a") REFERENCES "public"."species"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matchup_plans" ADD CONSTRAINT "matchup_plans_lead_b_species_id_fk" FOREIGN KEY ("lead_b") REFERENCES "public"."species"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matchup_plans" ADD CONSTRAINT "matchup_plans_back_a_species_id_fk" FOREIGN KEY ("back_a") REFERENCES "public"."species"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matchup_plans" ADD CONSTRAINT "matchup_plans_back_b_species_id_fk" FOREIGN KEY ("back_b") REFERENCES "public"."species"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planned_opponent_members" ADD CONSTRAINT "planned_opponent_members_planned_opponent_id_planned_opponents_id_fk" FOREIGN KEY ("planned_opponent_id") REFERENCES "public"."planned_opponents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planned_opponent_members" ADD CONSTRAINT "planned_opponent_members_species_id_species_id_fk" FOREIGN KEY ("species_id") REFERENCES "public"."species"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planned_opponents" ADD CONSTRAINT "planned_opponents_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planned_opponents" ADD CONSTRAINT "planned_opponents_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planned_opponents" ADD CONSTRAINT "planned_opponents_source_match_id_matches_id_fk" FOREIGN KEY ("source_match_id") REFERENCES "public"."matches"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "planned_opponent_members_species_unique" ON "planned_opponent_members" USING btree ("planned_opponent_id","species_id");--> statement-breakpoint
CREATE INDEX "planned_opponents_team_id_position_index" ON "planned_opponents" USING btree ("team_id","position");--> statement-breakpoint
CREATE INDEX "planned_opponents_user_id_index" ON "planned_opponents" USING btree ("user_id");