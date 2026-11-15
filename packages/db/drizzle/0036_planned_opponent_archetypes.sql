CREATE TABLE "planned_opponent_archetypes" (
	"planned_opponent_id" uuid NOT NULL,
	"archetype_id" uuid NOT NULL,
	"hidden" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "planned_opponent_archetypes_planned_opponent_id_archetype_id_pk" PRIMARY KEY("planned_opponent_id","archetype_id")
);
--> statement-breakpoint
ALTER TABLE "planned_opponent_archetypes" ADD CONSTRAINT "planned_opponent_archetypes_planned_opponent_id_planned_opponents_id_fk" FOREIGN KEY ("planned_opponent_id") REFERENCES "public"."planned_opponents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planned_opponent_archetypes" ADD CONSTRAINT "planned_opponent_archetypes_archetype_id_archetypes_id_fk" FOREIGN KEY ("archetype_id") REFERENCES "public"."archetypes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "planned_opponent_archetypes_archetype_id_index" ON "planned_opponent_archetypes" USING btree ("archetype_id");