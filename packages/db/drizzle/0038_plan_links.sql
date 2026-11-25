CREATE TABLE "matchup_plan_links" (
	"plan_id" uuid NOT NULL,
	"position" smallint NOT NULL,
	"url" text NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	CONSTRAINT "matchup_plan_links_plan_id_position_pk" PRIMARY KEY("plan_id","position"),
	CONSTRAINT "matchup_plan_links_position" CHECK ("matchup_plan_links"."position" between 0 and 9),
	CONSTRAINT "matchup_plan_links_url_length" CHECK (char_length("matchup_plan_links"."url") between 1 and 500),
	CONSTRAINT "matchup_plan_links_note_length" CHECK (char_length("matchup_plan_links"."note") <= 200)
);
--> statement-breakpoint
ALTER TABLE "matchup_plan_links" ADD CONSTRAINT "matchup_plan_links_plan_id_matchup_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."matchup_plans"("id") ON DELETE cascade ON UPDATE no action;