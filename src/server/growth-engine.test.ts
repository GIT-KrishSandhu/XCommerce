import { describe, expect, it } from "vitest";
import { GrowthEngine } from "./growth-engine";
import { MemoryCommerceStore } from "./memory-store";

describe("GrowthEngine", () => {
  it("records growth interventions and calculates treatment vs control uplift", async () => {
    const store = new MemoryCommerceStore();
    const engine = new GrowthEngine(store);

    await engine.recordIntervention({
      dealId: "deal_1",
      interventionType: "BUNDLE",
      treatment: true,
      expectedIncrementalMargin: 40000,
      observedOrderAmount: 229900,
    });

    await engine.recordIntervention({
      dealId: "deal_2",
      interventionType: "DISCOUNT",
      treatment: false,
      expectedIncrementalMargin: 0,
      observedOrderAmount: 189900,
    });

    const metrics = await engine.calculateGrowthMetrics();

    expect(metrics.treatmentGroup.totalSessions).toBe(1);
    expect(metrics.treatmentGroup.conversions).toBe(1);
    expect(metrics.treatmentGroup.averageOrderValue).toBe(229900);

    expect(metrics.controlGroup.totalSessions).toBe(1);
    expect(metrics.controlGroup.conversions).toBe(1);
    expect(metrics.controlGroup.averageOrderValue).toBe(189900);

    expect(metrics.observedUplift.aovUpliftPercent).toBeGreaterThan(0);
  });
});
