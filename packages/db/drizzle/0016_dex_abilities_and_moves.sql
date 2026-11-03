CREATE TABLE "moves" (
	"id" text PRIMARY KEY NOT NULL,
	"num" integer NOT NULL,
	"name" text NOT NULL,
	"type" text NOT NULL,
	"category" text NOT NULL,
	"is_nonstandard" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "moves_name_unique" UNIQUE("name")
);
--> statement-breakpoint
ALTER TABLE "species" ADD COLUMN "abilities" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
CREATE INDEX "moves_name_lower_idx" ON "moves" USING btree (lower("name"));