import { GoogleGenAI } from "@google/genai";

export const DEFAULT_GEMINI_MODEL = "gemini-3.8-flash";

export interface GeminiModelOption {
  id: string;
  displayName: string;
}

export const CURATED_GEMINI_MODELS: GeminiModelOption[] = [
  {
    id: "gemini-3.8-flash",
    displayName: "Gemini 3.8 Flash (Latest recommended — fast & deep reasoning)",
  },
  {
    id: "gemini-2.5-flash",
    displayName: "Gemini 2.5 Flash (Balanced reasoning)",
  },
  {
    id: "gemini-2.5-flash-lite",
    displayName: "Gemini 2.5 Flash-Lite (Lightweight)",
  },
];

function createGeminiClient(
  apiKey: string,
  apiVersion: "v1beta" | "v1" = "v1beta"
): GoogleGenAI {
  return new GoogleGenAI({
    apiKey,
    httpOptions: { apiVersion },
  });
}

function isSupportedTextWriterModel(id: string): boolean {
  const lower = id.toLowerCase();
  if (!lower.startsWith("gemini-")) return false;
  const blockedSubstrings = [
    "embedding",
    "imagen",
    "veo",
    "-tts",
    "-image",
    "nano-banana",
    "transcribe",
    "customtools",
    "robotics",
    "computer-use",
  ];
  return !blockedSubstrings.some((b) => lower.includes(b));
}

export async function fetchLiveGeminiModels(apiKey: string): Promise<{
  models: GeminiModelOption[];
  liveFetched: boolean;
  warning?: string;
}> {
  if (!apiKey.trim()) {
    return { models: CURATED_GEMINI_MODELS, liveFetched: false };
  }

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey.trim())}&pageSize=100`
    );
    if (!res.ok) {
      return {
        models: CURATED_GEMINI_MODELS,
        liveFetched: false,
        warning: `Gemini models endpoint returned HTTP ${res.status}; showing curated models.`,
      };
    }

    const json = (await res.json()) as {
      models?: Array<{
        name: string;
        displayName?: string;
        supportedGenerationMethods?: string[];
      }>;
    };

    const liveModels = (json.models || [])
      .filter((m) =>
        (m.supportedGenerationMethods || []).includes("generateContent")
      )
      .map((m) => ({
        id: m.name.replace(/^models\//, ""),
        displayName: m.displayName || m.name.replace(/^models\//, ""),
      }))
      .filter((m) => isSupportedTextWriterModel(m.id));

    liveModels.sort((a, b) => {
      const score = (id: string) =>
        (id === "gemini-3.8-flash"
          ? 60
          : id.includes("3.8")
            ? 50
            : id.includes("3.") || id.startsWith("gemini-3-")
              ? 35
              : id === "gemini-2.5-flash"
                ? 30
                : id.includes("2.5")
                  ? 22
                  : 10) +
        (id.includes("pro") ? 4 : 0) -
        (id.includes("lite") ? 4 : 0) -
        (id.includes("preview") ? 2 : 0) -
        (id.includes("latest") ? 5 : 0);
      return score(b.id) - score(a.id);
    });

    return {
      models: liveModels.length ? liveModels : CURATED_GEMINI_MODELS,
      liveFetched: true,
    };
  } catch {
    return { models: CURATED_GEMINI_MODELS, liveFetched: false };
  }
}

export function classifyGeminiError(err: unknown): {
  kind: "auth" | "not_found" | "capacity" | "quota" | "other";
  retryOtherModel: boolean;
  suggestedModel?: string;
  cleanMessage: string;
} {
  const raw = err instanceof Error ? err.message : String(err || "");
  const lower = raw.toLowerCase();

  let parsedMsg = raw;
  try {
    const parsed = JSON.parse(raw) as { error?: { message?: string } };
    if (parsed?.error?.message) parsedMsg = parsed.error.message;
  } catch {
    const m = raw.match(/"message"\s*:\s*"([^"]+)"/);
    if (m?.[1]) parsedMsg = m[1];
  }

  const isNotFound =
    lower.includes("not_found") ||
    lower.includes("404") ||
    lower.includes("no longer available") ||
    lower.includes("is not found");

  const isQuota =
    lower.includes("429") ||
    lower.includes("resource_exhausted") ||
    lower.includes("quota") ||
    lower.includes("billing");

  const isCapacity =
    lower.includes("503") ||
    lower.includes("unavailable") ||
    lower.includes("high demand") ||
    lower.includes("overloaded");

  const isAuth =
    lower.includes("api_key_invalid") ||
    lower.includes("api key not valid") ||
    lower.includes("api key expired") ||
    lower.includes("unauthenticated") ||
    lower.includes("reported as leaked");

  const updateMatch = raw.match(/use\s+(?:models\/)?(gemini-[a-z0-9._-]+)/i);
  const suggestedModel = updateMatch?.[1];

  if (isAuth) {
    return {
      kind: "auth",
      retryOtherModel: false,
      cleanMessage: `Gemini rejected the API key: ${parsedMsg} Check or replace the Gemini key in Connections.`,
    };
  }
  if (isNotFound) {
    return {
      kind: "not_found",
      retryOtherModel: true,
      suggestedModel,
      cleanMessage: parsedMsg,
    };
  }
  if (isCapacity) {
    return {
      kind: "capacity",
      retryOtherModel: true,
      suggestedModel,
      cleanMessage: parsedMsg,
    };
  }
  if (isQuota) {
    return {
      kind: "quota",
      retryOtherModel: true,
      cleanMessage: `Gemini API quota/rate limit reached (429): ${parsedMsg} You can wait a moment, check billing in Google AI Studio, or switch AI Provider in Connections (e.g. Offline Grounded Synthesizer).`,
    };
  }
  return {
    kind: "other",
    retryOtherModel: false,
    cleanMessage: parsedMsg,
  };
}

export async function generateGeminiWithFallback(params: {
  apiKey: string;
  preferredModel?: string;
  runWithModel: (
    ai: GoogleGenAI,
    model: string
  ) => Promise<Awaited<ReturnType<GoogleGenAI["models"]["generateContent"]>>>;
}): Promise<{
  response: Awaited<ReturnType<GoogleGenAI["models"]["generateContent"]>>;
  usedModel: string;
  migratedFrom?: string;
}> {
  // Always use v1beta by default so preview + stable models match /v1beta/models
  const v1betaClient = createGeminiClient(params.apiKey, "v1beta");
  const initialModel = params.preferredModel?.trim() || DEFAULT_GEMINI_MODEL;

  let primaryErr: unknown;
  try {
    const response = await params.runWithModel(v1betaClient, initialModel);
    return { response, usedModel: initialModel };
  } catch (err) {
    primaryErr = err;
    const classified = classifyGeminiError(err);
    // If v1beta returned 404 for this exact model, check v1 once before failing over to other models
    if (
      classified.kind === "not_found" &&
      String(err).toLowerCase().includes("v1beta")
    ) {
      try {
        const v1Client = createGeminiClient(params.apiKey, "v1");
        const response = await params.runWithModel(v1Client, initialModel);
        return { response, usedModel: initialModel };
      } catch {
        // Proceed to model failover on v1beta
      }
    }
  }

  const primaryInfo = classifyGeminiError(primaryErr);
  if (!primaryInfo.retryOtherModel) {
    throw new Error(primaryInfo.cleanMessage);
  }

  const candidates: string[] = [];
  if (
    primaryInfo.suggestedModel &&
    primaryInfo.suggestedModel !== initialModel
  ) {
    candidates.push(primaryInfo.suggestedModel);
  }

  // Prefer reliable GA / stable text models first before preview models
  for (const preferred of [
    DEFAULT_GEMINI_MODEL,
    "gemini-3.8-flash",
    "gemini-2.5-flash",
    "gemini-2.5-flash-lite",
    "gemini-3-flash-preview",
    "gemini-3.1-pro-preview",
  ]) {
    if (preferred !== initialModel) candidates.push(preferred);
  }

  if (primaryInfo.kind !== "quota") {
    const { models: liveModels } = await fetchLiveGeminiModels(params.apiKey);
    for (const m of liveModels) {
      if (m.id !== initialModel) candidates.push(m.id);
    }
  }

  const maxAttempts = primaryInfo.kind === "quota" ? 2 : 5;
  const uniqueCandidates = Array.from(new Set(candidates)).slice(0, maxAttempts);

  let lastNonNotFoundErr: unknown = primaryErr;
  for (const candidate of uniqueCandidates) {
    try {
      const response = await params.runWithModel(v1betaClient, candidate);
      return {
        response,
        usedModel: candidate,
        migratedFrom: primaryInfo.kind === "not_found" ? initialModel : undefined,
      };
    } catch (retryErr) {
      const retryInfo = classifyGeminiError(retryErr);
      if (retryInfo.kind !== "not_found") {
        lastNonNotFoundErr = retryErr;
      }
      if (!retryInfo.retryOtherModel) {
        throw new Error(retryInfo.cleanMessage);
      }
    }
  }

  // Never overwrite a quota/capacity root error with a fallback model's 404
  const finalInfo = classifyGeminiError(
    primaryInfo.kind === "quota" ? primaryErr : lastNonNotFoundErr
  );
  throw new Error(finalInfo.cleanMessage);
}
