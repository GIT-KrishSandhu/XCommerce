import { describe, expect, it } from "vitest";
import { assertTransition, canTransition, isTerminalStatus } from "@/domain/deal-state";

describe("deal state machine", () => {
  it("allows the safe payment happy path", () => {
    expect(canTransition("APPROVED", "ORDER_CREATED")).toBe(true);
    expect(canTransition("PAYMENT_PENDING", "PAID")).toBe(true);
    expect(canTransition("PAID", "FULFILLED")).toBe(true);
  });

  it("rejects a fulfillment attempt before verified payment", () => {
    expect(() => assertTransition("PAYMENT_PENDING", "FULFILLED")).toThrow(
      "Invalid deal transition",
    );
  });

  it("marks completed and rejected deals as terminal", () => {
    expect(isTerminalStatus("FULFILLED")).toBe(true);
    expect(isTerminalStatus("REJECTED")).toBe(true);
    expect(isTerminalStatus("PAID")).toBe(false);
  });
});

