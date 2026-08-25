"use client";

import type { OfferAlternative, PlaybookType } from "@/server/sales-playbooks";

interface OfferFrontierViewProps {
  playbook: PlaybookType;
  rationale: string;
  offers: OfferAlternative[];
  onSelectOffer: (offer: OfferAlternative) => void;
  isSelecting: boolean;
}

export function OfferFrontierView({
  playbook,
  rationale,
  offers,
  onSelectOffer,
  isSelecting,
}: OfferFrontierViewProps) {
  if (!offers || offers.length === 0) {
    return (
      <div className="glass-card" style={{ marginBottom: "1.5rem", background: "#f8fafc", borderColor: "#e2e8f0" }}>
        <h4 style={{ color: "#0f172a", fontSize: "1rem", fontWeight: 700, marginBottom: "0.35rem" }}>
          No Matching Inventory Found for Requested Vertical
        </h4>
        <p style={{ color: "#475569", fontSize: "0.875rem" }}>
          This merchant specializes in curated sustainable gifts (candles, artisan tea sets, planter kits). Please try a query related to sustainable gifts, tea sets, or soy candles under your budget.
        </p>
      </div>
    );
  }

  return (
    <div style={{ marginBottom: "2rem" }}>
      <div
        className="glass-card"
        style={{
          marginBottom: "1rem",
          borderColor: "#e2e8f0",
          background: "#f8fafc",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "0.5rem" }}>
          <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "#2563eb", letterSpacing: "0.05em", textTransform: "uppercase" }}>
            Playbook: {playbook}
          </span>
          <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "#475569", letterSpacing: "0.05em", textTransform: "uppercase" }}>
            Offer Frontier (Policy Validated)
          </span>
        </div>
        <p style={{ fontSize: "0.9rem", color: "#334155", fontStyle: "italic" }}>
          "{rationale}"
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1rem" }}>
        {offers.map((offer) => {
          const isPassed = offer.policyStatus === "PASS";
          return (
            <div
              key={offer.offerId}
              className="glass-card"
              style={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                borderColor: "#e2e8f0",
                background: "#ffffff",
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.75rem" }}>
                  <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "#2563eb", letterSpacing: "0.05em", textTransform: "uppercase" }}>
                    {offer.label}
                  </span>
                  <span style={{ fontSize: "0.75rem", fontWeight: 700, color: isPassed ? "#16a34a" : "#dc2626", letterSpacing: "0.05em", textTransform: "uppercase" }}>
                    {offer.policyStatus}
                  </span>
                </div>

                {offer.items.map((item, i) => (
                  <div key={i} style={{ marginBottom: "0.5rem" }}>
                    <h4 style={{ fontSize: "1.05rem", fontWeight: 700, color: "#0f172a" }}>{item.title}</h4>
                    <span style={{ fontSize: "0.8rem", color: "#64748b" }}>SKU: {item.sku}</span>
                  </div>
                ))}

                <p style={{ fontSize: "0.875rem", color: "#334155", margin: "0.75rem 0", lineHeight: 1.5 }}>
                  {offer.explanation}
                </p>

                <p
                  style={{
                    fontSize: "0.8rem",
                    color: isPassed ? "#15803d" : "#dc2626",
                    marginBottom: "1.25rem",
                    fontWeight: 500,
                    lineHeight: 1.4,
                  }}
                >
                  {offer.policyExplanation}
                </p>
              </div>

              <div>
                <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: "1rem" }}>
                  <div>
                    <span style={{ fontSize: "1.4rem", fontWeight: 800, color: "#0f172a" }}>
                      ₹{(offer.totalAmount / 100).toLocaleString("en-IN")}
                    </span>
                    {offer.discountPercent > 0 && (
                      <span style={{ fontSize: "0.85rem", color: "#16a34a", fontWeight: 600, marginLeft: "0.5rem" }}>
                        ({offer.discountPercent}% off)
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ width: "100%", padding: "0.75rem" }}
                  disabled={!isPassed || isSelecting}
                  onClick={() => onSelectOffer(offer)}
                >
                  {isSelecting ? "Locking Contract..." : "Select and Lock Deal Contract"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
