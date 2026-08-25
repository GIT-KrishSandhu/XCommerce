import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import { CommerceService, CommerceStateError } from "@/server/commerce-service";
import { MemoryCommerceStore } from "@/server/memory-store";

describe("Checkout and Webhook Integration Flow", () => {
  const secret = "test_webhook_secret_key";

  async function mockOrderCreator(params: { amount: number; currency: string; receipt: string }) {
    return {
      id: `order_mock_${Date.now()}`,
      entity: "order",
      amount: params.amount,
      currency: params.currency,
      receipt: params.receipt,
      status: "created",
    };
  }

  it("completes happy path: intent -> approved quote -> checkout order -> payment captured webhook -> PAID", async () => {
    const store = new MemoryCommerceStore();
    const service = new CommerceService(store);

    // 1. Create intent
    const intent = await service.createIntent({
      rawRequest: "Sustainable birthday gift under 2500",
      category: "gifts",
      budgetAmount: 250000,
    });

    // 2. Create approved quote
    const now = new Date("2026-08-24T12:00:00Z");
    const { deal } = await service.createQuote(
      {
        buyerIntentId: intent.id,
        items: [{ sku: "GIFT-102", quantity: 1 }],
        discountPercent: 5,
        isFirstTimeBuyer: true,
      },
      now
    );

    expect(deal.status).toBe("APPROVED");

    // 3. Create checkout session
    const checkout = await service.createCheckoutSession(deal.id, mockOrderCreator, now);
    expect(checkout.dealId).toBe(deal.id);
    expect(checkout.providerOrderId).toContain("order_mock_");

    const updatedQuote = await service.getQuote(deal.id);
    expect(updatedQuote.deal.status).toBe("ORDER_CREATED");

    // 4. Send payment.captured webhook
    const eventId = "evt_test_1001";
    const webhookPayload = {
      entity: "event",
      event: "payment.captured",
      event_id: eventId,
      payload: {
        payment: {
          entity: {
            id: "pay_test_999",
            order_id: checkout.providerOrderId,
            amount: deal.totalAmount,
            notes: { deal_id: deal.id },
          },
        },
      },
    };

    const rawBody = JSON.stringify(webhookPayload);
    const signature = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");

    const webhookResult = await service.processWebhookEvent(webhookPayload, rawBody, signature, secret);
    expect(webhookResult.status).toBe("PROCESSED");
    expect(webhookResult.dealStatus).toBe("PAID");

    // 5. Verify final status and audit receipt
    const receipt = await service.getReceipt(deal.id);
    expect(receipt.deal.status).toBe("PAID");
    const eventTypes = receipt.events.map((e) => e.eventType);
    expect(eventTypes).toContain("OFFER_PROPOSED");
    expect(eventTypes).toContain("DEAL_APPROVED");
    expect(eventTypes).toContain("ORDER_CREATED");
    expect(eventTypes).toContain("PAYMENT_CAPTURED");
    expect(eventTypes).toContain("FULFILLMENT_CREATED");
  });

  it("safely ignores duplicate webhook events via idempotency key (The Bar requirement)", async () => {
    const store = new MemoryCommerceStore();
    const service = new CommerceService(store);

    const intent = await service.createIntent({
      rawRequest: "Soy candle gift",
      category: "gifts",
      budgetAmount: 200000,
    });

    const now = new Date("2026-08-24T12:00:00Z");
    const { deal } = await service.createQuote(
      {
        buyerIntentId: intent.id,
        items: [{ sku: "GIFT-102", quantity: 1 }],
        discountPercent: 0,
        isFirstTimeBuyer: false,
      },
      now
    );

    const checkout = await service.createCheckoutSession(deal.id, mockOrderCreator, now);

    const eventId = "evt_duplicate_test_777";
    const webhookPayload = {
      entity: "event",
      event: "payment.captured",
      event_id: eventId,
      payload: {
        payment: {
          entity: {
            id: "pay_test_777",
            order_id: checkout.providerOrderId,
            notes: { deal_id: deal.id },
          },
        },
      },
    };

    const rawBody = JSON.stringify(webhookPayload);
    const signature = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");

    // First call: PROCESSED
    const firstCall = await service.processWebhookEvent(webhookPayload, rawBody, signature, secret);
    expect(firstCall.status).toBe("PROCESSED");

    // Second call: DUPLICATE_IGNORED
    const secondCall = await service.processWebhookEvent(webhookPayload, rawBody, signature, secret);
    expect(secondCall.status).toBe("DUPLICATE_IGNORED");

    // Verify only ONE FULFILLMENT_CREATED event exists
    const receipt = await service.getReceipt(deal.id);
    const fulfillmentEvents = receipt.events.filter((e) => e.eventType === "FULFILLMENT_CREATED");
    expect(fulfillmentEvents).toHaveLength(1);

    const duplicateEvents = receipt.events.filter((e) => e.eventType === "DUPLICATE_IGNORED");
    expect(duplicateEvents).toHaveLength(1);
  });

  it("rejects checkout for an expired Deal Contract", async () => {
    const store = new MemoryCommerceStore();
    const service = new CommerceService(store);

    const intent = await service.createIntent({
      rawRequest: "Gift hamper",
      category: "gifts",
      budgetAmount: 250000,
    });

    const createTime = new Date("2026-08-24T12:00:00Z");
    const { deal } = await service.createQuote(
      {
        buyerIntentId: intent.id,
        items: [{ sku: "GIFT-102", quantity: 1 }],
        discountPercent: 0,
        isFirstTimeBuyer: false,
      },
      createTime
    );

    // Attempt checkout 20 minutes later (after 15 min expiry)
    const checkoutTime = new Date("2026-08-24T12:20:00Z");

    await expect(service.createCheckoutSession(deal.id, mockOrderCreator, checkoutTime)).rejects.toThrow(
      CommerceStateError
    );

    const expiredQuote = await service.getQuote(deal.id);
    expect(expiredQuote.deal.status).toBe("EXPIRED");
  });

  it("rejects checkout for a REJECTED deal", async () => {
    const store = new MemoryCommerceStore();
    const service = new CommerceService(store);

    const intent = await service.createIntent({
      rawRequest: "Low margin request",
      category: "gifts",
      budgetAmount: 250000,
    });

    // Discount of 25% breaks minimum margin policy
    const { deal } = await service.createQuote({
      buyerIntentId: intent.id,
      items: [{ sku: "GIFT-102", quantity: 1 }],
      discountPercent: 25,
      isFirstTimeBuyer: true,
    });

    expect(deal.status).toBe("REJECTED");

    await expect(service.createCheckoutSession(deal.id, mockOrderCreator)).rejects.toThrow(
      CommerceStateError
    );
  });
});
