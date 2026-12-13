import { NextResponse } from "next/server";
import { readDb } from "@/lib/store";
import {
  DEFAULT_OPENAI_MODEL,
  verifyOpenAiKey,
} from "@/lib/ai-providers";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      apiKey?: string;
      model?: string;
    };

    const db = await readDb();
    const apiKey =
      body.apiKey?.trim() ||
      db.settings.openaiApiKey?.trim() ||
      process.env.OPENAI_API_KEY?.trim() ||
      "";
    const model =
      body.model?.trim() ||
      db.settings.openaiModel?.trim() ||
      DEFAULT_OPENAI_MODEL;

    if (!apiKey) {
      return NextResponse.json(
        { error: "Enter an OpenAI API key (sk-...) first." },
        { status: 400 }
      );
    }

    const result = await verifyOpenAiKey(apiKey, model);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "OpenAI API verification failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
