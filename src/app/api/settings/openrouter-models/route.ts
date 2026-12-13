import { NextResponse } from "next/server";
import { readDb } from "@/lib/store";

export interface OpenRouterModelOption {
  id: string;
  displayName: string;
  isFree?: boolean;
  contextLength?: number;
}

const CURATED_OPENROUTER_MODELS: OpenRouterModelOption[] = [
  {
    id: "openrouter/free",
    displayName: "OpenRouter Free Models Router (Free)",
    isFree: true,
  },
  {
    id: "openai/gpt-4o",
    displayName: "OpenAI GPT-4o",
    isFree: false,
    contextLength: 128000,
  },
  {
    id: "openai/gpt-4o-mini",
    displayName: "OpenAI GPT-4o Mini",
    isFree: false,
    contextLength: 128000,
  },
];

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      apiKey?: string;
    };
    const db = await readDb();
    const apiKey =
      body.apiKey?.trim() ||
      db.settings.openrouterApiKey?.trim() ||
      process.env.OPENROUTER_API_KEY?.trim() ||
      "";

    const headers: Record<string, string> = {};
    if (apiKey) {
      headers.Authorization = `Bearer ${apiKey}`;
    }

    const res = await fetch("https://openrouter.ai/api/v1/models", {
      headers,
    });
    if (!res.ok) {
      return NextResponse.json({
        models: CURATED_OPENROUTER_MODELS,
        liveFetched: false,
        warning: `OpenRouter models endpoint returned HTTP ${res.status}; showing curated models.`,
      });
    }

    const json = (await res.json()) as {
      data?: Array<{
        id: string;
        name?: string;
        context_length?: number;
        pricing?: { prompt?: string; completion?: string };
        architecture?: { modality?: string; output_modalities?: string[] };
      }>;
    };

    const raw = json.data || [];
    const filtered: OpenRouterModelOption[] = raw
      .filter((m) => {
        if (!m.id) return false;
        const outMods = m.architecture?.output_modalities;
        if (Array.isArray(outMods) && !outMods.includes("text")) {
          return false;
        }
        return (
          !m.id.includes("embedding") &&
          !m.id.includes("whisper") &&
          !m.id.includes("tts")
        );
      })
      .map((m) => {
        const promptFree =
          m.pricing?.prompt === "0" || m.id.endsWith(":free");
        const baseName = (m.name || m.id).replace(/\s*\(free\)\s*$/i, "");
        return {
          id: m.id,
          displayName: promptFree ? `${baseName} [Free]` : baseName,
          isFree: promptFree,
          contextLength: m.context_length,
        };
      });

    const priorityIds = new Set([
      "openrouter/auto",
      "openai/gpt-4o",
      "openai/gpt-4o-mini",
    ]);

    filtered.sort((a, b) => {
      const aPri = priorityIds.has(a.id) ? 2 : a.isFree ? 1 : 0;
      const bPri = priorityIds.has(b.id) ? 2 : b.isFree ? 1 : 0;
      if (bPri !== aPri) return bPri - aPri;
      return a.displayName.localeCompare(b.displayName);
    });

    return NextResponse.json({
      models: filtered.length ? filtered : CURATED_OPENROUTER_MODELS,
      liveFetched: true,
    });
  } catch {
    return NextResponse.json({
      models: CURATED_OPENROUTER_MODELS,
      liveFetched: false,
    });
  }
}
