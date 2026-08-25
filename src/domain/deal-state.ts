import type { DealStatus } from "@/domain/schemas";

const transitions: Readonly<Record<DealStatus, readonly DealStatus[]>> = {
  DRAFT: ["QUOTED", "REJECTED"],
  QUOTED: ["APPROVED", "REJECTED", "EXPIRED"],
  APPROVED: ["ORDER_CREATED", "EXPIRED", "REJECTED"],
  ORDER_CREATED: ["PAYMENT_PENDING", "EXPIRED", "PAYMENT_FAILED"],
  PAYMENT_PENDING: ["PAID", "PAYMENT_FAILED", "PAYMENT_UNCERTAIN", "EXPIRED"],
  PAYMENT_UNCERTAIN: ["RECONCILING"],
  RECONCILING: ["PAID", "PAYMENT_FAILED"],
  PAID: ["FULFILLED"],
  PAYMENT_FAILED: ["ORDER_CREATED", "EXPIRED"],
  FULFILLED: [],
  EXPIRED: [],
  REJECTED: [],
};

export function canTransition(from: DealStatus, to: DealStatus): boolean {
  return transitions[from].includes(to);
}

export function assertTransition(from: DealStatus, to: DealStatus): void {
  if (!canTransition(from, to)) {
    throw new Error(`Invalid deal transition: ${from} → ${to}`);
  }
}

export function isTerminalStatus(status: DealStatus): boolean {
  return transitions[status].length === 0;
}

