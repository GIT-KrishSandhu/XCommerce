"use client";

import { useState } from "react";
import type { AuditEvent } from "@/server/commerce-repository";

interface DecisionReceiptReplayProps {
  dealId?: string;
  events: AuditEvent[];
  onTriggerDuplicate: (dealId: string) => void;
}

export function DecisionReceiptReplay({ dealId, events, onTriggerDuplicate }: DecisionReceiptReplayProps) {
  const [isSimulating, setIsSimulating] = useState(false);

  const handleSimulate = async () => {
    if (!dealId) return;
    setIsSimulating(true);
    await onTriggerDuplicate(dealId);
    setIsSimulating(false);
  };

  return (
    <div className="glass-card" style={{ background: "#ffffff" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.25rem" }}>
        <div>
          <h3 style={{ fontSize: "1.15rem", fontWeight: 700, color: "#0f172a" }}>Decision Receipt and Audit Trail</h3>
          <p style={{ fontSize: "0.875rem", color: "#475569" }}>
            Every commercial policy check, LLM action, and payment state transition is append-only and replayable.
          </p>
        </div>

        {dealId && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleSimulate}
            disabled={isSimulating}
            style={{ fontSize: "0.825rem" }}
          >
            {isSimulating ? "Simulating..." : "Simulate Duplicate Webhook"}
          </button>
        )}
      </div>

      {events.length === 0 ? (
        <div style={{ color: "#64748b", fontSize: "0.9rem", padding: "1rem 0" }}>
          No audit events recorded yet. Run a search query in the Buyer Assistant tab to generate events.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
          {events.map((event, idx) => {
            const isDuplicate = event.eventType === "DUPLICATE_IGNORED";
            const isPayment = event.eventType === "PAYMENT_CAPTURED";

            return (
              <div
                key={event.id || idx}
                style={{
                  padding: "0.85rem 1.15rem",
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  borderRadius: "var(--radius-sm)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.35rem" }}>
                  <span
                    style={{
                      fontSize: "0.8rem",
                      fontWeight: 700,
                      color: isDuplicate ? "#b45309" : isPayment ? "#15803d" : "#2563eb",
                      fontFamily: "monospace",
                      letterSpacing: "0.03em",
                    }}
                  >
                    {event.eventType}
                  </span>
                  <span style={{ fontSize: "0.775rem", color: "#64748b", fontFamily: "monospace", fontWeight: 600 }}>
                    {new Date(event.createdAt).toLocaleTimeString()}
                  </span>
                </div>

                <pre
                  style={{
                    fontSize: "0.825rem",
                    color: "#334155",
                    background: "#ffffff",
                    border: "1px solid #e2e8f0",
                    padding: "0.6rem 0.75rem",
                    borderRadius: "4px",
                    marginTop: "0.5rem",
                    overflowX: "auto",
                    fontFamily: "monospace",
                    lineHeight: 1.4,
                  }}
                >
                  {JSON.stringify(event.payload, null, 2)}
                </pre>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
