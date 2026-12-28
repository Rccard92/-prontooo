ALTER TABLE "alimenti" ADD COLUMN "stimato" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "profilo" ADD COLUMN "piacciono" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "ricette" ADD COLUMN "lettura" integer DEFAULT 1 NOT NULL;