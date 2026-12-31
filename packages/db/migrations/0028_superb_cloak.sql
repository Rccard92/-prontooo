ALTER TABLE "ricette" ADD COLUMN "minuti_veri" integer;--> statement-breakpoint
ALTER TABLE "ricette" ADD COLUMN "scarto" text;--> statement-breakpoint
ALTER TABLE "ricette" ADD COLUMN "piatto" integer;--> statement-breakpoint
ALTER TABLE "ricette" ADD COLUMN "ordine" integer;--> statement-breakpoint
CREATE INDEX "ricette_piatto_idx" ON "ricette" USING btree ("piatto");