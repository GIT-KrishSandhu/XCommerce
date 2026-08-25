import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { CommerceService } from "@/server/commerce-service";
import { MemoryCommerceStore } from "@/server/memory-store";

function createService() {
  return new CommerceService(new MemoryCommerceStore());
}

describe("CommerceService", () => {
  it("creates an approved, expiring Deal Contract and audit receipt", async () => {
    const commerce = createService();
    const intent = await commerce.createIntent({
      sessionId: randomUUID(),
      rawRequest: "A sustainable gift under ₹2,500 delivered tomorrow.",
      category: "gifts",
      budgetAmount: 250_000,
      requestedDeliveryDate: "2026-08-24",
      preferences: { sustainability: "required" },
    });

    const quote = await commerce.createQuote({
      buyerIntentId: intent.id,
      items: [{ sku: "GIFT-102", quantity: 1 }],
      discountPercent: 5,
      isFirstTimeBuyer: true,
    }, new Date("2026-08-23T12:00:00.000Z"));

    expect(quote.deal.status).toBe("APPROVED");
    expect(quote.deal.totalAmount).toBe(180_405);
    expect(quote.deal.fulfillmentDate).toBe("2026-08-24");
    expect(quote.deal.expiresAt.toISOString()).toBe("2026-08-23T12:15:00.000Z");
    expect((await commerce.getReceipt(quote.deal.id)).events.map((event) => event.eventType)).toEqual([
      "OFFER_PROPOSED",
      "POLICY_EVALUATED",
      "DEAL_APPROVED",
    ]);
  });

  it("records a rejected deal rather than issuing an invalid payment-ready contract", async () => {
    const commerce = createService();
    const intent = await commerce.createIntent({
      rawRequest: "A gift delivered tomorrow.",
      category: "gifts",
      preferences: {},
    });

    const quote = await commerce.createQuote({
      buyerIntentId: intent.id,
      items: [{ sku: "GIFT-307", quantity: 1 }],
      discountPercent: 0,
      isFirstTimeBuyer: false,
    });

    expect(quote.deal.status).toBe("REJECTED");
    expect(quote.policyDecisions.find((item) => item.ruleId === "INVENTORY_AVAILABLE")?.passed).toBe(false);
  });
});
