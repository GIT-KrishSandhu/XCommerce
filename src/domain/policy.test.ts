import { describe, expect, it } from "vitest";
import { canApproveDeal, evaluateMerchantPolicies } from "@/domain/policy";

const compliantInput = {
  discountPercent: 10,
  marginPercentAfterDiscount: 18,
  isFirstTimeBuyer: true,
  totalAmount: 219_900,
  fulfillmentConfidence: "HIGH" as const,
  inventoryAvailable: true,
};

describe("merchant policy gate", () => {
  it("approves an offer within all merchant controls", () => {
    const decisions = evaluateMerchantPolicies(compliantInput);
    expect(canApproveDeal(decisions)).toBe(true);
  });

  it("rejects a discount that breaches the margin floor", () => {
    const decisions = evaluateMerchantPolicies({
      ...compliantInput,
      marginPercentAfterDiscount: 14.99,
    });
    expect(canApproveDeal(decisions)).toBe(false);
    expect(decisions.find((item) => item.ruleId === "MINIMUM_MARGIN")?.passed).toBe(false);
  });

  it("requires high confidence for a next-day promise", () => {
    const decisions = evaluateMerchantPolicies({
      ...compliantInput,
      fulfillmentConfidence: "MEDIUM",
    });
    expect(decisions.find((item) => item.ruleId === "NEXT_DAY_DELIVERY_CONFIDENCE")?.passed).toBe(false);
  });
});

