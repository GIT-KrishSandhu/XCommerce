"use client";

import { useState, useEffect } from "react";
import { BuyerChat } from "@/components/buyer/BuyerChat";
import { OfferFrontierView } from "@/components/buyer/OfferFrontierView";
import { CheckoutCard } from "@/components/buyer/CheckoutCard";
import { GrowthDashboard } from "@/components/merchant/GrowthDashboard";
import { DecisionReceiptReplay } from "@/components/merchant/DecisionReceiptReplay";
import type { DealContract } from "@/domain/schemas";
import type { OfferAlternative, PlaybookType } from "@/server/sales-playbooks";
import type { GrowthMetricsSummary } from "@/server/growth-engine";
import type { AuditEvent } from "@/server/commerce-repository";

export default function Home() {
  const [activeTab, setActiveTab] = useState<"buyer" | "merchant">("buyer");
  const [isSearching, setIsSearching] = useState(false);
  const [isCreatingQuote, setIsCreatingQuote] = useState(false);

  const [intentId, setIntentId] = useState<string | null>(null);
  const [recommendation, setRecommendation] = useState<{
    playbook: PlaybookType;
    rationale: string;
    offers: OfferAlternative[];
  } | null>(null);

  const [activeDeal, setActiveDeal] = useState<DealContract | null>(null);
  const [growthMetrics, setGrowthMetrics] = useState<GrowthMetricsSummary | null>(null);
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>([]);

  const fetchGrowthMetrics = async () => {
    try {
      const res = await fetch("/api/v1/growth/metrics");
      if (res.ok) {
        const data = await res.json();
        setGrowthMetrics(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchReceiptEvents = async (dealId: string) => {
    try {
      const res = await fetch(`/api/v1/deals/${dealId}/receipt`);
      if (res.ok) {
        const data = await res.json();
        setAuditEvents(data.events || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchGrowthMetrics();
  }, []);

  const handleSearchIntent = async (rawRequest: string) => {
    setIsSearching(true);
    setRecommendation(null);
    setActiveDeal(null);
    setAuditEvents([]);

    try {
      const res = await fetch("/api/v1/deals/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawRequest, isFirstTimeBuyer: true }),
      });

      const data = await res.json();
      if (res.ok) {
        setIntentId(data.intent.id);
        setRecommendation({
          playbook: data.recommendation.selectedPlaybook,
          rationale: data.recommendation.rationale,
          offers: data.recommendation.offerFrontier,
        });
      } else {
        alert(data.error || "Failed to search offers");
      }
    } catch (e) {
      console.error(e);
      alert("Search request failed");
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectOffer = async (offer: OfferAlternative) => {
    if (!intentId) return;
    setIsCreatingQuote(true);

    try {
      const res = await fetch("/api/v1/deals/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          buyerIntentId: intentId,
          items: offer.items.map((i) => ({ sku: i.sku, quantity: i.quantity })),
          discountPercent: offer.discountPercent,
          isFirstTimeBuyer: true,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setActiveDeal(data.deal);
        await fetchReceiptEvents(data.deal.id);
        await fetchGrowthMetrics();
      } else {
        alert(`Quote creation failed: ${data.error}`);
      }
    } catch (e) {
      console.error(e);
      alert("Quote creation failed");
    } finally {
      setIsCreatingQuote(false);
    }
  };

  const handlePaymentSuccess = async () => {
    if (activeDeal) {
      setActiveDeal((prev) => (prev ? { ...prev, status: "PAID" } : null));
      await fetchReceiptEvents(activeDeal.id);
      await fetchGrowthMetrics();
    }
  };

  const handleSimulateDuplicateWebhook = async (dealId: string) => {
    try {
      const res = await fetch("/api/v1/dev/simulate-webhook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dealId, event: "payment.captured" }),
      });
      const data = await res.json();
      if (res.ok) {
        await fetchReceiptEvents(dealId);
        await fetchGrowthMetrics();
        alert(`Duplicate Webhook Invocated\nResult: ${data.status} (Idempotency Handled Gracefully)`);
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <main style={{ maxWidth: "1100px", margin: "0 auto", padding: "2.5rem 1rem" }}>
      {/* Header Bar with Razorpay Emblem + Wordmark and Perfectly Spaced Fancy X COMMERCE */}
      <header
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: "2rem",
          paddingBottom: "1.25rem",
          borderBottom: "1px solid var(--border-color)",
          flexWrap: "wrap",
          gap: "1rem",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.85rem", marginBottom: "0.4rem" }}>
            {/* Razorpay Emblem + Wordmark */}
            <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
              <svg width="26" height="26" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M22.0862 3.19995L10.3702 17.652H16.2902L9.42621 28.8L22.0862 3.19995Z" fill="#0284C7"/>
                <path d="M12.9862 3.19995L3.62622 14.7467H9.54622L4.62622 22.8L12.9862 3.19995Z" fill="#0C2340"/>
              </svg>
              <span style={{ fontSize: "1.25rem", fontWeight: 800, color: "#0c2340", letterSpacing: "-0.03em" }}>
                Razorpay
              </span>
            </div>

            {/* Vertical Divider */}
            <div style={{ height: "20px", width: "1px", background: "#cbd5e1" }} />

            {/* X COMMERCE Title */}
            <h1 style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
              <span className="fancy-x">X</span>
              <span style={{ fontSize: "1.35rem", fontWeight: 800, color: "#2563eb", letterSpacing: "0.01em" }}>
                COMMERCE
              </span>
            </h1>
          </div>

          <p style={{ fontSize: "0.875rem", color: "#475569" }}>
            Agentic Sales Desk and Executable Policy-Protected Deal Contracts
          </p>
        </div>

        {/* Tab Navigation */}
        <div style={{ display: "flex", gap: "0.5rem", background: "#f1f5f9", padding: "0.3rem", borderRadius: "var(--radius-sm)", border: "1px solid #e2e8f0" }}>
          <button
            type="button"
            className={`btn ${activeTab === "buyer" ? "btn-primary" : "btn-secondary"}`}
            onClick={() => setActiveTab("buyer")}
            style={{ fontSize: "0.875rem", fontWeight: 700 }}
          >
            Buyer Agent Assistant
          </button>
          <button
            type="button"
            className={`btn ${activeTab === "merchant" ? "btn-primary" : "btn-secondary"}`}
            onClick={() => setActiveTab("merchant")}
            style={{ fontSize: "0.875rem", fontWeight: 700 }}
          >
            Merchant Growth and Replay
          </button>
        </div>
      </header>

      {/* Tab Content */}
      {activeTab === "buyer" ? (
        <div>
          <BuyerChat onSearch={handleSearchIntent} isLoading={isSearching} />

          {recommendation && (
            <OfferFrontierView
              playbook={recommendation.playbook}
              rationale={recommendation.rationale}
              offers={recommendation.offers}
              onSelectOffer={handleSelectOffer}
              isSelecting={isCreatingQuote}
            />
          )}

          {activeDeal && (
            <CheckoutCard
              deal={activeDeal}
              onPaymentSuccess={handlePaymentSuccess}
              onSimulateDuplicateWebhook={handleSimulateDuplicateWebhook}
            />
          )}

          {activeDeal && auditEvents.length > 0 && (
            <div style={{ marginTop: "2rem" }}>
              <DecisionReceiptReplay
                dealId={activeDeal.id}
                events={auditEvents}
                onTriggerDuplicate={handleSimulateDuplicateWebhook}
              />
            </div>
          )}
        </div>
      ) : (
        <div>
          <GrowthDashboard metrics={growthMetrics} onRefresh={fetchGrowthMetrics} />
          <DecisionReceiptReplay
            dealId={activeDeal?.id}
            events={auditEvents}
            onTriggerDuplicate={handleSimulateDuplicateWebhook}
          />
        </div>
      )}
    </main>
  );
}
