CREATE TABLE "topic_handles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"topic_id" uuid NOT NULL,
	"anonymous_token" varchar(128) NOT NULL,
	"author_name" varchar(32) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "topic_handles_name_length_check" CHECK (char_length(author_name) between 2 and 32)
);
--> statement-breakpoint
ALTER TABLE "topic_handles" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "opinions" ADD COLUMN "author_name" varchar(32) DEFAULT 'ANONYMOUS' NOT NULL;--> statement-breakpoint
ALTER TABLE "topic_handles" ADD CONSTRAINT "topic_handles_topic_id_topics_id_fk" FOREIGN KEY ("topic_id") REFERENCES "public"."topics"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "topic_handles_topic_token_unique" ON "topic_handles" USING btree ("topic_id","anonymous_token");--> statement-breakpoint
CREATE UNIQUE INDEX "topic_handles_topic_name_unique" ON "topic_handles" USING btree ("topic_id",lower("author_name"));--> statement-breakpoint
ALTER TABLE "opinions" ADD CONSTRAINT "opinions_author_name_length_check" CHECK (char_length(author_name) between 2 and 32);