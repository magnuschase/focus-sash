CREATE TYPE "public"."palette_color" AS ENUM('ROSE', 'ORANGE', 'AMBER', 'LIME', 'TEAL', 'SKY', 'VIOLET', 'PINK');--> statement-breakpoint
ALTER TABLE "archetypes" ADD COLUMN "color" "palette_color";--> statement-breakpoint
ALTER TABLE "planned_opponents" ADD COLUMN "color" "palette_color";