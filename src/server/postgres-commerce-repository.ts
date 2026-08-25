import { asc, eq, isNull } from "drizzle-orm";
import type { Database } from "@/db/client";
import { auditEvents, buyerIntents, dealContracts, paymentAttempts } from "@/db/schema";
import { BuyerIntentSchema, DealContractSchema, PolicyDecisionSchema } from "@/domain/schemas";
import type { AuditEvent, CommerceRepository, PaymentAttempt, StoredQuote } from "@/server/commerce-repository";

type DatabaseExecutor = Pick<Database, "select" | "insert" | "update" | "transaction">;

export class PostgresCommerceRepository implements CommerceRepository {
  constructor(private readonly db: DatabaseExecutor) {}

  async saveIntent(intent: Parameters<CommerceRepository["saveIntent"]>[0]) {
    await this.db.insert(buyerIntents).values({
      id: intent.id,
      sessionId: intent.sessionId,
      rawRequest: intent.rawRequest,
      structuredIntent: intent,
      createdAt: new Date(),
    });
    return intent;
  }

  async getIntent(intentId: string) {
    const [row] = await this.db.select().from(buyerIntents).where(eq(buyerIntents.id, intentId)).limit(1);
    if (!row) return undefined;
    return BuyerIntentSchema.parse(row.structuredIntent);
  }

  async saveQuote(quote: StoredQuote): Promise<StoredQuote> {
    await this.db.insert(dealContracts).values({
      id: quote.deal.id,
      version: quote.deal.version,
      buyerIntentId: quote.deal.buyerIntentId,
      status: quote.deal.status,
      totalAmount: quote.deal.totalAmount,
      currency: quote.deal.currency,
      contract: quote.deal,
      policyDecisions: quote.policyDecisions,
      expiresAt: quote.deal.expiresAt,
      createdAt: quote.deal.createdAt,
    });
    return quote;
  }

  async getQuote(dealId: string): Promise<StoredQuote | undefined> {
    const [row] = await this.db.select().from(dealContracts).where(eq(dealContracts.id, dealId)).limit(1);
    if (!row) return undefined;
    return {
      deal: DealContractSchema.parse(row.contract),
      policyDecisions: PolicyDecisionSchema.array().parse(row.policyDecisions),
    };
  }

  async updateQuoteStatus(dealId: string, status: StoredQuote["deal"]["status"]): Promise<void> {
    const existing = await this.getQuote(dealId);
    if (!existing) return;

    const updatedContract = { ...existing.deal, status };

    await this.db
      .update(dealContracts)
      .set({
        status,
        contract: updatedContract,
      })
      .where(eq(dealContracts.id, dealId));
  }

  async savePaymentAttempt(attempt: PaymentAttempt): Promise<PaymentAttempt> {
    await this.db.insert(paymentAttempts).values({
      id: attempt.id,
      dealId: attempt.dealId,
      providerOrderId: attempt.providerOrderId,
      providerPaymentId: attempt.providerPaymentId,
      status: attempt.status,
      idempotencyKey: attempt.idempotencyKey,
      createdAt: attempt.createdAt,
    });
    return attempt;
  }

  async getPaymentAttemptByOrderId(providerOrderId: string): Promise<PaymentAttempt | undefined> {
    const [row] = await this.db
      .select()
      .from(paymentAttempts)
      .where(eq(paymentAttempts.providerOrderId, providerOrderId))
      .limit(1);

    if (!row) return undefined;

    return {
      id: row.id,
      dealId: row.dealId,
      providerOrderId: row.providerOrderId,
      providerPaymentId: row.providerPaymentId,
      status: row.status,
      idempotencyKey: row.idempotencyKey,
      createdAt: row.createdAt,
    };
  }

  async appendEvent(event: AuditEvent): Promise<AuditEvent> {
    await this.db.insert(auditEvents).values({
      id: event.id,
      dealId: event.dealId,
      eventType: event.eventType,
      payload: event.payload,
      idempotencyKey: event.idempotencyKey,
      createdAt: event.createdAt,
    });
    return event;
  }

  async getEventByIdempotencyKey(idempotencyKey: string): Promise<AuditEvent | undefined> {
    const [row] = await this.db
      .select()
      .from(auditEvents)
      .where(eq(auditEvents.idempotencyKey, idempotencyKey))
      .limit(1);

    if (!row) return undefined;

    return {
      id: row.id,
      dealId: row.dealId,
      eventType: row.eventType,
      payload: row.payload as Record<string, unknown>,
      idempotencyKey: row.idempotencyKey,
      createdAt: row.createdAt,
    };
  }

  async listEvents(dealId?: string | null): Promise<AuditEvent[]> {
    const condition = dealId === undefined ? undefined : dealId ? eq(auditEvents.dealId, dealId) : isNull(auditEvents.dealId);
    const query = this.db.select().from(auditEvents);
    const rows = condition ? await query.where(condition).orderBy(asc(auditEvents.createdAt)) : await query.orderBy(asc(auditEvents.createdAt));
    return rows.map((row) => ({
      id: row.id,
      dealId: row.dealId,
      eventType: row.eventType,
      payload: row.payload as Record<string, unknown>,
      idempotencyKey: row.idempotencyKey,
      createdAt: row.createdAt,
    }));
  }

  async transaction<T>(operation: (repository: CommerceRepository) => Promise<T>): Promise<T> {
    return this.db.transaction(async (transaction) => operation(new PostgresCommerceRepository(transaction)));
  }
}
