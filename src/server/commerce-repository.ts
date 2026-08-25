import type { BuyerIntent, DealContract, PolicyDecision } from "@/domain/schemas";

export type AuditEvent = {
  id: string;
  dealId: string | null;
  eventType: string;
  payload: Record<string, unknown>;
  idempotencyKey?: string | null;
  createdAt: Date;
};

export type StoredQuote = {
  deal: DealContract;
  policyDecisions: PolicyDecision[];
};

export type PaymentAttempt = {
  id: string;
  dealId: string;
  providerOrderId: string | null;
  providerPaymentId: string | null;
  status: string;
  idempotencyKey: string;
  createdAt: Date;
};

export interface CommerceRepository {
  saveIntent(intent: BuyerIntent): Promise<BuyerIntent>;
  getIntent(intentId: string): Promise<BuyerIntent | undefined>;
  saveQuote(quote: StoredQuote): Promise<StoredQuote>;
  getQuote(dealId: string): Promise<StoredQuote | undefined>;
  updateQuoteStatus(dealId: string, status: DealContract["status"]): Promise<void>;
  savePaymentAttempt(attempt: PaymentAttempt): Promise<PaymentAttempt>;
  getPaymentAttemptByOrderId(providerOrderId: string): Promise<PaymentAttempt | undefined>;
  appendEvent(event: AuditEvent): Promise<AuditEvent>;
  getEventByIdempotencyKey(idempotencyKey: string): Promise<AuditEvent | undefined>;
  listEvents(dealId?: string | null): Promise<AuditEvent[]>;
  transaction<T>(operation: (repository: CommerceRepository) => Promise<T>): Promise<T>;
}
