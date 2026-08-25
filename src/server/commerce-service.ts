import { randomUUID } from "node:crypto";
import { addDays, toIsoDate } from "@/server/date";
import { catalogVersion, findCatalogProduct } from "@/domain/catalog";
import { canApproveDeal, evaluateMerchantPolicies } from "@/domain/policy";
import type { BuyerIntent, CreateBuyerIntent, CreateQuote, DealContract } from "@/domain/schemas";
import type { CommerceRepository } from "@/server/commerce-repository";
import { commerceStore } from "@/server/memory-store";
import { createRazorpayOrder, verifyWebhookSignature } from "@/server/razorpay-client";

const DEAL_EXPIRY_MINUTES = 15;

export class CommerceService {
  constructor(private readonly store: CommerceRepository = commerceStore) {}

  async createIntent(input: CreateBuyerIntent): Promise<BuyerIntent> {
    const intent: BuyerIntent = {
      id: randomUUID(),
      sessionId: input.sessionId ?? randomUUID(),
      rawRequest: input.rawRequest,
      category: input.category,
      budgetAmount: input.budgetAmount,
      currency: input.currency ?? "INR",
      requestedDeliveryDate: input.requestedDeliveryDate,
      preferences: input.preferences ?? {},
      missingConstraints: [],
    };

    await this.store.transaction(async (repository) => {
      await repository.saveIntent(intent);
      await this.appendEvent(repository, null, "INTENT_CREATED", { intentId: intent.id, category: intent.category });
    });
    return intent;
  }

  async createQuote(input: CreateQuote, now = new Date()) {
    const intent = await this.store.getIntent(input.buyerIntentId);
    if (!intent) throw new CommerceNotFoundError("Buyer intent was not found.");

    const pricedItems = input.items.map((line) => {
      const product = findCatalogProduct(line.sku);
      if (!product) throw new CommerceValidationError(`Unknown SKU: ${line.sku}`);
      return { product, quantity: line.quantity };
    });

    const baseAmount = pricedItems.reduce((sum, line) => sum + line.product.priceAmount * line.quantity, 0);
    const totalCostAmount = pricedItems.reduce((sum, line) => sum + line.product.unitCostAmount * line.quantity, 0);
    const discountAmount = Math.floor((baseAmount * input.discountPercent) / 100);
    const totalAmount = baseAmount - discountAmount;
    const marginPercentAfterDiscount = totalAmount === 0 ? 0 : ((totalAmount - totalCostAmount) / totalAmount) * 100;
    const deliveryDays = Math.max(...pricedItems.map((line) => line.product.deliveryDays));
    const fulfillmentConfidence = pricedItems.every((line) => line.product.deliveryConfidence === "HIGH")
      ? "HIGH"
      : "MEDIUM";
    const inventoryAvailable = pricedItems.every((line) => line.product.availableQuantity >= line.quantity);
    const policyDecisions = evaluateMerchantPolicies({
      discountPercent: input.discountPercent,
      marginPercentAfterDiscount,
      isFirstTimeBuyer: input.isFirstTimeBuyer,
      totalAmount,
      fulfillmentConfidence,
      inventoryAvailable,
    });
    const approved = canApproveDeal(policyDecisions);
    const deal: DealContract = {
      id: randomUUID(),
      version: 1,
      buyerIntentId: intent.id,
      catalogVersion,
      items: pricedItems.map(({ product, quantity }) => ({
        sku: product.sku,
        quantity,
        unitAmount: product.priceAmount,
      })),
      totalAmount,
      currency: "INR",
      fulfillmentDate: toIsoDate(addDays(now, deliveryDays)),
      fulfillmentConfidence,
      policyVersion: "policy_v1",
      status: approved ? "APPROVED" : "REJECTED",
      expiresAt: new Date(now.getTime() + DEAL_EXPIRY_MINUTES * 60_000),
      createdAt: now,
    };

    await this.store.transaction(async (repository) => {
      await repository.saveQuote({ deal, policyDecisions });
      await this.appendEvent(repository, deal.id, "OFFER_PROPOSED", { baseAmount, discountAmount, totalAmount, items: deal.items });
      await this.appendEvent(repository, deal.id, "POLICY_EVALUATED", { decisions: policyDecisions });
      await this.appendEvent(repository, deal.id, approved ? "DEAL_APPROVED" : "DEAL_REJECTED", {
        status: deal.status,
        policyVersion: deal.policyVersion,
      });
    });
    return { deal, policyDecisions };
  }

  async getQuote(dealId: string) {
    const quote = await this.store.getQuote(dealId);
    if (!quote) throw new CommerceNotFoundError("Deal Contract was not found.");
    return quote;
  }

  async createCheckoutSession(dealId: string, orderCreator = createRazorpayOrder, now = new Date()) {
    const quote = await this.getQuote(dealId);
    const { deal } = quote;

    if (deal.expiresAt <= now) {
      await this.store.transaction(async (repo) => {
        await repo.updateQuoteStatus(dealId, "EXPIRED");
        await this.appendEvent(repo, dealId, "DEAL_EXPIRED", { expiresAt: deal.expiresAt });
      });
      throw new CommerceStateError("Deal Contract has expired.");
    }

    if (deal.status !== "APPROVED") {
      throw new CommerceStateError(`Cannot checkout deal in status '${deal.status}'. Must be 'APPROVED'.`);
    }

    const order = await orderCreator({
      amount: deal.totalAmount,
      currency: deal.currency,
      receipt: deal.id,
      notes: { deal_id: deal.id },
    });

    const paymentAttemptId = randomUUID();

    await this.store.transaction(async (repository) => {
      await repository.savePaymentAttempt({
        id: paymentAttemptId,
        dealId: deal.id,
        providerOrderId: order.id,
        providerPaymentId: null,
        status: "ORDER_CREATED",
        idempotencyKey: order.id,
        createdAt: now,
      });
      await repository.updateQuoteStatus(deal.id, "ORDER_CREATED");
      await this.appendEvent(repository, deal.id, "ORDER_CREATED", {
        providerOrderId: order.id,
        totalAmount: deal.totalAmount,
        currency: deal.currency,
      });
    });

    return {
      dealId: deal.id,
      providerOrderId: order.id,
      totalAmount: deal.totalAmount,
      currency: deal.currency,
      razorpayKeyId: process.env.RAZORPAY_KEY_ID ?? "rzp_test_placeholder",
    };
  }

  async processWebhookEvent(
    payload: Record<string, unknown>,
    rawBody: string,
    signature: string,
    secret: string = process.env.RAZORPAY_WEBHOOK_SECRET ?? "whsec_dev"
  ) {
    const isValid = verifyWebhookSignature(rawBody, signature, secret);
    if (!isValid) {
      throw new CommerceValidationError("Invalid Razorpay webhook signature.");
    }

    const eventId = String(payload.event_id || payload.id || randomUUID());
    const existingEvent = await this.store.getEventByIdempotencyKey(eventId);

    if (existingEvent) {
      const dealId = existingEvent.dealId;
      await this.store.transaction(async (repository) => {
        await repository.appendEvent({
          id: randomUUID(),
          dealId,
          eventType: "DUPLICATE_IGNORED",
          payload: { eventId, originalEventType: payload.event },
          createdAt: new Date(),
        });
      });
      return { status: "DUPLICATE_IGNORED", eventId };
    }

    const eventType = String(payload.event || "");
    const eventPayload = (payload.payload as Record<string, unknown>) || {};
    const paymentEntity = (eventPayload.payment as { entity?: Record<string, unknown> })?.entity;
    const orderEntity = (eventPayload.order as { entity?: Record<string, unknown> })?.entity;

    const providerOrderId = String(paymentEntity?.order_id || orderEntity?.id || "");
    const paymentNotes = paymentEntity?.notes as Record<string, string> | undefined;
    const orderNotes = orderEntity?.notes as Record<string, string> | undefined;
    const dealId = paymentNotes?.deal_id || orderNotes?.deal_id || null;

    let resolvedDealId = dealId;

    if (!resolvedDealId && providerOrderId) {
      const attempt = await this.store.getPaymentAttemptByOrderId(providerOrderId);
      if (attempt) resolvedDealId = attempt.dealId;
    }

    if (eventType === "payment.captured" || eventType === "order.paid") {
      await this.store.transaction(async (repository) => {
        if (resolvedDealId) {
          await repository.updateQuoteStatus(resolvedDealId, "PAID");
        }
        await repository.appendEvent({
          id: randomUUID(),
          dealId: resolvedDealId,
          eventType: "PAYMENT_CAPTURED",
          payload: { eventId, eventType, providerOrderId, paymentId: paymentEntity?.id },
          idempotencyKey: eventId,
          createdAt: new Date(),
        });
        if (resolvedDealId) {
          await repository.appendEvent({
            id: randomUUID(),
            dealId: resolvedDealId,
            eventType: "FULFILLMENT_CREATED",
            payload: { dealId: resolvedDealId, status: "READY_FOR_DISPATCH" },
            createdAt: new Date(),
          });
        }
      });
      return { status: "PROCESSED", eventId, dealStatus: "PAID" };
    }

    if (eventType === "payment.failed") {
      await this.store.transaction(async (repository) => {
        if (resolvedDealId) {
          await repository.updateQuoteStatus(resolvedDealId, "PAYMENT_FAILED");
        }
        await repository.appendEvent({
          id: randomUUID(),
          dealId: resolvedDealId,
          eventType: "PAYMENT_FAILED",
          payload: { eventId, eventType, providerOrderId, error: paymentEntity?.error_description },
          idempotencyKey: eventId,
          createdAt: new Date(),
        });
      });
      return { status: "PROCESSED", eventId, dealStatus: "PAYMENT_FAILED" };
    }

    await this.store.transaction(async (repository) => {
      await repository.appendEvent({
        id: randomUUID(),
        dealId: resolvedDealId,
        eventType: "WEBHOOK_RECEIVED",
        payload: { eventId, eventType },
        idempotencyKey: eventId,
        createdAt: new Date(),
      });
    });

    return { status: "PROCESSED", eventId };
  }

  async getReceipt(dealId: string) {
    const quote = await this.getQuote(dealId);
    return {
      deal: quote.deal,
      policyDecisions: quote.policyDecisions,
      events: await this.store.listEvents(dealId),
    };
  }

  private appendEvent(repository: CommerceRepository, dealId: string | null, eventType: string, payload: Record<string, unknown>) {
    return repository.appendEvent({
      id: randomUUID(),
      dealId,
      eventType,
      payload,
      createdAt: new Date(),
    });
  }
}

export class CommerceNotFoundError extends Error {}
export class CommerceValidationError extends Error {}
export class CommerceStateError extends Error {}
