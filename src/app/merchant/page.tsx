"use client";

import { useState, useEffect } from "react";
import { GrowthDashboard } from "@/components/merchant/GrowthDashboard";
import { DecisionReceiptReplay } from "@/components/merchant/DecisionReceiptReplay";
import type { GrowthMetricsSummary } from "@/server/growth-engine";
import type { AuditEvent } from "@/server/commerce-repository";

export default function MerchantPage() {
  const [metrics, setMetrics] = useState<GrowthMetricsSummary | null>(null);
  const [events, setEvents] = useState<AuditEvent[]>([]);

  const fetchMetrics = async () => {
    try {
      const res = await fetch("/api/v1/growth/metrics");
      if (res.ok) {
        setMetrics(await res.json());
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  return (
    <main style={{ maxWidth: "1100px", margin: "0 auto", padding: "2rem 1rem" }}>
      <GrowthDashboard metrics={metrics} onRefresh={fetchMetrics} />
      <DecisionReceiptReplay events={events} onTriggerDuplicate={() => {}} />
    </main>
  );
}
