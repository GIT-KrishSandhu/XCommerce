CREATE TABLE "audit_events" (
	"id" uuid PRIMARY KEY NOT NULL,
	"deal_id" uuid,
	"event_type" text NOT NULL,
	"payload" jsonb NOT NULL,
	"idempotency_key" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "audit_events_idempotency_key_unique" UNIQUE("idempotency_key")
);
--> statement-breakpoint
CREATE TABLE "buyer_intents" (
	"id" uuid PRIMARY KEY NOT NULL,
	"session_id" uuid NOT NULL,
	"raw_request" text NOT NULL,
	"structured_intent" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "deal_contracts" (
	"id" uuid PRIMARY KEY NOT NULL,
	"version" integer NOT NULL,
	"buyer_intent_id" uuid NOT NULL,
	"status" text NOT NULL,
	"total_amount" integer NOT NULL,
	"currency" text NOT NULL,
	"contract" jsonb NOT NULL,
	"policy_decisions" jsonb NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "growth_interventions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"deal_id" uuid,
	"intervention_type" text NOT NULL,
	"treatment" boolean NOT NULL,
	"expected_incremental_margin" integer NOT NULL,
	"observed_order_amount" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payment_attempts" (
	"id" uuid PRIMARY KEY NOT NULL,
	"deal_id" uuid NOT NULL,
	"provider_order_id" text,
	"provider_payment_id" text,
	"status" text NOT NULL,
	"idempotency_key" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payment_attempts_provider_order_id_unique" UNIQUE("provider_order_id"),
	CONSTRAINT "payment_attempts_provider_payment_id_unique" UNIQUE("provider_payment_id"),
	CONSTRAINT "payment_attempts_idempotency_key_unique" UNIQUE("idempotency_key")
);
--> statement-breakpoint
ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_deal_id_deal_contracts_id_fk" FOREIGN KEY ("deal_id") REFERENCES "public"."deal_contracts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deal_contracts" ADD CONSTRAINT "deal_contracts_buyer_intent_id_buyer_intents_id_fk" FOREIGN KEY ("buyer_intent_id") REFERENCES "public"."buyer_intents"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "growth_interventions" ADD CONSTRAINT "growth_interventions_deal_id_deal_contracts_id_fk" FOREIGN KEY ("deal_id") REFERENCES "public"."deal_contracts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_attempts" ADD CONSTRAINT "payment_attempts_deal_id_deal_contracts_id_fk" FOREIGN KEY ("deal_id") REFERENCES "public"."deal_contracts"("id") ON DELETE no action ON UPDATE no action;