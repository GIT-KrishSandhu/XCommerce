import { filterCatalog, seedCatalog, type CatalogProduct } from "@/domain/catalog";
import type { BuyerIntent, DealContract } from "@/domain/schemas";
import type { AuditEvent } from "@/server/commerce-repository";

export interface ContextPacket {
  buyerIntent: BuyerIntent;
  eligibleProducts: CatalogProduct[];
  merchantPoliciesSummary: string[];
  activeDeal?: {
    id: string;
    status: DealContract["status"];
    totalAmount: number;
    expiresAt: string;
  };
  recentDecisionsSummary: string[];
}

export function buildContextPacket(params: {
  intent: BuyerIntent;
  activeDeal?: DealContract;
  recentEvents?: AuditEvent[];
  maxProducts?: number;
}): ContextPacket {
  const { intent, activeDeal, recentEvents = [], maxProducts = 3 } = params;

  let eligibleProducts = filterCatalog({
    category: intent.category === "sustainable-gifts" ? "gifts" : intent.category,
    maximumAmount: intent.budgetAmount,
  }).slice(0, maxProducts);

  // If no products match the requested category (e.g. restaurant), fall back to available products within budget
  if (eligibleProducts.length === 0) {
    eligibleProducts = filterCatalog({
      maximumAmount: intent.budgetAmount,
    }).slice(0, maxProducts);
  }

  // If still empty (e.g. budget is too low), provide all catalog products as reference
  if (eligibleProducts.length === 0) {
    eligibleProducts = seedCatalog.slice(0, maxProducts);
  }

  const merchantPoliciesSummary = [
    "Discount must not cause margin to fall below 15%.",
    "First-time buyer discount may not exceed 10%.",
    "Next-day delivery requires HIGH fulfillment confidence.",
    "Deals above ₹5,000 require merchant approval state.",
    "All inventory must be in stock or reserved.",
  ];

  const recentDecisionsSummary = recentEvents.slice(-5).map((e) => `${e.eventType}: ${JSON.stringify(e.payload)}`);

  return {
    buyerIntent: intent,
    eligibleProducts,
    merchantPoliciesSummary,
    activeDeal: activeDeal
      ? {
          id: activeDeal.id,
          status: activeDeal.status,
          totalAmount: activeDeal.totalAmount,
          expiresAt: activeDeal.expiresAt.toISOString(),
        }
      : undefined,
    recentDecisionsSummary,
  };
}
