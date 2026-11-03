DROP INDEX "import_jobs_one_unfinished_per_user";--> statement-breakpoint
ALTER TABLE "import_jobs" ADD COLUMN "heartbeat_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "import_jobs" ADD COLUMN "attempts" smallint DEFAULT 0 NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "import_jobs_one_running_per_user" ON "import_jobs" USING btree ("user_id") WHERE "import_jobs"."status" = 'RUNNING';--> statement-breakpoint
CREATE INDEX "import_jobs_queued_index" ON "import_jobs" USING btree ("user_id","created_at") WHERE "import_jobs"."status" = 'QUEUED';