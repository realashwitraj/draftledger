import { NextResponse } from "next/server";
import { readDb } from "@/lib/store";
import {
  CURATED_ANTHROPIC_MODELS,
  fetchLiveAnthropicModels,
} from "@/lib/ai-providers";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      apiKey?: string;
    };
    const db = await readDb();
    const apiKey =
      body.apiKey?.trim() ||
      db.settings.anthropicApiKey?.trim() ||
      process.env.ANTHROPIC_API_KEY?.trim() ||
      "";

    const result = await fetchLiveAnthropicModels(apiKey);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({
      models: CURATED_ANTHROPIC_MODELS,
      fromApi: false,
    });
  }
}
