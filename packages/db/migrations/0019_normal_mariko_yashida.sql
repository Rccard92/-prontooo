CREATE TABLE "scelte_piatti" (
	"id" serial PRIMARY KEY NOT NULL,
	"utente_id" integer NOT NULL,
	"chiave" text NOT NULL,
	"voluta" boolean NOT NULL,
	"fasce" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"portata" text,
	"lavoro" boolean DEFAULT false NOT NULL,
	"decisa_il" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "scelte_piatti" ADD CONSTRAINT "scelte_piatti_utente_id_utenti_id_fk" FOREIGN KEY ("utente_id") REFERENCES "public"."utenti"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "scelte_piatti_utente_chiave_idx" ON "scelte_piatti" USING btree ("utente_id","chiave");