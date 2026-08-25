import { catalogVersion } from "@/domain/catalog";

export const merchantCapability = {
  merchantId: "xcommerce-sustainable-gifts",
  merchantName: "Verdant Gifting Co.",
  catalogVersion,
  currency: "INR",
  checkout: {
    supported: true,
    provider: "Razorpay",
    testModeOnly: true,
    dealContractRequired: true,
  },
  purchaseRequirements: ["approved_deal_contract", "unexpired_price_lock", "verified_payment"],
  productFields: [
    "sku",
    "title",
    "priceAmount",
    "availableQuantity",
    "deliveryConfidence",
    "sustainabilityEvidence",
    "returnWindowDays",
  ],
  policySummary: {
    minimumMarginPercent: 15,
    maximumFirstTimeBuyerDiscountPercent: 10,
    highValueApprovalAmount: 500_000,
    nextDayDeliveryRequiresConfidence: "HIGH",
  },
} as const;

