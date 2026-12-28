ALTER TABLE "profilo" ADD COLUMN "strumenti" jsonb;--> statement-breakpoint
ALTER TABLE "ricette" ADD COLUMN "cotture" jsonb;--> statement-breakpoint
ALTER TABLE "volantini" ADD COLUMN "blocchi" integer;--> statement-breakpoint
ALTER TABLE "volantini" ADD COLUMN "blocchi_letti" integer;--> statement-breakpoint
ALTER TABLE "volantini" ADD COLUMN "problema" text;