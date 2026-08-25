import type { BuyerIntent } from "@/domain/schemas";
import type { AuditEvent, CommerceRepository, PaymentAttempt, StoredQuote } from "@/server/commerce-repository";

export class MemoryCommerceStore implements CommerceRepository {
  private readonly intents = new Map<string, BuyerIntent>();
  private readonly quotes = new Map<string, StoredQuote>();
  private readonly paymentAttempts = new Map<string, PaymentAttempt>();
  private readonly events: AuditEvent[] = [];

  async saveIntent(intent: BuyerIntent): Promise<BuyerIntent> {
    this.intents.set(intent.id, intent);
    return intent;
  }

  async getIntent(intentId: string): Promise<BuyerIntent | undefined> {
    return this.intents.get(intentId);
  }

  async saveQuote(quote: StoredQuote): Promise<StoredQuote> {
    this.quotes.set(quote.deal.id, quote);
    return quote;
  }

  async getQuote(dealId: string): Promise<StoredQuote | undefined> {
    return this.quotes.get(dealId);
  }

  async updateQuoteStatus(dealId: string, status: StoredQuote["deal"]["status"]): Promise<void> {
    const existing = this.quotes.get(dealId);
    if (existing) {
      existing.deal.status = status;
    }
  }

  async savePaymentAttempt(attempt: PaymentAttempt): Promise<PaymentAttempt> {
    this.paymentAttempts.set(attempt.id, attempt);
    return attempt;
  }

  async getPaymentAttemptByOrderId(providerOrderId: string): Promise<PaymentAttempt | undefined> {
    for (const attempt of this.paymentAttempts.values()) {
      if (attempt.providerOrderId === providerOrderId) {
        return attempt;
      }
    }
    return undefined;
  }

  async appendEvent(event: AuditEvent): Promise<AuditEvent> {
    this.events.push(event);
    return event;
  }

  async getEventByIdempotencyKey(idempotencyKey: string): Promise<AuditEvent | undefined> {
    return this.events.find((e) => e.idempotencyKey === idempotencyKey);
  }

  async listEvents(dealId?: string | null): Promise<AuditEvent[]> {
    if (dealId === undefined) return [...this.events];
    return this.events.filter((event) => event.dealId === dealId);
  }

  async transaction<T>(operation: (repository: CommerceRepository) => Promise<T>): Promise<T> {
    return operation(this);
  }
}

export const commerceStore = new MemoryCommerceStore();
