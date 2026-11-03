ALTER TABLE "replays" ADD COLUMN "best_of_set_id" text;--> statement-breakpoint
CREATE INDEX "replays_best_of_set_id_index" ON "replays" USING btree ("best_of_set_id");