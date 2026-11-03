CREATE TYPE "public"."archetype_tag_source" AS ENUM('AUTO', 'USER');--> statement-breakpoint
CREATE TABLE "archetype_species" (
	"archetype_id" uuid NOT NULL,
	"species_id" text NOT NULL,
	"weight" smallint NOT NULL,
	CONSTRAINT "archetype_species_archetype_id_species_id_pk" PRIMARY KEY("archetype_id","species_id"),
	CONSTRAINT "archetype_species_weight_range" CHECK ("archetype_species"."weight" between 1 and 10)
);
--> statement-breakpoint
CREATE TABLE "archetypes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text,
	"format_id" text NOT NULL,
	"name" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"tag_threshold" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "archetypes_name_length" CHECK (char_length("archetypes"."name") between 1 and 40),
	CONSTRAINT "archetypes_tag_threshold_positive" CHECK ("archetypes"."tag_threshold" > 0)
);
--> statement-breakpoint
CREATE TABLE "match_archetypes" (
	"match_id" uuid NOT NULL,
	"archetype_id" uuid NOT NULL,
	"assigned_by" "archetype_tag_source" NOT NULL,
	"score" smallint,
	"hidden" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "match_archetypes_match_id_archetype_id_pk" PRIMARY KEY("match_id","archetype_id"),
	CONSTRAINT "match_archetypes_hidden_by_user" CHECK (not "match_archetypes"."hidden" or "match_archetypes"."assigned_by" = 'USER')
);
--> statement-breakpoint
ALTER TABLE "archetype_species" ADD CONSTRAINT "archetype_species_archetype_id_archetypes_id_fk" FOREIGN KEY ("archetype_id") REFERENCES "public"."archetypes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "archetype_species" ADD CONSTRAINT "archetype_species_species_id_species_id_fk" FOREIGN KEY ("species_id") REFERENCES "public"."species"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "archetypes" ADD CONSTRAINT "archetypes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "archetypes" ADD CONSTRAINT "archetypes_format_id_formats_id_fk" FOREIGN KEY ("format_id") REFERENCES "public"."formats"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_archetypes" ADD CONSTRAINT "match_archetypes_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_archetypes" ADD CONSTRAINT "match_archetypes_archetype_id_archetypes_id_fk" FOREIGN KEY ("archetype_id") REFERENCES "public"."archetypes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "archetypes_user_id_index" ON "archetypes" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "archetypes_format_id_index" ON "archetypes" USING btree ("format_id");--> statement-breakpoint
CREATE UNIQUE INDEX "archetypes_owner_format_name_unique" ON "archetypes" USING btree (coalesce("user_id", ''),"format_id",lower("name"));--> statement-breakpoint
CREATE INDEX "match_archetypes_archetype_id_index" ON "match_archetypes" USING btree ("archetype_id");