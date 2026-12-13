import { NextResponse } from "next/server";
import { readDb } from "@/lib/store";
import { fetchLiveGeminiModels } from "@/lib/gemini-models";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      apiKey?: string;
    };
    const db = await readDb();
    const apiKey =
      body.apiKey?.trim() ||
      db.settings.geminiApiKey?.trim() ||
      process.env.GEMINI_API_KEY?.trim() ||
      "";

    const result = await fetchLiveGeminiModels(apiKey);
    return NextResponse.json(result);
  } catch {
    const fallback = await fetchLiveGeminiModels("");
    return NextResponse.json(fallback);
  }
}
