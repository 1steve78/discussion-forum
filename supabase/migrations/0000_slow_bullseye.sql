CREATE TABLE "opinions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"topic_id" uuid NOT NULL,
	"slip_code" varchar(16) DEFAULT '#ANON-' || lpad((floor(1000 + random() * 9000))::int::text, 4, '0') NOT NULL,
	"content" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"is_approved" boolean DEFAULT true NOT NULL,
	CONSTRAINT "opinions_content_length_check" CHECK (char_length(content) between 3 and 500)
);
--> statement-breakpoint
ALTER TABLE "opinions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "reactions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"opinion_id" uuid NOT NULL,
	"reaction_type" varchar(32) NOT NULL,
	"anonymous_token" varchar(128) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reactions_type_check" CHECK (reaction_type in ('relate', 'real', 'deep'))
);
--> statement-breakpoint
ALTER TABLE "reactions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"opinion_id" uuid NOT NULL,
	"reason" varchar(240) NOT NULL,
	"anonymous_token" varchar(128),
	"status" text DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reports_reason_length_check" CHECK (char_length(reason) between 3 and 240),
	CONSTRAINT "reports_status_check" CHECK (status in ('pending', 'reviewed', 'dismissed'))
);
--> statement-breakpoint
ALTER TABLE "reports" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "topics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"topic_number" varchar(8) DEFAULT '01' NOT NULL,
	"title" varchar(240) NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"is_featured" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone,
	CONSTRAINT "topics_status_check" CHECK (status in ('active', 'closed'))
);
--> statement-breakpoint
ALTER TABLE "topics" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "opinions" ADD CONSTRAINT "opinions_topic_id_topics_id_fk" FOREIGN KEY ("topic_id") REFERENCES "public"."topics"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reactions" ADD CONSTRAINT "reactions_opinion_id_opinions_id_fk" FOREIGN KEY ("opinion_id") REFERENCES "public"."opinions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_opinion_id_opinions_id_fk" FOREIGN KEY ("opinion_id") REFERENCES "public"."opinions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_opinions_topic_approved_created" ON "opinions" USING btree ("topic_id","is_approved","created_at");--> statement-breakpoint
CREATE INDEX "idx_reactions_opinion" ON "reactions" USING btree ("opinion_id");--> statement-breakpoint
CREATE UNIQUE INDEX "reactions_opinion_type_token_unique" ON "reactions" USING btree ("opinion_id","reaction_type","anonymous_token");--> statement-breakpoint
CREATE INDEX "idx_reports_status_created" ON "reports" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "idx_topics_status_created" ON "topics" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "idx_topics_featured" ON "topics" USING btree ("is_featured") WHERE "topics"."is_featured" = true;--> statement-breakpoint
CREATE POLICY "Public can read approved opinions" ON "opinions" AS PERMISSIVE FOR SELECT TO "anon", "authenticated" USING (is_approved = true);--> statement-breakpoint
CREATE POLICY "Public can read topics" ON "topics" AS PERMISSIVE FOR SELECT TO "anon", "authenticated" USING (true);