CREATE TYPE "public"."import_replay_status" AS ENUM('PENDING', 'IMPORTED', 'SKIPPED', 'FAILED');--> statement-breakpoint
CREATE TABLE "import_job_replays" (
	"job_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"url" text NOT NULL,
	"status" "import_replay_status" DEFAULT 'PENDING' NOT NULL,
	"error_code" text,
	"error_message" text,
	"processed_at" timestamp with time zone,
	CONSTRAINT "import_job_replays_job_id_position_pk" PRIMARY KEY("job_id","position"),
	CONSTRAINT "import_job_replays_error_when_failed" CHECK (("import_job_replays"."status" = 'FAILED') = ("import_job_replays"."error_code" is not null))
);
--> statement-breakpoint
ALTER TABLE "import_jobs" DROP CONSTRAINT "import_jobs_counts_non_negative";--> statement-breakpoint
ALTER TABLE "import_jobs" ALTER COLUMN "payload" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "import_jobs" ADD COLUMN "failed" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "import_jobs" ADD COLUMN "error_code" text;--> statement-breakpoint
ALTER TABLE "import_jobs" ADD COLUMN "error_message" text;--> statement-breakpoint
ALTER TABLE "import_job_replays" ADD CONSTRAINT "import_job_replays_job_id_import_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."import_jobs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "import_job_replays_job_id_status_position_index" ON "import_job_replays" USING btree ("job_id","status","position");--> statement-breakpoint
ALTER TABLE "import_jobs" ADD CONSTRAINT "import_jobs_counts_non_negative" CHECK (least("import_jobs"."total", "import_jobs"."processed", "import_jobs"."imported", "import_jobs"."skipped", "import_jobs"."failed") >= 0);--> statement-breakpoint
-- Failures of single replays move from the errors array to their own rows, the job-level one to error_code.
INSERT INTO "import_job_replays" ("job_id", "position", "url", "status", "error_code", "error_message", "processed_at")
SELECT "import_jobs"."id", "error"."position", coalesce("error"."value"->>'target', ''), 'FAILED', coalesce("error"."value"->>'code', 'IMPORT_ERROR'), "error"."value"->>'message', "import_jobs"."finished_at"
FROM "import_jobs", jsonb_array_elements("import_jobs"."errors") WITH ORDINALITY AS "error"("value", "position")
WHERE "error"."value"->>'target' IS DISTINCT FROM 'import';--> statement-breakpoint
UPDATE "import_jobs" SET "failed" = (SELECT count(*) FROM "import_job_replays" WHERE "import_job_replays"."job_id" = "import_jobs"."id");--> statement-breakpoint
UPDATE "import_jobs" SET "error_code" = "job_error"."value"->>'code', "error_message" = "job_error"."value"->>'message'
FROM (
	SELECT DISTINCT ON ("import_jobs"."id") "import_jobs"."id", "error"."value"
	FROM "import_jobs", jsonb_array_elements("import_jobs"."errors") WITH ORDINALITY AS "error"("value", "position")
	WHERE "error"."value"->>'target' = 'import'
	ORDER BY "import_jobs"."id", "error"."position" DESC
) AS "job_error"
WHERE "import_jobs"."id" = "job_error"."id";--> statement-breakpoint
-- Unfinished jobs kept their links in the payload: they are stopped, and link payloads are dropped.
UPDATE "import_jobs" SET "status" = 'FAILED', "finished_at" = now(), "error_code" = 'IMPORT_INTERRUPTED', "error_message" = 'The import was interrupted by an update. Start it again.'
WHERE "status" IN ('QUEUED', 'RUNNING');--> statement-breakpoint
UPDATE "import_jobs" SET "payload" = NULL WHERE "kind" = 'SHOWDOWN_REPLAYS';
