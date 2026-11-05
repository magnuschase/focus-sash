CREATE INDEX "import_jobs_team_id_index" ON "import_jobs" USING btree ("team_id");--> statement-breakpoint
CREATE INDEX "tournament_entries_team_id_index" ON "tournament_entries" USING btree ("team_id");--> statement-breakpoint
CREATE INDEX "planned_opponents_source_match_id_index" ON "planned_opponents" USING btree ("source_match_id");