import { z } from "zod";

export const CatalogProductSchema = z.object({
  sku: z.string().min(1),
  title: z.string().min(1),
  category: z.string().min(1),
  description: z.string().min(1),
  priceAmount: z.number().int().positive(),
  unitCostAmount: z.number().int().positive(),
  availableQuantity: z.number().int().nonnegative(),
  sustainabilityEvidence: z.array(z.string()).min(1),
  deliveryConfidence: z.enum(["LOW", "MEDIUM", "HIGH"]),
  deliveryDays: z.number().int().positive(),
  returnWindowDays: z.number().int().nonnegative(),
});

export type CatalogProduct = z.infer<typeof CatalogProductSchema>;

export const catalogVersion = "catalog_2026_08_23_01";

export const seedCatalog: CatalogProduct[] = [
  {
    sku: "GIFT-102",
    title: "Hand-poured Soy Candle Gift Set",
    category: "gifts",
    description: "Two hand-poured soy candles in reusable glass jars with a recyclable gift sleeve.",
    priceAmount: 1_899_00,
    unitCostAmount: 1_360_00,
    availableQuantity: 12,
    sustainabilityEvidence: ["Soy wax", "Recyclable sleeve", "Reusable glass jars"],
    deliveryConfidence: "HIGH",
    deliveryDays: 1,
    returnWindowDays: 7,
  },
  {
    sku: "GIFT-203",
    title: "Artisan Tea and Bamboo Tumbler Bundle",
    category: "gifts",
    description: "Single-origin tea assortment paired with a reusable bamboo tumbler.",
    priceAmount: 2_299_00,
    unitCostAmount: 1_610_00,
    availableQuantity: 8,
    sustainabilityEvidence: ["Plastic-free packaging", "Reusable tumbler", "Direct-trade tea"],
    deliveryConfidence: "HIGH",
    deliveryDays: 1,
    returnWindowDays: 7,
  },
  {
    sku: "GIFT-307",
    title: "Upcycled Desk Planter Kit",
    category: "gifts",
    description: "An upcycled metal planter with herb seeds and a handwritten gift-message card.",
    priceAmount: 1_499_00,
    unitCostAmount: 980_00,
    availableQuantity: 0,
    sustainabilityEvidence: ["Upcycled metal", "Compostable seed pack", "Local assembly"],
    deliveryConfidence: "MEDIUM",
    deliveryDays: 2,
    returnWindowDays: 7,
  },
];

export function findCatalogProduct(sku: string): CatalogProduct | undefined {
  return seedCatalog.find((product) => product.sku === sku);
}

export function filterCatalog(input: { category?: string; maximumAmount?: number; sustainableOnly?: boolean }) {
  return seedCatalog.filter((product) => {
    if (input.category && product.category !== input.category) return false;
    if (input.maximumAmount && product.priceAmount > input.maximumAmount) return false;
    if (input.sustainableOnly && product.sustainabilityEvidence.length === 0) return false;
    return true;
  });
}

