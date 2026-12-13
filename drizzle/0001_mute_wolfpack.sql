CREATE TABLE "admin_report_subscriptions" (
	"report_key" text PRIMARY KEY NOT NULL,
	"recipient_email" text NOT NULL,
	"unsubscribed_at_ms" bigint,
	"last_sent_day" text,
	"updated_at_ms" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "funnel_daily_metrics" (
	"day" text NOT NULL,
	"event" text NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	"updated_at_ms" bigint NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "funnel_daily_metrics_day_event_idx" ON "funnel_daily_metrics" USING btree ("day","event");