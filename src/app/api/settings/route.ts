import { NextResponse } from "next/server";
import { mutateDb, readDb, sanitizeSettings } from "@/lib/store";
import { sanitizeApiToken } from "@/lib/http-json";
import type { AppSettings } from "@/lib/types";

export async function GET() {
  const db = await readDb();
  return NextResponse.json({ settings: sanitizeSettings(db.settings) });
}

export async function PUT(request: Request) {
  try {
    const body = (await request.json()) as Partial<AppSettings> & {
      clearGeminiKey?: boolean;
      clearOpenrouterKey?: boolean;
      clearOpenaiKey?: boolean;
      clearAnthropicKey?: boolean;
      clearLinkedinCredentials?: boolean;
    };

    const updated = await mutateDb((state) => {
      const s = state.settings;

      if (body.clearGeminiKey) s.geminiApiKey = undefined;
      else if (typeof body.geminiApiKey === "string" && body.geminiApiKey.trim()) {
        s.geminiApiKey = sanitizeApiToken(body.geminiApiKey, "Gemini");
      }

      if (body.clearOpenrouterKey) s.openrouterApiKey = undefined;
      else if (
        typeof body.openrouterApiKey === "string" &&
        body.openrouterApiKey.trim()
      ) {
        s.openrouterApiKey = sanitizeApiToken(body.openrouterApiKey, "OpenRouter");
      }

      if (body.clearOpenaiKey) s.openaiApiKey = undefined;
      else if (typeof body.openaiApiKey === "string" && body.openaiApiKey.trim()) {
        s.openaiApiKey = sanitizeApiToken(body.openaiApiKey, "OpenAI");
      }

      if (body.clearAnthropicKey) s.anthropicApiKey = undefined;
      else if (
        typeof body.anthropicApiKey === "string" &&
        body.anthropicApiKey.trim()
      ) {
        s.anthropicApiKey = sanitizeApiToken(body.anthropicApiKey, "Anthropic");
      }

      if (body.geminiModel?.trim()) s.geminiModel = body.geminiModel.trim();
      if (body.geminiResearchDepth) {
        s.geminiResearchDepth = body.geminiResearchDepth;
      }
      if (typeof body.geminiUseGoogleSearch === "boolean") {
        s.geminiUseGoogleSearch = body.geminiUseGoogleSearch;
      }
      if (body.openrouterModel?.trim()) {
        s.openrouterModel = body.openrouterModel.trim();
      }
      if (body.openaiModel?.trim()) s.openaiModel = body.openaiModel.trim();
      if (body.anthropicModel?.trim())
        s.anthropicModel = body.anthropicModel.trim();

      if (body.preferredAiProvider) {
        s.preferredAiProvider = body.preferredAiProvider;
      }

      if (body.clearLinkedinCredentials) {
        s.linkedinClientId = undefined;
        s.linkedinClientSecret = undefined;
        s.linkedinRedirectUri = undefined;
      } else {
        if (typeof body.linkedinClientId === "string") {
          s.linkedinClientId = body.linkedinClientId.trim() || undefined;
        }
        if (
          typeof body.linkedinClientSecret === "string" &&
          body.linkedinClientSecret.trim()
        ) {
          s.linkedinClientSecret = body.linkedinClientSecret.trim();
        }
        if (typeof body.linkedinRedirectUri === "string") {
          s.linkedinRedirectUri = body.linkedinRedirectUri.trim() || undefined;
        }
      }

      return sanitizeSettings(s);
    });

    return NextResponse.json({ settings: updated });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Could not save settings.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
