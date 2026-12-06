CREATE TABLE "reading_explanation" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"book_id" uuid NOT NULL,
	"owner_account_id" uuid NOT NULL,
	"heading" text NOT NULL,
	"points" jsonb NOT NULL,
	"example" text NOT NULL,
	"try_ideas" text[] NOT NULL,
	"origin" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reading_explanation_book_unique" UNIQUE("book_id"),
	CONSTRAINT "reading_explanation_heading_check" CHECK (char_length("reading_explanation"."heading") between 1 and 200),
	CONSTRAINT "reading_explanation_points_check" CHECK (jsonb_typeof("reading_explanation"."points") = 'array' and jsonb_array_length("reading_explanation"."points") between 3 and 5 and octet_length("reading_explanation"."points"::text) <= 32768),
	CONSTRAINT "reading_explanation_example_check" CHECK (char_length("reading_explanation"."example") between 1 and 2000),
	CONSTRAINT "reading_explanation_try_ideas_check" CHECK (cardinality("reading_explanation"."try_ideas") between 1 and 3),
	CONSTRAINT "reading_explanation_origin_check" CHECK ("reading_explanation"."origin" in ('ai', 'manual'))
);
--> statement-breakpoint
CREATE TABLE "reading_try" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"book_id" uuid NOT NULL,
	"owner_account_id" uuid NOT NULL,
	"text" text NOT NULL,
	"scheduled_at" timestamp with time zone NOT NULL,
	"result" text,
	"result_note" text,
	"result_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reading_try_text_check" CHECK (char_length("reading_try"."text") between 1 and 200),
	CONSTRAINT "reading_try_result_value_check" CHECK ("reading_try"."result" in ('done', 'not_yet', 'dropped')),
	CONSTRAINT "reading_try_result_check" CHECK (("reading_try"."result" is null) = ("reading_try"."result_at" is null)),
	CONSTRAINT "reading_try_note_check" CHECK ("reading_try"."result_note" is null or ("reading_try"."result" is not null and char_length("reading_try"."result_note") between 1 and 500))
);
--> statement-breakpoint
ALTER TABLE "reading_marker" ADD COLUMN "reminded_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "reading_explanation" ADD CONSTRAINT "reading_explanation_owner_account_id_account_id_fk" FOREIGN KEY ("owner_account_id") REFERENCES "public"."account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reading_explanation" ADD CONSTRAINT "reading_explanation_book_fk" FOREIGN KEY ("book_id","owner_account_id") REFERENCES "public"."reading_book"("id","owner_account_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reading_try" ADD CONSTRAINT "reading_try_owner_account_id_account_id_fk" FOREIGN KEY ("owner_account_id") REFERENCES "public"."account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reading_try" ADD CONSTRAINT "reading_try_book_fk" FOREIGN KEY ("book_id","owner_account_id") REFERENCES "public"."reading_book"("id","owner_account_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "reading_explanation_owner_idx" ON "reading_explanation" USING btree ("owner_account_id");--> statement-breakpoint
CREATE INDEX "reading_try_book_scheduled_idx" ON "reading_try" USING btree ("book_id","scheduled_at");--> statement-breakpoint
CREATE INDEX "reading_try_owner_idx" ON "reading_try" USING btree ("owner_account_id");