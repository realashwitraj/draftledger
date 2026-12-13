import { NextResponse } from "next/server";
import { readDb } from "@/lib/store";
import { verifyOpenRouterKey } from "@/lib/ai-providers";

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      apiKey?: string;
      model?: string;
    };

    const db = await readDb();
    const apiKey =
      body.apiKey?.trim() ||
      db.settings.openrouterApiKey?.trim() ||
      process.env.OPENROUTER_API_KEY?.trim() ||
      "";
    const model =
      body.model?.trim() ||
      db.settings.openrouterModel ||
      "openrouter/free";

    if (!apiKey) {
      return NextResponse.json(
        { error: "Enter an OpenRouter API key (sk-or-v1-...) first." },
        { status: 400 }
      );
    }

    const result = await verifyOpenRouterKey(apiKey, model);
    return NextResponse.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "OpenRouter verification failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
