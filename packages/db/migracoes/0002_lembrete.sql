CREATE TABLE "lembrete" (
	"endereco" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"hora" smallint NOT NULL,
	"enviado" date
);
--> statement-breakpoint
ALTER TABLE "lembrete" ADD CONSTRAINT "lembrete_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;