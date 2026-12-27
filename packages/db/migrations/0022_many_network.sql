CREATE TABLE "case_condivise" (
	"id" serial PRIMARY KEY NOT NULL,
	"nome" text NOT NULL,
	"codice" text NOT NULL,
	"creata_il" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "letture_foto" (
	"id" serial PRIMARY KEY NOT NULL,
	"utente_id" integer NOT NULL,
	"tipo" text NOT NULL,
	"letta_il" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "prezzi" (
	"id" serial PRIMARY KEY NOT NULL,
	"utente_id" integer NOT NULL,
	"alimento_id" integer NOT NULL,
	"al_chilo" numeric(8, 2) NOT NULL,
	"aggiornato_il" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "profilo" ADD COLUMN "persone" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "profilo" ADD COLUMN "tetto_spesa" numeric(8, 2);--> statement-breakpoint
ALTER TABLE "ricette" ADD COLUMN "creata_da" integer;--> statement-breakpoint
ALTER TABLE "utenti" ADD COLUMN "casa_id" integer;--> statement-breakpoint
ALTER TABLE "letture_foto" ADD CONSTRAINT "letture_foto_utente_id_utenti_id_fk" FOREIGN KEY ("utente_id") REFERENCES "public"."utenti"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prezzi" ADD CONSTRAINT "prezzi_utente_id_utenti_id_fk" FOREIGN KEY ("utente_id") REFERENCES "public"."utenti"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prezzi" ADD CONSTRAINT "prezzi_alimento_id_alimenti_id_fk" FOREIGN KEY ("alimento_id") REFERENCES "public"."alimenti"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "case_condivise_codice_idx" ON "case_condivise" USING btree ("codice");--> statement-breakpoint
CREATE INDEX "letture_foto_utente_idx" ON "letture_foto" USING btree ("utente_id","letta_il");--> statement-breakpoint
CREATE UNIQUE INDEX "prezzi_utente_alimento_idx" ON "prezzi" USING btree ("utente_id","alimento_id");--> statement-breakpoint
ALTER TABLE "ricette" ADD CONSTRAINT "ricette_creata_da_utenti_id_fk" FOREIGN KEY ("creata_da") REFERENCES "public"."utenti"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "utenti" ADD CONSTRAINT "utenti_casa_id_case_condivise_id_fk" FOREIGN KEY ("casa_id") REFERENCES "public"."case_condivise"("id") ON DELETE set null ON UPDATE no action;