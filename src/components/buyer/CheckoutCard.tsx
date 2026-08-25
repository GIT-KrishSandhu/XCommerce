"use client";

import { useState, useEffect } from "react";
import type { DealContract } from "@/domain/schemas";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
    };
  }
}

interface CheckoutCardProps {
  deal: DealContract;
  onPaymentSuccess: (paymentId: string) => void;
  onSimulateDuplicateWebhook: (dealId: string) => void;
}

export function CheckoutCard({ deal, onPaymentSuccess, onSimulateDuplicateWebhook }: CheckoutCardProps) {
  const [timeLeft, setTimeLeft] = useState<string>("");
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [paymentStatus, setPaymentStatus] = useState<string>(deal.status);
  const [simulatingWebhook, setSimulatingWebhook] = useState<boolean>(false);

  useEffect(() => {
    setPaymentStatus(deal.status);
  }, [deal.status]);

  useEffect(() => {
    const expires = new Date(deal.expiresAt).getTime();
    const interval = setInterval(() => {
      const diff = expires - Date.now();
      if (diff <= 0) {
        setTimeLeft("EXPIRED");
        setPaymentStatus("EXPIRED");
        clearInterval(interval);
      } else {
        const mins = Math.floor(diff / 60000);
        const secs = Math.floor((diff % 60000) / 1000);
        setTimeLeft(`${mins}:${secs < 10 ? "0" : ""}${secs}`);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [deal.expiresAt]);

  const handleRazorpayPay = async () => {
    setIsProcessing(true);
    try {
      const response = await fetch(`/api/v1/deals/${deal.id}/checkout`, { method: "POST" });
      const data = await response.json();

      if (!response.ok) {
        alert(`Checkout error: ${data.error || "Failed to create checkout order"}`);
        setIsProcessing(false);
        return;
      }

      const { providerOrderId, totalAmount, currency, razorpayKeyId } = data;
      setPaymentStatus("ORDER_CREATED");

      if (typeof window !== "undefined" && window.Razorpay) {
        const rzp = new window.Razorpay({
          key: razorpayKeyId,
          amount: totalAmount,
          currency: currency,
          name: "X Commerce Merchant",
          description: `Deal Contract ${deal.id}`,
          order_id: providerOrderId,
          handler: async (res: { razorpay_payment_id: string }) => {
            onPaymentSuccess(res.razorpay_payment_id);
            setPaymentStatus("PAID");
            setIsProcessing(false);
          },
          theme: { color: "#2563eb" },
        });
        rzp.open();
      } else {
        const simRes = await fetch("/api/v1/dev/simulate-webhook", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            dealId: deal.id,
            orderId: providerOrderId,
            event: "payment.captured",
          }),
        });

        if (simRes.ok) {
          setPaymentStatus("PAID");
          onPaymentSuccess("pay_simulated_success");
        }
        setIsProcessing(false);
      }
    } catch (err) {
      console.error(err);
      alert("Payment checkout failed");
      setIsProcessing(false);
    }
  };

  const handleTriggerDuplicateWebhook = async () => {
    setSimulatingWebhook(true);
    await onSimulateDuplicateWebhook(deal.id);
    setSimulatingWebhook(false);
  };

  return (
    <div
      className="glass-card"
      style={{
        marginTop: "1.5rem",
        borderColor: "#2563eb",
        background: "#ffffff",
        boxShadow: "0 4px 12px rgba(37, 99, 235, 0.08)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1rem" }}>
        <div>
          <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "#2563eb", textTransform: "uppercase", letterSpacing: "0.05em" }}>
            Executable Deal Contract
          </span>
          <h3 style={{ fontSize: "1.2rem", fontWeight: 700, color: "#0f172a" }}>
            Contract ID: <span style={{ fontFamily: "monospace" }}>{deal.id.slice(0, 13)}...</span>
          </h3>
        </div>
        <div style={{ textAlign: "right" }}>
          <span style={{ fontSize: "0.85rem", fontWeight: 700, color: paymentStatus === "PAID" ? "#16a34a" : paymentStatus === "EXPIRED" ? "#dc2626" : "#d97706" }}>
            {paymentStatus}
          </span>
          <div style={{ fontSize: "0.8rem", color: "#64748b", marginTop: "0.25rem" }}>
            Expiry: <span style={{ fontFamily: "monospace", fontWeight: "bold", color: "#0f172a" }}>{timeLeft}</span>
          </div>
        </div>
      </div>

      <div
        style={{
          background: "#f8fafc",
          border: "1px solid #e2e8f0",
          padding: "1.15rem",
          borderRadius: "var(--radius-sm)",
          marginBottom: "1.25rem",
        }}
      >
        <div style={{ fontSize: "0.85rem", color: "#475569", fontWeight: 600, marginBottom: "0.5rem" }}>
          Locked Contract Terms:
        </div>
        {deal.items.map((item, idx) => (
          <div key={idx} style={{ display: "flex", justifyContent: "space-between", fontSize: "0.95rem", fontWeight: 600, color: "#0f172a" }}>
            <span>{item.quantity}x SKU: {item.sku}</span>
            <span>₹{(item.unitAmount / 100).toLocaleString("en-IN")}</span>
          </div>
        ))}

        <hr style={{ borderColor: "#cbd5e1", margin: "0.75rem 0" }} />

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "1.15rem", fontWeight: 800, color: "#0f172a" }}>
          <span>Total Locked Amount:</span>
          <span style={{ color: "#16a34a" }}>₹{(deal.totalAmount / 100).toLocaleString("en-IN")}</span>
        </div>

        <div style={{ display: "flex", gap: "1rem", fontSize: "0.825rem", color: "#475569", marginTop: "0.75rem" }}>
          <span>Fulfillment Date: <strong>{deal.fulfillmentDate}</strong></span>
          <span>Fulfillment Confidence: <strong style={{ color: "#16a34a" }}>{deal.fulfillmentConfidence}</strong></span>
        </div>
      </div>

      <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
        {paymentStatus !== "PAID" && paymentStatus !== "EXPIRED" ? (
          <button
            type="button"
            className="btn btn-success"
            style={{ flex: 1, padding: "0.9rem", fontSize: "1rem", fontWeight: 700 }}
            onClick={handleRazorpayPay}
            disabled={isProcessing}
          >
            {isProcessing ? "Opening Razorpay..." : `Pay ₹${(deal.totalAmount / 100).toLocaleString("en-IN")} with Razorpay (Test Mode)`}
          </button>
        ) : paymentStatus === "PAID" ? (
          <div style={{ width: "100%" }}>
            <div
              style={{
                color: "#15803d",
                padding: "0.5rem 0",
                fontWeight: 700,
                marginBottom: "1rem",
                fontSize: "0.95rem",
              }}
            >
              Payment Verified: Order Transitioned to PAID and Single Fulfillment Created
            </div>

            <button
              type="button"
              className="btn btn-secondary"
              style={{ width: "100%", fontSize: "0.875rem", padding: "0.75rem" }}
              onClick={handleTriggerDuplicateWebhook}
              disabled={simulatingWebhook}
            >
              {simulatingWebhook ? "Simulating Webhook..." : "Demo Graceful Failure: Send Duplicate Webhook (Test Idempotency)"}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
