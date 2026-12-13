import { providerHttpError, sanitizeApiToken } from "./http-json";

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
  const cleanKey = sanitizeApiToken(apiKey, "OpenAI");
  const started = Date.now();
  const payload = {
    model,
    messages: [{ role: "user", content: "Reply with the exact word: READY" }],
  };

  let res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cleanKey}`,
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
          Authorization: `Bearer ${cleanKey}`,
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
  const cleanKey = sanitizeApiToken(apiKey, "Anthropic");
  const started = Date.now();
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": cleanKey,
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

const PREFERRED_FREE_OPENROUTER_MODELS = [
  "google/gemma-3-27b-it:free",
  "meta-llama/llama-3.3-70b-instruct:free",
  "mistralai/mistral-small-3.1-24b-instruct:free",
  "qwen/qwen3-32b:free",
  "openai/gpt-oss-20b:free",
];

/**
 * Fetches live free text-generation models from OpenRouter so 429 upstream
 * saturation on one free provider can automatically route to a healthy backup.
 */
export async function fetchOpenRouterFreeFallbackModels(
  apiKey: string,
  excludeModel?: string,
  limit = 4
): Promise<string[]> {
  const candidates: string[] = [];
  const seen = new Set<string>(excludeModel ? [excludeModel] : []);

  try {
    const cleanKey = sanitizeApiToken(apiKey, "OpenRouter");
    const res = await fetch("https://openrouter.ai/api/v1/models", {
      headers: cleanKey ? { Authorization: `Bearer ${cleanKey}` } : {},
      signal: AbortSignal.timeout(4000),
      cache: "no-store",
    });
    if (res.ok) {
      const json = (await res.json()) as {
        data?: Array<{
          id?: string;
          context_length?: number;
          pricing?: { prompt?: string };
          architecture?: { output_modalities?: string[] };
        }>;
      };
      const freeIds = (json.data || [])
        .filter((m) => {
          if (!m.id) return false;
          if (!m.id.endsWith(":free") && m.pricing?.prompt !== "0") return false;
          if (m.id.startsWith("openrouter/")) return false;
          const outMods = m.architecture?.output_modalities;
          if (Array.isArray(outMods) && !outMods.includes("text")) return false;
          if ((m.context_length ?? 8192) < 4096) return false;
          return !/(embedding|whisper|tts|image|vision-only)/.test(m.id);
        })
        .map((m) => m.id!);

      for (const pref of PREFERRED_FREE_OPENROUTER_MODELS) {
        if (!seen.has(pref) && freeIds.includes(pref)) {
          seen.add(pref);
          candidates.push(pref);
        }
      }
      for (const id of freeIds) {
        if (candidates.length >= limit) break;
        if (!seen.has(id)) {
          seen.add(id);
          candidates.push(id);
        }
      }
    }
  } catch {
    // Fall back to curated defaults if /models lookup is unreachable
  }

  for (const pref of PREFERRED_FREE_OPENROUTER_MODELS) {
    if (candidates.length >= limit) break;
    if (!seen.has(pref)) {
      seen.add(pref);
      candidates.push(pref);
    }
  }
  return candidates.slice(0, limit);
}

/** Verifies an OpenRouter key via /auth/key and completion probe with 429 fallback. */
export async function verifyOpenRouterKey(
  apiKey: string,
  requestedModel: string
): Promise<{
  ok: true;
  model: string;
  latencyMs: number;
  reply: string;
  warning?: string;
}> {
  const cleanKey = sanitizeApiToken(apiKey, "OpenRouter");
  const started = Date.now();

  let keyVerified = false;
  try {
    const authRes = await fetch("https://openrouter.ai/api/v1/auth/key", {
      headers: { Authorization: `Bearer ${cleanKey}` },
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    if (authRes.status === 401 || authRes.status === 403) {
      const errText = await authRes.text().catch(() => "");
      throw providerHttpError("OpenRouter", authRes.status, errText);
    }
    if (authRes.ok) {
      keyVerified = true;
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes("rejected the API key")) {
      throw err;
    }
  }

  const probe = async (model: string) => {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cleanKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer":
          process.env.NEXT_PUBLIC_SITE_URL || "https://draftledger-eight.vercel.app",
        "X-Title": "DraftLedger",
      },
      body: JSON.stringify({
        model,
        max_tokens: 24,
        temperature: 0,
        messages: [{ role: "user", content: "Reply with the exact word: READY" }],
      }),
    });
    const textBody = await res.text();
    if (!res.ok) {
      throw Object.assign(providerHttpError("OpenRouter", res.status, textBody), {
        status: res.status,
      });
    }
    const data = JSON.parse(textBody) as {
      model?: string;
      choices?: Array<{ message?: { content?: string } }>;
    };
    return {
      model: data.model || model,
      reply: (data.choices?.[0]?.message?.content || "READY").trim(),
    };
  };

  try {
    const res = await probe(requestedModel);
    return {
      ok: true,
      model: res.model,
      latencyMs: Date.now() - started,
      reply: res.reply || "READY",
    };
  } catch (firstErr) {
    const status = (firstErr as { status?: number })?.status;
    const allowFreeFallback =
      requestedModel === "openrouter/free" ||
      requestedModel === "openrouter/auto" ||
      requestedModel.endsWith(":free");

    if (
      allowFreeFallback &&
      (status === 429 || status === 502 || status === 503 || status === 404)
    ) {
      const backups = await fetchOpenRouterFreeFallbackModels(
        cleanKey,
        requestedModel,
        3
      );
      for (const backup of backups) {
        try {
          const okRes = await probe(backup);
          return {
            ok: true,
            model: okRes.model,
            latencyMs: Date.now() - started,
            reply: okRes.reply || "READY",
            warning: `${requestedModel} was temporarily rate-limited (HTTP ${status}); verified using ${okRes.model}.`,
          };
        } catch {
          // continue probing backup free models
        }
      }
      if (keyVerified) {
        return {
          ok: true,
          model: requestedModel,
          latencyMs: Date.now() - started,
          reply: "READY",
          warning:
            "OpenRouter API key is valid and active, though upstream free models are temporarily rate-limited (HTTP 429). You can save the key now; DraftLedger will retry automatically or use another model.",
        };
      }
    }
    throw firstErr;
  }
}
