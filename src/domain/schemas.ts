import { z } from "zod";

export const CurrencySchema = z.literal("INR");
export const AmountSchema = z.number().int().nonnegative();

export const FulfillmentConfidenceSchema = z.enum(["LOW", "MEDIUM", "HIGH"]);

export const DealStatusSchema = z.enum([
  "DRAFT",
  "QUOTED",
  "APPROVED",
  "ORDER_CREATED",
  "PAYMENT_PENDING",
  "PAYMENT_UNCERTAIN",
  "RECONCILING",
  "PAID",
  "PAYMENT_FAILED",
  "FULFILLED",
  "EXPIRED",
  "REJECTED",
]);

export const DealItemSchema = z.object({
  sku: z.string().min(1),
  quantity: z.number().int().positive(),
  unitAmount: AmountSchema,
});

export const BuyerIntentSchema = z.object({
  id: z.string().uuid(),
  sessionId: z.string().uuid(),
  rawRequest: z.string().min(1).max(4_000),
  category: z.string().min(1),
  budgetAmount: AmountSchema.optional(),
  currency: CurrencySchema.default("INR"),
  requestedDeliveryDate: z.string().date().optional(),
  preferences: z.record(z.string(), z.string()).default({}),
  missingConstraints: z.array(z.string()).default([]),
});

export const CreateBuyerIntentSchema = BuyerIntentSchema.pick({
  rawRequest: true,
  category: true,
  budgetAmount: true,
  currency: true,
  requestedDeliveryDate: true,
  preferences: true,
}).extend({
  sessionId: z.string().uuid().optional(),
});

export const DealContractSchema = z.object({
  id: z.string().uuid(),
  version: z.number().int().positive(),
  buyerIntentId: z.string().uuid(),
  catalogVersion: z.string().min(1),
  items: z.array(DealItemSchema).min(1),
  totalAmount: AmountSchema.positive(),
  currency: CurrencySchema.default("INR"),
  fulfillmentDate: z.string().date(),
  fulfillmentConfidence: FulfillmentConfidenceSchema,
  policyVersion: z.string().min(1),
  status: DealStatusSchema,
  expiresAt: z.coerce.date(),
  createdAt: z.coerce.date(),
});

export const CreateQuoteSchema = z.object({
  buyerIntentId: z.string().uuid(),
  items: z.array(z.object({
    sku: z.string().min(1),
    quantity: z.number().int().positive().max(10),
  })).min(1).max(3),
  discountPercent: z.number().min(0).max(100).default(0),
  isFirstTimeBuyer: z.boolean().default(false),
});

export const PolicyRuleIdSchema = z.enum([
  "MINIMUM_MARGIN",
  "FIRST_TIME_DISCOUNT_CAP",
  "NEXT_DAY_DELIVERY_CONFIDENCE",
  "HIGH_VALUE_APPROVAL",
  "INVENTORY_AVAILABLE",
]);

export const PolicyDecisionSchema = z.object({
  ruleId: PolicyRuleIdSchema,
  passed: z.boolean(),
  explanation: z.string().min(1),
  input: z.record(z.string(), z.unknown()),
});

export const AuditEventTypeSchema = z.enum([
  "INTENT_CREATED",
  "PLAYBOOK_SELECTED",
  "OFFER_PROPOSED",
  "POLICY_EVALUATED",
  "DEAL_APPROVED",
  "ORDER_CREATED",
  "PAYMENT_CAPTURED",
  "PAYMENT_FAILED",
  "DUPLICATE_IGNORED",
  "FULFILLMENT_CREATED",
]);

export type BuyerIntent = z.infer<typeof BuyerIntentSchema>;
export type CreateBuyerIntent = z.input<typeof CreateBuyerIntentSchema>;
export type DealContract = z.infer<typeof DealContractSchema>;
export type DealStatus = z.infer<typeof DealStatusSchema>;
export type FulfillmentConfidence = z.infer<typeof FulfillmentConfidenceSchema>;
export type PolicyDecision = z.infer<typeof PolicyDecisionSchema>;
export type PolicyRuleId = z.infer<typeof PolicyRuleIdSchema>;
export type CreateQuote = z.infer<typeof CreateQuoteSchema>;
