ALTER TABLE "reading_book" DROP CONSTRAINT "reading_book_status_check";--> statement-breakpoint
ALTER TABLE "reading_book" ADD COLUMN "purchase_status" text DEFAULT 'none' NOT NULL;--> statement-breakpoint
ALTER TABLE "reading_book" ADD COLUMN "purchase_url" text;--> statement-breakpoint
ALTER TABLE "reading_book" ADD CONSTRAINT "reading_book_purchase_status_check" CHECK ("reading_book"."purchase_status" in ('none', 'planned', 'bought'));--> statement-breakpoint
ALTER TABLE "reading_book" ADD CONSTRAINT "reading_book_purchase_url_check" CHECK (left("reading_book"."purchase_url", 8) = 'https://' and char_length("reading_book"."purchase_url") <= 2000);--> statement-breakpoint
ALTER TABLE "reading_book" ADD CONSTRAINT "reading_book_status_check" CHECK ("reading_book"."status" in ('reading', 'to_read', 'interested', 'finished', 'dropped'));