import { evaluateMerchantPolicies, canApproveDeal } from "@/domain/policy";
import type { CatalogProduct } from "@/domain/catalog";
import type { ContextPacket } from "./context-curator";
import { callOpenRouterJSON } from "./openrouter-client";

export type PlaybookType =
  | "QUALIFY"
  | "COMPARE_OPTIONS"
  | "RESOLVE_OBJECTION"
  | "BUNDLE"
  | "RESERVE"
  | "CLOSE";

export interface OfferAlternative {
  offerId: string;
  label: "Lowest Cost" | "Best Value" | "Best Fit";
  playbook: PlaybookType;
  items: { sku: string; quantity: number; title: string; unitPrice: number }[];
  baseAmount: number;
  discountPercent: number;
  totalAmount: number;
  explanation: string;
  policyStatus: "PASS" | "FAIL";
  policyExplanation: string;
}

export interface RecommendationResult {
  selectedPlaybook: PlaybookType;
  rationale: string;
  offerFrontier: OfferAlternative[];
  isFallback: boolean;
}

export async function generateSalesRecommendations(
  context: ContextPacket,
  isFirstTimeBuyer = true
): Promise<RecommendationResult> {
  const { buyerIntent, eligibleProducts } = context;

  // Build policy-evaluated offer candidates deterministically
  const offerFrontier: OfferAlternative[] = [];

  for (const product of eligibleProducts) {
    const baseAmount = product.priceAmount;
    const discountPercent = isFirstTimeBuyer ? 5 : 0;
    const totalAmount = baseAmount - Math.floor((baseAmount * discountPercent) / 100);
    const marginPercentAfterDiscount = ((totalAmount - product.unitCostAmount) / totalAmount) * 100;

    const policies = evaluateMerchantPolicies({
      discountPercent,
      marginPercentAfterDiscount,
      isFirstTimeBuyer,
      totalAmount,
      fulfillmentConfidence: product.deliveryConfidence,
      inventoryAvailable: product.availableQuantity > 0,
    });

    const passed = canApproveDeal(policies);
    const failingPolicy = policies.find((p) => !p.passed);

    let label: "Lowest Cost" | "Best Value" | "Best Fit" = "Best Fit";
    if (product.priceAmount <= 150000) label = "Lowest Cost";
    else if (product.sustainabilityEvidence.length >= 3) label = "Best Value";

    offerFrontier.push({
      offerId: `offer_${product.sku.toLowerCase()}`,
      label,
      playbook: "COMPARE_OPTIONS",
      items: [{ sku: product.sku, quantity: 1, title: product.title, unitPrice: product.priceAmount }],
      baseAmount,
      discountPercent,
      totalAmount,
      explanation: `${product.title}: ${product.description}`,
      policyStatus: passed ? "PASS" : "FAIL",
      policyExplanation: passed
        ? "Passed all merchant commercial policies."
        : `Policy violation: ${failingPolicy?.explanation ?? "Policy gate failed"}`,
    });
  }

  // LLM Playbook Selection Prompt
  const fallbackResult: RecommendationResult = {
    selectedPlaybook: "COMPARE_OPTIONS",
    rationale: `Selected COMPARE_OPTIONS to present ${offerFrontier.filter((o) => o.policyStatus === "PASS").length} policy-valid offers matching budget ₹${(buyerIntent.budgetAmount ?? 250000) / 100}.`,
    offerFrontier: offerFrontier.slice(0, 3),
    isFallback: true,
  };

  const systemPrompt = `You are an AI Sales Strategist for an agentic merchant sales desk.
Analyze the buyer intent and context. Select exactly one playbook: QUALIFY, COMPARE_OPTIONS, RESOLVE_OBJECTION, BUNDLE, RESERVE, or CLOSE.
Provide a clear rationale.`;

  const userPrompt = `Intent: ${JSON.stringify(buyerIntent)}
Eligible offers: ${JSON.stringify(offerFrontier)}`;

  const { data, isFallback } = await callOpenRouterJSON<{ selectedPlaybook: PlaybookType; rationale: string }>(
    systemPrompt,
    userPrompt,
    { selectedPlaybook: "COMPARE_OPTIONS", rationale: fallbackResult.rationale }
  );

  return {
    selectedPlaybook: data.selectedPlaybook || "COMPARE_OPTIONS",
    rationale: data.rationale || fallbackResult.rationale,
    offerFrontier: offerFrontier.slice(0, 3),
    isFallback,
  };
}
