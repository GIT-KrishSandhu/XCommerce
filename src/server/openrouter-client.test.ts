import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { callOpenRouterJSON } from "./openrouter-client";

describe("callOpenRouterJSON", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  it("returns fallback when OPENROUTER_API_KEY is not set", async () => {
    delete process.env.OPENROUTER_API_KEY;
    const fallback = { recommendation: "default_item" };

    const result = await callOpenRouterJSON("System prompt", "User prompt", fallback);
    expect(result.isFallback).toBe(true);
    expect(result.data).toEqual(fallback);
  });

  it("parses valid JSON response from OpenRouter API when key is set", async () => {
    process.env.OPENROUTER_API_KEY = "test_key";
    const mockResponse = {
      choices: [
        {
          message: {
            content: JSON.stringify({ category: "gifts", recommendedSku: "GIFT-102" }),
          },
        },
      ],
    };

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockResponse,
    });

    const fallback = { category: "unknown", recommendedSku: "" };
    const result = await callOpenRouterJSON("System prompt", "User prompt", fallback);

    expect(result.isFallback).toBe(false);
    expect(result.data).toEqual({ category: "gifts", recommendedSku: "GIFT-102" });
  });

  it("falls back gracefully when OpenRouter returns non-200 HTTP status", async () => {
    process.env.OPENROUTER_API_KEY = "test_key";

    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      statusText: "Unauthorized",
    });

    const fallback = { category: "gifts", recommendedSku: "GIFT-102" };
    const result = await callOpenRouterJSON("System prompt", "User prompt", fallback);

    expect(result.isFallback).toBe(true);
    expect(result.data).toEqual(fallback);
  });
});
