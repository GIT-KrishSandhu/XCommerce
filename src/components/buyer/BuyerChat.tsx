"use client";

import { useState, type FormEvent } from "react";

interface BuyerChatProps {
  onSearch: (request: string) => void;
  isLoading: boolean;
}

const PRESET_PROMPTS = [
  "Find a sustainable birthday gift under ₹2,500, deliverable tomorrow, with a gift message.",
  "Looking for artisan tea gift hamper under ₹2,300 with plastic-free packaging.",
  "Need a hand-poured soy candle set under ₹2,000 for next-day delivery.",
];

export function BuyerChat({ onSearch, isLoading }: BuyerChatProps) {
  const [prompt, setPrompt] = useState("");

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isLoading) return;
    onSearch(prompt.trim());
  };

  return (
    <div className="glass-card" style={{ marginBottom: "1.5rem" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1.25rem" }}>
        <div
          style={{
            width: "40px",
            height: "40px",
            borderRadius: "50%",
            background: "#2563eb",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: "bold",
            color: "#ffffff",
            fontSize: "1rem",
            boxShadow: "0 2px 6px rgba(37, 99, 235, 0.25)",
          }}
        >
          AI
        </div>
        <div>
          <h3 style={{ fontSize: "1.15rem", fontWeight: 700, color: "#0f172a" }}>Buyer Agent Assistant</h3>
          <p style={{ fontSize: "0.875rem", color: "#475569" }}>
            Express your purchase intent to search policy-verified merchant offers
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} style={{ display: "flex", gap: "0.75rem", marginBottom: "1.25rem" }}>
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="e.g. Find a sustainable gift under ₹2,500 deliverable tomorrow..."
          disabled={isLoading}
          style={{
            flex: 1,
            padding: "0.85rem 1.15rem",
            background: "#ffffff",
            border: "1px solid #cbd5e1",
            borderRadius: "var(--radius-sm)",
            color: "#0f172a",
            fontSize: "0.95rem",
            outline: "none",
            boxShadow: "inset 0 1px 2px rgba(0,0,0,0.03)",
          }}
        />
        <button type="submit" className="btn btn-primary" style={{ padding: "0.85rem 1.5rem", fontSize: "0.95rem" }} disabled={isLoading || !prompt.trim()}>
          {isLoading ? "Searching..." : "Search Offers"}
        </button>
      </form>

      <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
        <span style={{ fontSize: "0.75rem", color: "#64748b", textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 600 }}>
          Example Demo Queries:
        </span>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
          {PRESET_PROMPTS.map((preset, idx) => (
            <button
              key={idx}
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setPrompt(preset);
                onSearch(preset);
              }}
              style={{ fontSize: "0.825rem", padding: "0.4rem 0.85rem", textAlign: "left" }}
            >
              "{preset}"
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
