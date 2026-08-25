import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { getLLMConfig } from "./llm-config";

describe("getLLMConfig", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("returns default openrouter config when environment variables are not set", () => {
    delete process.env.OPENROUTER_API_KEY;
    delete process.env.OPENROUTER_MODEL;
    delete process.env.OPENROUTER_BASE_URL;

    const config = getLLMConfig();
    expect(config.model).toBe("google/gemini-2.0-flash-lite-preview-02-05:free");
    expect(config.baseUrl).toBe("https://openrouter.ai/api/v1");
    expect(config.headers["X-Title"]).toBe("X-Commerce Agent");
    expect(config.headers.Authorization).toBeUndefined();
  });

  it("includes Authorization header when OPENROUTER_API_KEY is set", () => {
    process.env.OPENROUTER_API_KEY = "test_key_123";
    process.env.OPENROUTER_MODEL = "meta-llama/llama-3.3-70b-instruct:free";

    const config = getLLMConfig();
    expect(config.apiKey).toBe("test_key_123");
    expect(config.model).toBe("meta-llama/llama-3.3-70b-instruct:free");
    expect(config.headers.Authorization).toBe("Bearer test_key_123");
  });
});
