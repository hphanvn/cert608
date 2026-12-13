CREATE TABLE "referral_codes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"owner_user_id" uuid,
	"owner_email" text NOT NULL,
	"owner_stripe_customer_id" text,
	"source_stripe_session_id" text NOT NULL,
	"source_payment_intent_id" text,
	"source_plan" text NOT NULL,
	"friend_discount_cents" integer DEFAULT 500 NOT NULL,
	"referrer_reward_cents" integer DEFAULT 500 NOT NULL,
	"max_redemptions" integer DEFAULT 4 NOT NULL,
	"redemptions_count" integer DEFAULT 0 NOT NULL,
	"refunded_cents_total" integer DEFAULT 0 NOT NULL,
	"revoked_at_ms" bigint,
	"created_at_ms" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "referral_redemptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"referral_code_id" uuid NOT NULL,
	"code" text NOT NULL,
	"referred_user_id" uuid,
	"referred_email" text NOT NULL,
	"referred_stripe_customer_id" text,
	"referred_stripe_session_id" text NOT NULL,
	"referred_plan" text DEFAULT 'pass90' NOT NULL,
	"discount_cents" integer DEFAULT 500 NOT NULL,
	"reward_cents" integer DEFAULT 500 NOT NULL,
	"reward_status" text DEFAULT 'pending' NOT NULL,
	"stripe_refund_id" text,
	"failure_reason" text,
	"created_at_ms" bigint NOT NULL,
	"refunded_at_ms" bigint
);
--> statement-breakpoint
ALTER TABLE "referral_codes" ADD CONSTRAINT "referral_codes_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referral_redemptions" ADD CONSTRAINT "referral_redemptions_referral_code_id_referral_codes_id_fk" FOREIGN KEY ("referral_code_id") REFERENCES "public"."referral_codes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referral_redemptions" ADD CONSTRAINT "referral_redemptions_referred_user_id_users_id_fk" FOREIGN KEY ("referred_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "referral_codes_code_idx" ON "referral_codes" USING btree ("code");--> statement-breakpoint
CREATE UNIQUE INDEX "referral_codes_stripe_session_idx" ON "referral_codes" USING btree ("source_stripe_session_id");--> statement-breakpoint
CREATE INDEX "referral_codes_owner_user_idx" ON "referral_codes" USING btree ("owner_user_id");--> statement-breakpoint
CREATE INDEX "referral_codes_owner_email_idx" ON "referral_codes" USING btree ("owner_email");--> statement-breakpoint
CREATE UNIQUE INDEX "referral_redemptions_stripe_session_idx" ON "referral_redemptions" USING btree ("referred_stripe_session_id");--> statement-breakpoint
CREATE INDEX "referral_redemptions_code_id_idx" ON "referral_redemptions" USING btree ("referral_code_id");--> statement-breakpoint
CREATE INDEX "referral_redemptions_referred_email_idx" ON "referral_redemptions" USING btree ("referred_email");