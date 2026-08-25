import type { FulfillmentConfidence, PolicyDecision, PolicyRuleId } from "@/domain/schemas";

type PolicyEvaluationInput = {
  discountPercent: number;
  marginPercentAfterDiscount: number;
  isFirstTimeBuyer: boolean;
  totalAmount: number;
  fulfillmentConfidence: FulfillmentConfidence;
  inventoryAvailable: boolean;
};

const HIGH_VALUE_APPROVAL_PAISA = 500_000;

function decision(
  ruleId: PolicyRuleId,
  passed: boolean,
  explanation: string,
  input: Record<string, unknown>,
): PolicyDecision {
  return { ruleId, passed, explanation, input };
}

export function evaluateMerchantPolicies(input: PolicyEvaluationInput): PolicyDecision[] {
  return [
    decision(
      "MINIMUM_MARGIN",
      input.marginPercentAfterDiscount >= 15,
      input.marginPercentAfterDiscount >= 15
        ? "Margin after discount meets the 15% minimum."
        : "Margin after discount is below the required 15% minimum.",
      { marginPercentAfterDiscount: input.marginPercentAfterDiscount, minimumMarginPercent: 15 },
    ),
    decision(
      "FIRST_TIME_DISCOUNT_CAP",
      !input.isFirstTimeBuyer || input.discountPercent <= 10,
      !input.isFirstTimeBuyer || input.discountPercent <= 10
        ? "First-time buyer discount is within the 10% cap."
        : "First-time buyer discount exceeds the 10% cap.",
      { isFirstTimeBuyer: input.isFirstTimeBuyer, discountPercent: input.discountPercent, maximumDiscountPercent: 10 },
    ),
    decision(
      "NEXT_DAY_DELIVERY_CONFIDENCE",
      input.fulfillmentConfidence === "HIGH",
      input.fulfillmentConfidence === "HIGH"
        ? "Next-day delivery has high fulfillment confidence."
        : "Next-day delivery cannot be promised without high fulfillment confidence.",
      { fulfillmentConfidence: input.fulfillmentConfidence, requiredConfidence: "HIGH" },
    ),
    decision(
      "HIGH_VALUE_APPROVAL",
      input.totalAmount <= HIGH_VALUE_APPROVAL_PAISA,
      input.totalAmount <= HIGH_VALUE_APPROVAL_PAISA
        ? "Deal is within the autonomous transaction limit."
        : "Deal exceeds the autonomous transaction limit and requires merchant approval.",
      { totalAmount: input.totalAmount, autonomousLimit: HIGH_VALUE_APPROVAL_PAISA },
    ),
    decision(
      "INVENTORY_AVAILABLE",
      input.inventoryAvailable,
      input.inventoryAvailable ? "Inventory is available for the proposed deal." : "Inventory is unavailable for the proposed deal.",
      { inventoryAvailable: input.inventoryAvailable },
    ),
  ];
}

export function canApproveDeal(decisions: PolicyDecision[]): boolean {
  return decisions.every((item) => item.passed);
}

