import { getLLMConfig } from "./llm-config";

export interface OpenRouterMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface OpenRouterResponse {
  data: unknown;
  isFallback: boolean;
  modelUsed: string;
}

export async function callOpenRouterJSON<T>(
  systemPrompt: string,
  userPrompt: string,
  fallback: T
): Promise<{ data: T; isFallback: boolean; modelUsed: string }> {
  const config = getLLMConfig();

  if (!config.apiKey) {
    return { data: fallback, isFallback: true, modelUsed: "fallback-deterministic" };
  }

  try {
    const url = `${config.baseUrl}/chat/completions`;
    const body = {
      model: config.model,
      messages: [
        { role: "system", content: `${systemPrompt}\nReturn output strictly as valid JSON.` },
        { role: "user", content: userPrompt },
      ],
      response_format: { type: "json_object" },
      temperature: 0.2,
    };

    const response = await fetch(url, {
      method: "POST",
      headers: config.headers,
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      console.warn(`OpenRouter API call failed with status ${response.status}: ${response.statusText}`);
      return { data: fallback, isFallback: true, modelUsed: "fallback-deterministic" };
    }

    const responseData = await response.json();
    const content = responseData.choices?.[0]?.message?.content;

    if (!content) {
      return { data: fallback, isFallback: true, modelUsed: config.model };
    }

    const parsed = JSON.parse(content) as T;
    return { data: parsed, isFallback: false, modelUsed: config.model };
  } catch (error) {
    console.warn("OpenRouter JSON call error:", error);
    return { data: fallback, isFallback: true, modelUsed: "fallback-deterministic" };
  }
}
