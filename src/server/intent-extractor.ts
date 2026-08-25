import { callOpenRouterJSON } from "./openrouter-client";
import type { CreateBuyerIntent } from "@/domain/schemas";

export interface ExtractedIntentPayload {
  category: string;
  budgetAmount: number;
  currency: string;
  requestedDeliveryDate?: string;
  preferences: Record<string, string>;
  missingConstraints: string[];
}

export async function extractBuyerIntentFromText(
  rawRequest: string
): Promise<{ intent: CreateBuyerIntent; isFallback: boolean }> {
  // Deterministic fallback extraction rules
  const fallbackCategory = rawRequest.toLowerCase().includes("candle")
    ? "gifts"
    : rawRequest.toLowerCase().includes("tea")
    ? "gifts"
    : "sustainable-gifts";

  // Parse numbers like 2500 or 2,500
  const budgetMatch = rawRequest.match(/under\s+(?:₹|INR\s*)?([\d,]+)/i) || rawRequest.match(/(\d+[\d,]*)\s*(?:rupees|INR)?/i);
  const parsedBudget = budgetMatch ? parseInt(budgetMatch[1].replace(/,/g, ""), 10) * 100 : 250000;

  const fallback: ExtractedIntentPayload = {
    category: fallbackCategory,
    budgetAmount: parsedBudget,
    currency: "INR",
    preferences: {
      giftMessage: rawRequest.toLowerCase().includes("gift message") ? "true" : "false",
      sustainable: "true",
    },
    missingConstraints: [],
  };

  const systemPrompt = `You are a sales intent extractor for an e-commerce sales desk.
Extract category, budgetAmount (in paisa, 1 INR = 100 paisa), currency (default INR), requestedDeliveryDate (ISO string or null), preferences object, and missingConstraints array.`;

  const userPrompt = `Extract buyer intent from request: "${rawRequest}"`;

  const { data, isFallback } = await callOpenRouterJSON<ExtractedIntentPayload>(systemPrompt, userPrompt, fallback);

  return {
    intent: {
      rawRequest,
      category: data.category || fallback.category,
      budgetAmount: data.budgetAmount || fallback.budgetAmount,
      currency: "INR" as const,
      requestedDeliveryDate: data.requestedDeliveryDate,
      preferences: data.preferences || fallback.preferences,
    },
    isFallback,
  };
}
