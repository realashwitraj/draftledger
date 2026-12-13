import { NextResponse } from "next/server";
import { readDb } from "@/lib/store";
import {
  CURATED_OPENAI_MODELS,
  fetchLiveOpenAiModels,
} from "@/lib/ai-providers";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      apiKey?: string;
    };
    const db = await readDb();
    const apiKey =
      body.apiKey?.trim() ||
      db.settings.openaiApiKey?.trim() ||
      process.env.OPENAI_API_KEY?.trim() ||
      "";

    const result = await fetchLiveOpenAiModels(apiKey);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({
      models: CURATED_OPENAI_MODELS,
      fromApi: false,
    });
  }
}
