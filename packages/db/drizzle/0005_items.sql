CREATE TABLE "items" (
	"id" text PRIMARY KEY NOT NULL,
	"num" integer NOT NULL,
	"name" text NOT NULL,
	"sprite_num" integer NOT NULL,
	"mega_evolves_to" text,
	"is_nonstandard" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "items_name_unique" UNIQUE("name")
);
