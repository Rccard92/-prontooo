ALTER TABLE "offerte" ADD COLUMN "prezzo_pieno" numeric(8, 2);--> statement-breakpoint
ALTER TABLE "profilo" ADD COLUMN "supermercati" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "volantini" ADD COLUMN "fonte" text;--> statement-breakpoint
ALTER TABLE "volantini" ADD COLUMN "chiave" text;--> statement-breakpoint
CREATE INDEX "volantini_fonte_idx" ON "volantini" USING btree ("fonte","chiave");