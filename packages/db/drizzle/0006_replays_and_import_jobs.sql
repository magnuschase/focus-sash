CREATE TYPE "public"."import_job_kind" AS ENUM('SHOWDOWN_REPLAYS', 'SHOWDOWN_USER');--> statement-breakpoint
CREATE TYPE "public"."import_job_status" AS ENUM('QUEUED', 'RUNNING', 'SUCCEEDED', 'FAILED');--> statement-breakpoint
CREATE TABLE "import_jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"team_id" uuid NOT NULL,
	"kind" "import_job_kind" NOT NULL,
	"status" "import_job_status" DEFAULT 'QUEUED' NOT NULL,
	"payload" jsonb NOT NULL,
	"total" integer DEFAULT 0 NOT NULL,
	"processed" integer DEFAULT 0 NOT NULL,
	"imported" integer DEFAULT 0 NOT NULL,
	"skipped" integer DEFAULT 0 NOT NULL,
	"errors" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"started_at" timestamp with time zone,
	"finished_at" timestamp with time zone,
	CONSTRAINT "import_jobs_counts_non_negative" CHECK (least("import_jobs"."total", "import_jobs"."processed", "import_jobs"."imported", "import_jobs"."skipped") >= 0)
);
--> statement-breakpoint
CREATE TABLE "replays" (
	"id" text PRIMARY KEY NOT NULL,
	"format_id" text NOT NULL,
	"players" text[] NOT NULL,
	"uploaded_at" timestamp with time zone NOT NULL,
	"rating" integer,
	"password" text,
	"log" text NOT NULL,
	"raw" jsonb NOT NULL,
	"parser_version" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "import_jobs" ADD CONSTRAINT "import_jobs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "import_jobs" ADD CONSTRAINT "import_jobs_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "import_jobs_user_id_created_at_index" ON "import_jobs" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "replays_uploaded_at_index" ON "replays" USING btree ("uploaded_at");