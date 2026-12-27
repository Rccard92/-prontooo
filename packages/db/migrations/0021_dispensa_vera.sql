CREATE TABLE "prodotti" (
	"codice" text PRIMARY KEY NOT NULL,
	"nome" text NOT NULL,
	"marca" text,
	"quantita" numeric(8, 2),
	"unita" text,
	"immagine_url" text,
	"alimento_id" integer,
	"origine" text NOT NULL,
	"aggiornato_il" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DROP INDEX "dispensa_alimento_idx";--> statement-breakpoint
ALTER TABLE "dispensa" ALTER COLUMN "alimento_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "dispensa" ADD COLUMN "nome" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "dispensa" ADD COLUMN "marca" text;--> statement-breakpoint
ALTER TABLE "dispensa" ADD COLUMN "codice" text;--> statement-breakpoint
ALTER TABLE "dispensa" ADD COLUMN "immagine_url" text;--> statement-breakpoint
ALTER TABLE "dispensa" ADD COLUMN "luogo" text DEFAULT 'dispensa' NOT NULL;--> statement-breakpoint
ALTER TABLE "dispensa" ADD COLUMN "scadenza" date;--> statement-breakpoint
ALTER TABLE "dispensa" ADD COLUMN "tipo_scadenza" text DEFAULT 'entro' NOT NULL;--> statement-breakpoint
ALTER TABLE "dispensa" ADD COLUMN "prezzo" numeric(8, 2);--> statement-breakpoint
ALTER TABLE "dispensa" ADD COLUMN "stato" text DEFAULT 'in_casa' NOT NULL;--> statement-breakpoint
ALTER TABLE "dispensa" ADD COLUMN "chiuso_il" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "dispensa" ADD COLUMN "aggiunto_il" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "giornata_pasti" ADD COLUMN "prelievi" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "prodotti" ADD CONSTRAINT "prodotti_alimento_id_alimenti_id_fk" FOREIGN KEY ("alimento_id") REFERENCES "public"."alimenti"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "dispensa_utente_idx" ON "dispensa" USING btree ("utente_id","stato","scadenza");--> statement-breakpoint
CREATE INDEX "dispensa_utente_alimento_idx" ON "dispensa" USING btree ("utente_id","alimento_id");