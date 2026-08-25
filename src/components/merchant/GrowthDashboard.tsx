"use client";

import type { GrowthMetricsSummary } from "@/server/growth-engine";

interface GrowthDashboardProps {
  metrics: GrowthMetricsSummary | null;
  onRefresh: () => void;
}

export function GrowthDashboard({ metrics, onRefresh }: GrowthDashboardProps) {
  if (!metrics) return <div>Loading growth metrics...</div>;

  const { treatmentGroup, controlGroup, observedUplift } = metrics;

  return (
    <div style={{ marginBottom: "2rem" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.25rem" }}>
        <div>
          <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0f172a" }}>Merchant Growth Dashboard</h2>
          <p style={{ fontSize: "0.875rem", color: "#475569" }}>
            Measured revenue uplift: Agent recommendations vs. control baseline
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={onRefresh} style={{ fontSize: "0.85rem" }}>
          Refresh Metrics
        </button>
      </div>

      {/* Uplift Summary Banner */}
      <div
        className="glass-card"
        style={{
          marginBottom: "1.5rem",
          background: "#f8fafc",
          borderColor: "#e2e8f0",
        }}
      >
        <h3 style={{ fontSize: "1.05rem", fontWeight: 700, color: "#16a34a", marginBottom: "0.75rem" }}>
          Validated Agent Growth Uplift
        </h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem" }}>
          <div>
            <span style={{ fontSize: "0.825rem", color: "#475569", fontWeight: 500 }}>Conversion Uplift</span>
            <div style={{ fontSize: "1.65rem", fontWeight: 800, color: "#16a34a" }}>
              +{observedUplift.conversionUpliftPercent}%
            </div>
          </div>
          <div>
            <span style={{ fontSize: "0.825rem", color: "#475569", fontWeight: 500 }}>Average Order Value (AOV) Uplift</span>
            <div style={{ fontSize: "1.65rem", fontWeight: 800, color: "#16a34a" }}>
              +{observedUplift.aovUpliftPercent}%
            </div>
          </div>
          <div>
            <span style={{ fontSize: "0.825rem", color: "#475569", fontWeight: 500 }}>Total Revenue Uplift</span>
            <div style={{ fontSize: "1.65rem", fontWeight: 800, color: "#16a34a" }}>
              +{observedUplift.revenueUpliftPercent}%
            </div>
          </div>
        </div>
      </div>

      {/* Group Comparison Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "1rem" }}>
        {/* Treatment Group Card */}
        <div className="glass-card" style={{ borderColor: "#e2e8f0", background: "#ffffff" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
            <h4 style={{ fontWeight: 700, color: "#0f172a" }}>Treatment Group (Agent Desk)</h4>
            <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "#2563eb", letterSpacing: "0.05em", textTransform: "uppercase" }}>ACTIVE</span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem", fontSize: "0.9rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#475569" }}>Total Sessions:</span>
              <span style={{ fontWeight: 700, color: "#0f172a" }}>{treatmentGroup.totalSessions}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#475569" }}>Conversions:</span>
              <span style={{ fontWeight: 700, color: "#0f172a" }}>{treatmentGroup.conversions}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#475569" }}>Checkout Conversion Rate:</span>
              <span style={{ fontWeight: 700, color: "#16a34a" }}>
                {treatmentGroup.checkoutConversionRate}%
              </span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#475569" }}>Average Order Value:</span>
              <span style={{ fontWeight: 700, color: "#0f172a" }}>₹{(treatmentGroup.averageOrderValue / 100).toLocaleString("en-IN")}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#475569" }}>Total Gross Revenue:</span>
              <span style={{ fontWeight: 800, color: "#2563eb" }}>
                ₹{(treatmentGroup.totalRevenue / 100).toLocaleString("en-IN")}
              </span>
            </div>
          </div>
        </div>

        {/* Control Group Card */}
        <div className="glass-card" style={{ background: "#ffffff" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
            <h4 style={{ fontWeight: 700, color: "#64748b" }}>Control Baseline (No Agent)</h4>
            <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "#64748b", letterSpacing: "0.05em", textTransform: "uppercase" }}>CONTROL</span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem", fontSize: "0.9rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#475569" }}>Total Sessions:</span>
              <span style={{ fontWeight: 700, color: "#0f172a" }}>{controlGroup.totalSessions}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#475569" }}>Conversions:</span>
              <span style={{ fontWeight: 700, color: "#0f172a" }}>{controlGroup.conversions}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#475569" }}>Checkout Conversion Rate:</span>
              <span style={{ fontWeight: 700, color: "#0f172a" }}>{controlGroup.checkoutConversionRate}%</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#475569" }}>Average Order Value:</span>
              <span style={{ fontWeight: 700, color: "#0f172a" }}>₹{(controlGroup.averageOrderValue / 100).toLocaleString("en-IN")}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#475569" }}>Total Gross Revenue:</span>
              <span style={{ fontWeight: 800, color: "#0f172a" }}>₹{(controlGroup.totalRevenue / 100).toLocaleString("en-IN")}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
