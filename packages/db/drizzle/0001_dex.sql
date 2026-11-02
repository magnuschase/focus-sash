CREATE TYPE "public"."game" AS ENUM('CHAMPIONS', 'SCARLET_VIOLET');--> statement-breakpoint
CREATE TABLE "formats" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"game" "game" NOT NULL,
	"regulation" text NOT NULL,
	"best_of" smallint DEFAULT 1 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "formats_name_unique" UNIQUE("name"),
	CONSTRAINT "formats_best_of_check" CHECK ("formats"."best_of" in (1, 3))
);
--> statement-breakpoint
CREATE TABLE "species" (
	"id" text PRIMARY KEY NOT NULL,
	"num" integer NOT NULL,
	"name" text NOT NULL,
	"base_species" text NOT NULL,
	"forme" text,
	"types" text[] NOT NULL,
	"sprite_id" text NOT NULL,
	"is_mega" boolean DEFAULT false NOT NULL,
	"is_nonstandard" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "species_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE INDEX "species_base_species_index" ON "species" USING btree ("base_species");--> statement-breakpoint
CREATE INDEX "species_name_lower_idx" ON "species" USING btree (lower("name"));