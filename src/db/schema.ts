import { boolean, integer, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const buyerIntents = pgTable("buyer_intents", {
  id: uuid("id").primaryKey(),
  sessionId: uuid("session_id").notNull(),
  rawRequest: text("raw_request").notNull(),
  structuredIntent: jsonb("structured_intent").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const dealContracts = pgTable("deal_contracts", {
  id: uuid("id").primaryKey(),
  version: integer("version").notNull(),
  buyerIntentId: uuid("buyer_intent_id").notNull().references(() => buyerIntents.id),
  status: text("status").notNull(),
  totalAmount: integer("total_amount").notNull(),
  currency: text("currency").notNull(),
  contract: jsonb("contract").notNull(),
  policyDecisions: jsonb("policy_decisions").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const paymentAttempts = pgTable("payment_attempts", {
  id: uuid("id").primaryKey(),
  dealId: uuid("deal_id").notNull().references(() => dealContracts.id),
  providerOrderId: text("provider_order_id").unique(),
  providerPaymentId: text("provider_payment_id").unique(),
  status: text("status").notNull(),
  idempotencyKey: text("idempotency_key").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const auditEvents = pgTable("audit_events", {
  id: uuid("id").primaryKey(),
  dealId: uuid("deal_id").references(() => dealContracts.id),
  eventType: text("event_type").notNull(),
  payload: jsonb("payload").notNull(),
  idempotencyKey: text("idempotency_key").unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const growthInterventions = pgTable("growth_interventions", {
  id: uuid("id").primaryKey(),
  dealId: uuid("deal_id").references(() => dealContracts.id),
  interventionType: text("intervention_type").notNull(),
  treatment: boolean("treatment").notNull(),
  expectedIncrementalMargin: integer("expected_incremental_margin").notNull(),
  observedOrderAmount: integer("observed_order_amount"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
