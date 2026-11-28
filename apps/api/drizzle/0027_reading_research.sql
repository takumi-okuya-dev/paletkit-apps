ALTER TABLE "reading_marker" ADD COLUMN "learned" text;--> statement-breakpoint
ALTER TABLE "reading_marker" ADD COLUMN "researched_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "reading_marker_owner_question_idx" ON "reading_marker" USING btree ("owner_account_id","question","researched_at");--> statement-breakpoint
ALTER TABLE "reading_marker" ADD CONSTRAINT "reading_marker_learned_check" CHECK (char_length("reading_marker"."learned") between 1 and 2000);--> statement-breakpoint
ALTER TABLE "reading_marker" ADD CONSTRAINT "reading_marker_researched_check" CHECK (("reading_marker"."learned" is null) = ("reading_marker"."researched_at" is null));