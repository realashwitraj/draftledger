import { providerHttpError } from "./generator";

export interface ProviderModelOption {
  id: string;
  displayName: string;
}

export const DEFAULT_OPENAI_MODEL = "gpt-4o";
export const DEFAULT_ANTHROPIC_MODEL = "claude-opus-5-5";

export const CURATED_OPENAI_MODELS: ProviderModelOption[] = [
  { id: "gpt-4o", displayName: "GPT-4o (Flagship Omni)" },
  { id: "gpt-4.1", displayName: "GPT-4.1 (Coding & Writing)" },
  { id: "gpt-4.1-mini", displayName: "GPT-4.1 Mini (Fast & Low Cost)" },
  { id: "gpt-4o-mini", displayName: "GPT-4o Mini (Lightweight)" },
  { id: "o3", displayName: "o3 (Deep Reasoning)" },
  { id: "o4-mini", displayName: "o4-mini (Fast Reasoning)" },
];

export const CURATED_ANTHROPIC_MODELS: ProviderModelOption[] = [
  { id: "claude-opus-5-5", displayName: "Claude Opus 5.5 (Default Flagship)" },
  { id: "claude-sonnet-4-5", displayName: "Claude Sonnet 4.5 (Fast & Sharp)" },
  { id: "claude-opus-4-1", displayName: "Claude Opus 4.1 (Deep Synthesis)" },
  { id: "claude-3-7-sonnet-latest", displayName: "Claude 3.7 Sonnet (Latest)" },
  { id: "claude-3-5-haiku-latest", displayName: "Claude 3.5 Haiku (Fast)" },
];

/** Fetches live OpenAI chat/reasoning models when an API key is available. */
export async function fetchLiveOpenAiModels(apiKey: string): Promise<{
  models: ProviderModelOption[];
  fromApi: boolean;
  warning?: string;
}> {
  const key = apiKey.trim();
  if (!key) {
    return { models: CURATED_OPENAI_MODELS, fromApi: false };
  }
  try {
    const res = await fetch("https://api.openai.com/v1/models", {
      headers: { Authorization: `Bearer ${key}` },
      cache: "no-store",
    });
    if (!res.ok) {
      return {
        models: CURATED_OPENAI_MODELS,
        fromApi: false,
        warning: `OpenAI returned HTTP ${res.status}; showing curated models.`,
      };
    }
    const json = (await res.json()) as { data?: Array<{ id?: string }> };
    const chatIds = (json.data || [])
      .map((m) => m.id || "")
      .filter(
        (id) =>
          Boolean(id) &&
          /^(gpt-|o1|o3|o4|chatgpt-)/.test(id) &&
          !/(audio|realtime|transcribe|tts|image|search|instruct)/.test(id)
      )
      .sort((a, b) => b.localeCompare(a));

    if (chatIds.length === 0) {
      return { models: CURATED_OPENAI_MODELS, fromApi: false };
    }

    const curatedMap = new Map(
      CURATED_OPENAI_MODELS.map((m) => [m.id, m.displayName])
    );
    const liveOptions: ProviderModelOption[] = chatIds.slice(0, 60).map((id) => ({
      id,
      displayName: curatedMap.get(id) || id,
    }));
    return { models: liveOptions, fromApi: true };
  } catch (err) {
    return {
      models: CURATED_OPENAI_MODELS,
      fromApi: false,
      warning:
        err instanceof Error
          ? err.message
          : "Could not reach OpenAI models endpoint.",
    };
  }
}

/** Fetches live Anthropic Claude models when an API key is available. */
export async function fetchLiveAnthropicModels(apiKey: string): Promise<{
  models: ProviderModelOption[];
  fromApi: boolean;
  warning?: string;
}> {
  const key = apiKey.trim();
  if (!key) {
    return { models: CURATED_ANTHROPIC_MODELS, fromApi: false };
  }
  try {
    const res = await fetch("https://api.anthropic.com/v1/models", {
      headers: {
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
      },
      cache: "no-store",
    });
    if (!res.ok) {
      return {
        models: CURATED_ANTHROPIC_MODELS,
        fromApi: false,
        warning: `Anthropic returned HTTP ${res.status}; showing curated models.`,
      };
    }
    const json = (await res.json()) as {
      data?: Array<{ id?: string; display_name?: string }>;
    };
    const models: ProviderModelOption[] = (json.data || [])
      .filter((m) => Boolean(m.id))
      .map((m) => ({
        id: m.id!,
        displayName: m.display_name || m.id!,
      }));

    if (models.length === 0) {
      return { models: CURATED_ANTHROPIC_MODELS, fromApi: false };
    }
    return { models, fromApi: true };
  } catch (err) {
    return {
      models: CURATED_ANTHROPIC_MODELS,
      fromApi: false,
      warning:
        err instanceof Error
          ? err.message
          : "Could not reach Anthropic models endpoint.",
    };
  }
}

/** Verifies an OpenAI API key and model with a minimal completion request. */
export async function verifyOpenAiKey(apiKey: string, model: string) {
  const started = Date.now();
  const payload = {
    model,
    messages: [{ role: "user", content: "Reply with the exact word: READY" }],
  };

  let res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ ...payload, max_tokens: 24 }),
  });

  if (!res.ok && res.status === 400) {
    const errPreview = await res.text().catch(() => "");
    if (errPreview.includes("max_completion_tokens")) {
      res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ...payload, max_completion_tokens: 24 }),
      });
    } else {
      throw providerHttpError("OpenAI", res.status, errPreview);
    }
  }

  const textBody = await res.text();
  if (!res.ok) {
    throw providerHttpError("OpenAI", res.status, textBody);
  }

  const data = JSON.parse(textBody) as {
    model?: string;
    choices?: Array<{ message?: { content?: string } }>;
  };
  return {
    model: data.model || model,
    latencyMs: Date.now() - started,
    reply: (data.choices?.[0]?.message?.content || "READY").trim(),
  };
}

/** Verifies an Anthropic Claude API key and model with a minimal Messages request. */
export async function verifyAnthropicKey(apiKey: string, model: string) {
  const started = Date.now();
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      max_tokens: 32,
      messages: [{ role: "user", content: "Reply with the exact word: READY" }],
    }),
  });

  const textBody = await res.text();
  if (!res.ok) {
    throw providerHttpError("Anthropic", res.status, textBody);
  }

  const data = JSON.parse(textBody) as {
    model?: string;
    content?: Array<{ type: string; text?: string }>;
  };
  const reply = (data.content || [])
    .filter((b) => b.type === "text")
    .map((b) => b.text || "")
    .join("")
    .trim();

  return {
    model: data.model || model,
    latencyMs: Date.now() - started,
    reply: reply || "READY",
  };
}
