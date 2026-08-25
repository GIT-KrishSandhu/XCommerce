export interface LLMConfig {
  apiKey?: string;
  model: string;
  baseUrl: string;
  headers: Record<string, string>;
}

export function getLLMConfig(): LLMConfig {
  const apiKey = process.env.OPENROUTER_API_KEY;
  const model = process.env.OPENROUTER_MODEL || "google/gemini-2.0-flash-lite-preview-02-05:free";
  const baseUrl = process.env.OPENROUTER_BASE_URL || "https://openrouter.ai/api/v1";

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  return {
    apiKey,
    model,
    baseUrl,
    headers: {
      "HTTP-Referer": appUrl,
      "X-Title": "X-Commerce Agent",
      "Content-Type": "application/json",
      ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
    },
  };
}
